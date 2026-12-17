/**
 * Trích xuất thông báo lỗi đã được chuẩn hóa từ apiClient (mapApiResponse),
 * chỉ dùng fallback khi không có thông báo lỗi cụ thể.
 *
 * @param {unknown} err
 * @param {string} [fallback='']
 * @returns {string}
 */
export function getAdminErrorMessage(err, fallback = '') {
  if (!err) return fallback;
  if (typeof err === 'string') return err || fallback;

  return (
    err?.response?.data?.message ||
    err?.message ||
    err?.response?.data?.error?.message ||
    fallback
  );
}
