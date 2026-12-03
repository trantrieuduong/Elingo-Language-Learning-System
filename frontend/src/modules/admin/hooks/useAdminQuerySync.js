import { useEffect, useRef } from 'react';

/**
 * Kiểm tra chuỗi ngày chuẩn YYYY-MM-DD và tồn tại thực tế.
 *
 * @param {string} value
 * @returns {boolean}
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  );
}

/**
 * Đọc và chuẩn hóa các tham số truy vấn từ URL theo schema khai báo.
 *
 * @param {Record<string, { param?: string, type?: 'string' | 'page' | 'date', defaultValue: any, allowedValues?: any[], dateRangeFrom?: string }>} schema
 * @param {string} [search]
 * @returns {Record<string, any>}
 */
export function readAdminQueryParams(schema, search) {
  const rawSearch =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  const searchParams = new URLSearchParams(rawSearch);
  const result = {};

  for (const [key, config] of Object.entries(schema)) {
    const paramName = config.param || key;
    const rawValue = searchParams.get(paramName);

    if (rawValue === null) {
      result[key] = config.defaultValue;
      continue;
    }

    if (config.type === 'page') {
      const trimmed = rawValue.trim();
      const parsed = /^\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : Number.NaN;
      result[key] = Number.isFinite(parsed) && parsed >= 1 ? parsed : config.defaultValue;
      continue;
    }

    if (config.type === 'date') {
      const trimmed = rawValue.trim();
      result[key] = isValidIsoDate(trimmed) ? trimmed : config.defaultValue;
      continue;
    }

    if (Array.isArray(config.allowedValues)) {
      result[key] = config.allowedValues.includes(rawValue) ? rawValue : config.defaultValue;
      continue;
    }

    result[key] = rawValue;
  }

  for (const [key, config] of Object.entries(schema)) {
    if (!config.dateRangeFrom) continue;
    const fromKey = config.dateRangeFrom;
    const fromConfig = schema[fromKey];
    if (!fromConfig) continue;

    const fromValue = result[fromKey];
    const toValue = result[key];
    if (isValidIsoDate(fromValue) && isValidIsoDate(toValue) && fromValue > toValue) {
      result[fromKey] = fromConfig.defaultValue;
      result[key] = config.defaultValue;
    }
  }

  return result;
}

/**
 * Tạo chuỗi query string sạch từ schema và các giá trị hiệu lực hiện tại.
 * Bỏ qua các tham số có giá trị rỗng hoặc trùng với giá trị mặc định.
 */
export function buildAdminQueryString(schema, values) {
  const searchParams = new URLSearchParams();

  for (const [key, config] of Object.entries(schema)) {
    const paramName = config.param || key;
    const value = values?.[key];

    if (value === undefined || value === null) {
      continue;
    }

    if (value === config.defaultValue) {
      continue;
    }

    searchParams.set(paramName, String(value));
  }

  return searchParams.toString();
}

/**
 * Hook đồng bộ trạng thái bộ lọc, tìm kiếm, tab và phân trang của Admin lên URL query string.
 * Sử dụng window.history.replaceState để giữ nguyên lịch sử điều hướng và hỗ trợ F5 / nút Back.
 */
export function useAdminQuerySync({
  schema,
  values,
  onPopState,
  resetPage,
  resetDeps = [],
}) {
  const isFirstResetMountRef = useRef(true);
  const prevResetDepsRef = useRef(Array.isArray(resetDeps) ? resetDeps : []);
  const skipNextResetRef = useRef(false);
  const skipNextSyncRef = useRef(false);
  const onPopStateRef = useRef(onPopState);
  const resetPageRef = useRef(resetPage);

  onPopStateRef.current = onPopState;
  resetPageRef.current = resetPage;

  const serializedQuery = buildAdminQueryString(schema, values);

  // Tự động đưa trang về 1 khi bộ lọc/từ khóa thay đổi (bỏ qua lần mount đầu tiên và popstate)
  // So sánh mảng resetDeps bằng ref để tránh lỗi React khi caller đổi kích thước mảng giữa các lần render
  useEffect(() => {
    const prevDeps = prevResetDepsRef.current;
    const currentDeps = Array.isArray(resetDeps) ? resetDeps : [];
    const changed =
      prevDeps.length !== currentDeps.length ||
      currentDeps.some((dep, index) => !Object.is(dep, prevDeps[index]));

    prevResetDepsRef.current = currentDeps;

    if (isFirstResetMountRef.current) {
      isFirstResetMountRef.current = false;
      return;
    }

    if (skipNextResetRef.current) {
      skipNextResetRef.current = false;
      return;
    }

    if (!changed) {
      return;
    }

    if (typeof resetPageRef.current === 'function') {
      resetPageRef.current(1);
    }
  });

  // Đồng bộ giá trị hiệu lực ra URL bằng replaceState
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const currentSearch = window.location.search.replace(/^\?/, '');
    if (serializedQuery === currentSearch) return;

    const nextUrl = `${window.location.pathname}${serializedQuery ? `?${serializedQuery}` : ''}${window.location.hash}`;
    window.history.replaceState(window.history.state, '', nextUrl);
  }, [serializedQuery]);

  // Lắng nghe sự kiện popstate (Back/Forward trình duyệt)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handlePopState = () => {
      if (typeof onPopStateRef.current !== 'function') return;
      skipNextSyncRef.current = true;
      skipNextResetRef.current = true;
      const parsed = readAdminQueryParams(schema, window.location.search);
      onPopStateRef.current(parsed);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [schema]);
}

export default useAdminQuerySync;
