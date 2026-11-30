import apiClient from '../../../services/apiClient';
import { fetchPagedAdminResource } from '../utils/adminApiUtils';

// =========================================================================
// 1. QUẢN LÝ CẤP ĐỘ (AdminLevelController)
// =========================================================================

/**
 * Lấy toàn bộ danh sách cấp độ (sắp xếp tăng dần theo levelNo, không phân trang)
 * @returns {Promise<Array<Object>>} List<AdminLevelResponse>
 */
export const getAllLevels = async () => {
  const res = await apiClient.get('/admin/gamification/levels');
  return res.data?.data || [];
};

/**
 * Lấy chi tiết cấp độ theo số thứ tự levelNo
 * @param {number|string} levelNo
 * @returns {Promise<Object>} AdminLevelResponse
 */
export const getLevelByNo = async (levelNo) => {
  const res = await apiClient.get(`/admin/gamification/levels/${levelNo}`);
  return res.data?.data;
};

/**
 * Tạo mới một mốc cấp độ (levelNo được backend tự động cấp)
 * @param {Object} payload - { requiredXp, title }
 * @returns {Promise<Object>} AdminLevelResponse
 */
export const createLevel = async (payload) => {
  const trimmedTitle = payload.title ? payload.title.trim() : '';
  const res = await apiClient.post('/admin/gamification/levels', {
    requiredXp: Number(payload.requiredXp),
    title: trimmedTitle || null,
  });
  return res.data?.data;
};

/**
 * Cập nhật thông tin mốc cấp độ (level 1 không thể đổi requiredXp)
 * @param {number|string} levelNo
 * @param {Object} payload - { requiredXp, title }
 * @returns {Promise<Object>} AdminLevelResponse
 */
export const updateLevel = async (levelNo, payload) => {
  const trimmedTitle = payload.title ? payload.title.trim() : '';
  const res = await apiClient.put(`/admin/gamification/levels/${levelNo}`, {
    requiredXp: Number(payload.requiredXp),
    title: trimmedTitle || null,
  });
  return res.data?.data;
};

/**
 * Xóa mốc cấp độ (level 1 không thể xóa)
 * @param {number|string} levelNo
 * @returns {Promise<void>}
 */
export const deleteLevel = async (levelNo) => {
  await apiClient.delete(`/admin/gamification/levels/${levelNo}`);
};

// =========================================================================
// 2. QUẢN LÝ HUY HIỆU (AdminBadgeController)
// =========================================================================

/**
 * Lấy danh sách huy hiệu, có thể lọc theo conditionType
 * @param {string} [conditionType]
 * @returns {Promise<Array<Object>>} List<AdminBadgeResponse>
 */
export const getAllBadges = async (conditionType) => {
  const params = conditionType ? { conditionType } : undefined;
  const res = await apiClient.get('/admin/gamification/badges', { params });
  return res.data?.data || [];
};

/**
 * Lấy danh sách các loại điều kiện huy hiệu được hỗ trợ
 * @returns {Promise<Array<string>>} List<BadgeConditionType>
 */
export const getBadgeConditionTypes = async () => {
  const res = await apiClient.get('/admin/gamification/badges/condition-types');
  return res.data?.data || [];
};

/**
 * Lấy chi tiết huy hiệu theo ID
 * @param {number|string} badgeId
 * @returns {Promise<Object>} AdminBadgeResponse
 */
export const getBadgeById = async (badgeId) => {
  const res = await apiClient.get(`/admin/gamification/badges/${badgeId}`);
  return res.data?.data;
};

/**
 * Tạo mới một huy hiệu
 * @param {Object} payload - { code, name, description, iconUrl, conditionType, conditionValue }
 * @returns {Promise<Object>} AdminBadgeResponse
 */
export const createBadge = async (payload) => {
  const trimmedDesc = payload.description ? payload.description.trim() : '';
  const trimmedIcon = payload.iconUrl ? payload.iconUrl.trim() : '';
  const res = await apiClient.post('/admin/gamification/badges', {
    code: payload.code ? payload.code.trim().toLowerCase() : '',
    name: payload.name ? payload.name.trim() : '',
    description: trimmedDesc || null,
    iconUrl: trimmedIcon || null,
    conditionType: payload.conditionType,
    conditionValue: Number(payload.conditionValue),
  });
  return res.data?.data;
};

/**
 * Cập nhật thông tin huy hiệu
 * @param {number|string} badgeId
 * @param {Object} payload - { code, name, description, iconUrl, conditionType, conditionValue }
 * @returns {Promise<Object>} AdminBadgeResponse
 */
export const updateBadge = async (badgeId, payload) => {
  const trimmedDesc = payload.description ? payload.description.trim() : '';
  const trimmedIcon = payload.iconUrl ? payload.iconUrl.trim() : '';
  const res = await apiClient.put(`/admin/gamification/badges/${badgeId}`, {
    code: payload.code ? payload.code.trim().toLowerCase() : '',
    name: payload.name ? payload.name.trim() : '',
    description: trimmedDesc || null,
    iconUrl: trimmedIcon || null,
    conditionType: payload.conditionType,
    conditionValue: Number(payload.conditionValue),
  });
  return res.data?.data;
};

/**
 * Xóa huy hiệu (thất bại nếu đã có người dùng đạt được)
 * @param {number|string} badgeId
 * @returns {Promise<void>}
 */
export const deleteBadge = async (badgeId) => {
  await apiClient.delete(`/admin/gamification/badges/${badgeId}`);
};

// =========================================================================
// 3. QUẢN LÝ XP NGƯỜI DÙNG (AdminGamificationUserController)
// =========================================================================

/**
 * Lấy hồ sơ gamification của một người dùng
 * @param {number|string} userId
 * @returns {Promise<Object>} AdminUserGamificationProfileResponse
 */
export const getUserGamificationProfile = async (userId) => {
  const res = await apiClient.get(`/admin/gamification/users/${userId}`);
  return res.data?.data;
};

/**
 * Lấy lịch sử biến động XP của một người dùng (phân trang 1-indexed)
 * @param {number|string} userId
 * @param {Object} [params] - { source, from, to, page, size, sort }
 * @returns {Promise<Object>} PageResponse<AdminXpEventResponse>
 */
export const getUserXpEvents = (userId, params = {}) =>
  fetchPagedAdminResource(`/admin/gamification/users/${userId}/xp-events`, params, {
    source: 'string',
    from: 'truthy',
    to: 'truthy',
  });

/**
 * Điều chỉnh XP thủ công cho người dùng (source ADMIN_ADJUST)
 * @param {number|string} userId
 * @param {Object} payload - { amount, reason }
 * @returns {Promise<Object>} AdminXpAdjustmentResponse
 */
export const adjustUserXp = async (userId, payload) => {
  const res = await apiClient.post(`/admin/gamification/users/${userId}/xp-adjustments`, {
    amount: Number(payload.amount),
    reason: payload.reason ? payload.reason.trim() : '',
  });
  return res.data?.data;
};
