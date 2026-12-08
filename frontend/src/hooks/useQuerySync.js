import { useEffect, useRef } from 'react';

/**
 * Chuẩn hóa số trang dương; trả về defaultValue nếu không hợp lệ.
 */
const parsePositivePage = (value, defaultValue = 1) => {
  if (typeof value !== 'string') return defaultValue;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return defaultValue;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : defaultValue;
};

/**
 * Phân tích danh sách ID/tên từ query param (hỗ trợ cả ?key=1,2 và ?key=1&key=2).
 */
export const parseFilterIds = (searchParams, key) => {
  const rawValues = searchParams
    .getAll(key)
    .flatMap((item) => item.split(','))
    .map((item) => item.trim())
    .filter(Boolean);

  const seen = new Set();
  const result = [];
  for (const val of rawValues) {
    const normalized = /^\d+$/.test(val) ? Number(val) : val;
    const dedupeKey = String(normalized);
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      result.push(normalized);
    }
  }
  return result;
};

/**
 * Ánh xạ các giá trị đã chọn từ URL (có thể là ID hoặc tên) sang đúng _id trong danh sách metadata.
 */
export const reconcileSelectedIds = (selectedIds, options) => {
  if (!Array.isArray(selectedIds) || selectedIds.length === 0 || !Array.isArray(options) || options.length === 0) {
    return selectedIds;
  }

  let changed = false;
  const nextIds = [];
  const seen = new Set();

  for (const selected of selectedIds) {
    const selectedStr = String(selected).toLowerCase();
    const matched = options.find(
      (opt) =>
        String(opt._id) === String(selected) || (opt.name && opt.name.toLowerCase() === selectedStr)
    );
    const resolved = matched ? matched._id : selected;
    if (resolved !== selected) changed = true;
    const key = String(resolved);
    if (!seen.has(key)) {
      seen.add(key);
      nextIds.push(resolved);
    } else {
      changed = true;
    }
  }

  return changed ? nextIds : selectedIds;
};

/**
 * Đọc và chuẩn hóa các tham số truy vấn từ URL theo schema khai báo.
 *
 * @param {Record<string, { param?: string, type?: 'string' | 'page' | 'ids', defaultValue: any, allowedValues?: any[], when?: (values: Record<string, any>) => boolean, trim?: boolean }>} schema
 * @param {string} [search]
 * @returns {Record<string, any>}
 */
export function readQueryParams(schema, search) {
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

    if (config.type === 'ids') {
      const parsedIds = parseFilterIds(searchParams, paramName);
      result[key] = parsedIds.length > 0 ? parsedIds : (config.defaultValue ?? []);
      continue;
    }

    const rawValue = searchParams.get(paramName);
    if (rawValue === null) {
      result[key] = config.defaultValue;
      continue;
    }

    if (config.type === 'page') {
      result[key] = parsePositivePage(rawValue, config.defaultValue ?? 1);
      continue;
    }

    if (config.type === 'number') {
      const trimmed = rawValue.trim();
      const parsed = /^-?\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : Number.NaN;
      if (!Number.isFinite(parsed)) {
        result[key] = config.defaultValue;
      } else if (Array.isArray(config.allowedValues)) {
        result[key] = config.allowedValues.includes(parsed) ? parsed : config.defaultValue;
      } else {
        result[key] = parsed;
      }
      continue;
    }

    if (Array.isArray(config.allowedValues)) {
      result[key] = config.allowedValues.includes(rawValue) ? rawValue : config.defaultValue;
      continue;
    }

    result[key] = rawValue;
  }

  return result;
}

/**
 * Tạo chuỗi query string sạch từ schema và giá trị hiện tại.
 * Tự động bỏ qua giá trị rỗng, mảng rỗng, điều kiện `when` không thỏa hoặc trùng `defaultValue`.
 */
export function buildQueryString(schema, values, options = {}) {
  const searchParams = new URLSearchParams();
  const includeDefaults = options.includeDefaults ? new Set(options.includeDefaults) : null;

  for (const [key, config] of Object.entries(schema)) {
    if (typeof config.when === 'function' && !config.when(values)) {
      continue;
    }

    const paramName = config.param || key;
    const value = values?.[key];

    if (value === undefined || value === null) {
      continue;
    }

    if (config.type === 'ids') {
      if (Array.isArray(value) && value.length > 0) {
        searchParams.set(paramName, value.join(','));
      }
      continue;
    }

    const includeDefault = includeDefaults?.has(key) ?? false;
    if (!includeDefault && value === config.defaultValue) {
      continue;
    }

    if (typeof value === 'string') {
      const normalized = config.trim === false ? value : value.trim();
      if (!normalized && !includeDefault) continue;
      if (normalized) {
        searchParams.set(paramName, normalized);
      }
      continue;
    }

    searchParams.set(paramName, String(value));
  }

  return searchParams.toString();
}

/**
 * Hook đồng bộ trạng thái bộ lọc, tìm kiếm, tab và phân trang cho các trang user lên URL query params.
 * Sử dụng window.history.replaceState để giữ nguyên lịch sử điều hướng và hỗ trợ F5 / nút Back.
 */
export function useQuerySync({
  pathname,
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

  useEffect(() => {
    onPopStateRef.current = onPopState;
    resetPageRef.current = resetPage;
  }, [onPopState, resetPage]);

  const serializedQuery = buildQueryString(schema, values);

  // Tự động đưa trang về 1 khi deps thay đổi (bỏ qua lần mount đầu tiên và popstate)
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
    if (pathname && window.location.pathname !== pathname) return;

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const currentSearch = window.location.search.replace(/^\?/, '');
    if (serializedQuery === currentSearch) return;

    const nextUrl = `${window.location.pathname}${serializedQuery ? `?${serializedQuery}` : ''}${window.location.hash}`;
    window.history.replaceState(window.history.state, '', nextUrl);
  }, [pathname, serializedQuery]);

  // Lắng nghe sự kiện popstate (Back/Forward trình duyệt)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handlePopState = () => {
      if (pathname && window.location.pathname !== pathname) return;
      if (typeof onPopStateRef.current !== 'function') return;
      skipNextSyncRef.current = true;
      skipNextResetRef.current = true;
      const parsed = readQueryParams(schema, window.location.search);
      onPopStateRef.current(parsed);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [pathname, schema]);

  const buildReturnUrl = (options = {}) => {
    const basePath = pathname || (typeof window !== 'undefined' ? window.location.pathname : '/');
    const query = options.includeDefaults
      ? buildQueryString(schema, values, options)
      : serializedQuery;
    return query ? `${basePath}?${query}` : basePath;
  };

  return {
    queryString: serializedQuery,
    buildReturnUrl,
  };
}

export default useQuerySync;
