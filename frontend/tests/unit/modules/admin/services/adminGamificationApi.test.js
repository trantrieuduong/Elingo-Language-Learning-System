import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '@/services/apiClient';
import {
  getAllLevels,
  getLevelByNo,
  createLevel,
  updateLevel,
  deleteLevel,
  getAllBadges,
  getBadgeConditionTypes,
  getBadgeById,
  createBadge,
  updateBadge,
  deleteBadge,
  getUserGamificationProfile,
  getUserXpEvents,
  adjustUserXp,
} from '@/modules/admin/services/adminGamificationApi';

vi.mock('@/services/apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('adminGamificationApi service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Level APIs', () => {
    it('getAllLevels calls GET /admin/gamification/levels', async () => {
      const mockLevels = [{ levelNo: 1, requiredXp: 0, title: 'Beginner' }];
      apiClient.get.mockResolvedValueOnce({ data: { data: mockLevels } });

      const result = await getAllLevels();

      expect(apiClient.get).toHaveBeenCalledWith('/admin/gamification/levels');
      expect(result).toEqual(mockLevels);
    });

    it('getLevelByNo calls GET /admin/gamification/levels/:levelNo', async () => {
      const mockLevel = { levelNo: 2, requiredXp: 100, title: 'Explorer' };
      apiClient.get.mockResolvedValueOnce({ data: { data: mockLevel } });

      const result = await getLevelByNo(2);

      expect(apiClient.get).toHaveBeenCalledWith('/admin/gamification/levels/2');
      expect(result).toEqual(mockLevel);
    });

    it('createLevel calls POST /admin/gamification/levels with normalized payload', async () => {
      const mockCreated = { levelNo: 3, requiredXp: 250, title: 'Master' };
      apiClient.post.mockResolvedValueOnce({ data: { data: mockCreated } });

      const result = await createLevel({ requiredXp: '250', title: '  Master  ' });

      expect(apiClient.post).toHaveBeenCalledWith('/admin/gamification/levels', {
        requiredXp: 250,
        title: 'Master',
      });
      expect(result).toEqual(mockCreated);
    });

    it('updateLevel calls PUT /admin/gamification/levels/:levelNo with null for blank title', async () => {
      const mockUpdated = { levelNo: 2, requiredXp: 150, title: null };
      apiClient.put.mockResolvedValueOnce({ data: { data: mockUpdated } });

      const result = await updateLevel(2, { requiredXp: 150, title: '   ' });

      expect(apiClient.put).toHaveBeenCalledWith('/admin/gamification/levels/2', {
        requiredXp: 150,
        title: null,
      });
      expect(result).toEqual(mockUpdated);
    });

    it('deleteLevel calls DELETE /admin/gamification/levels/:levelNo', async () => {
      apiClient.delete.mockResolvedValueOnce({ data: { success: true } });

      await deleteLevel(3);

      expect(apiClient.delete).toHaveBeenCalledWith('/admin/gamification/levels/3');
    });
  });

  describe('Badge APIs', () => {
    it('getAllBadges calls GET /admin/gamification/badges with optional conditionType', async () => {
      const mockBadges = [{ id: 1, code: 'streak-7', name: '7 Days' }];
      apiClient.get.mockResolvedValueOnce({ data: { data: mockBadges } });

      const result = await getAllBadges('STREAK_DAYS');

      expect(apiClient.get).toHaveBeenCalledWith('/admin/gamification/badges', {
        params: { conditionType: 'STREAK_DAYS' },
      });
      expect(result).toEqual(mockBadges);
    });

    it('getBadgeConditionTypes calls GET /admin/gamification/badges/condition-types', async () => {
      const mockTypes = ['STREAK_DAYS', 'TOTAL_XP'];
      apiClient.get.mockResolvedValueOnce({ data: { data: mockTypes } });

      const result = await getBadgeConditionTypes();

      expect(apiClient.get).toHaveBeenCalledWith('/admin/gamification/badges/condition-types');
      expect(result).toEqual(mockTypes);
    });

    it('getBadgeById calls GET /admin/gamification/badges/:id', async () => {
      const mockBadge = { id: 1, code: 'streak-7' };
      apiClient.get.mockResolvedValueOnce({ data: { data: mockBadge } });

      const result = await getBadgeById(1);

      expect(apiClient.get).toHaveBeenCalledWith('/admin/gamification/badges/1');
      expect(result).toEqual(mockBadge);
    });

    it('createBadge calls POST /admin/gamification/badges with normalized payload', async () => {
      const mockCreated = { id: 10, code: 'xp-1000', name: 'XP Hunter' };
      apiClient.post.mockResolvedValueOnce({ data: { data: mockCreated } });

      const result = await createBadge({
        code: '  XP-1000  ',
        name: '  XP Hunter ',
        description: '  ',
        iconUrl: ' gamification/badges/xp.png ',
        conditionType: 'TOTAL_XP',
        conditionValue: '1000',
      });

      expect(apiClient.post).toHaveBeenCalledWith('/admin/gamification/badges', {
        code: 'xp-1000',
        name: 'XP Hunter',
        description: null,
        iconUrl: 'gamification/badges/xp.png',
        conditionType: 'TOTAL_XP',
        conditionValue: 1000,
      });
      expect(result).toEqual(mockCreated);
    });

    it('updateBadge calls PUT /admin/gamification/badges/:id', async () => {
      const mockUpdated = { id: 10, code: 'xp-1000', name: 'XP Master' };
      apiClient.put.mockResolvedValueOnce({ data: { data: mockUpdated } });

      const result = await updateBadge(10, {
        code: 'xp-1000',
        name: 'XP Master',
        description: 'Earn 1000 XP',
        iconUrl: '',
        conditionType: 'TOTAL_XP',
        conditionValue: 1000,
      });

      expect(apiClient.put).toHaveBeenCalledWith('/admin/gamification/badges/10', {
        code: 'xp-1000',
        name: 'XP Master',
        description: 'Earn 1000 XP',
        iconUrl: null,
        conditionType: 'TOTAL_XP',
        conditionValue: 1000,
      });
      expect(result).toEqual(mockUpdated);
    });

    it('deleteBadge calls DELETE /admin/gamification/badges/:id', async () => {
      apiClient.delete.mockResolvedValueOnce({ data: { success: true } });

      await deleteBadge(10);

      expect(apiClient.delete).toHaveBeenCalledWith('/admin/gamification/badges/10');
    });
  });

  describe('User XP APIs', () => {
    it('getUserGamificationProfile calls GET /admin/gamification/users/:userId', async () => {
      const mockProfile = { userId: 42, totalXp: 250, levelNo: 2 };
      apiClient.get.mockResolvedValueOnce({ data: { data: mockProfile } });

      const result = await getUserGamificationProfile(42);

      expect(apiClient.get).toHaveBeenCalledWith('/admin/gamification/users/42');
      expect(result).toEqual(mockProfile);
    });

    it('getUserXpEvents calls GET /admin/gamification/users/:userId/xp-events with cleaned params', async () => {
      const mockPage = { content: [], page: 1, size: 20, totalElements: 0, totalPages: 0, isLast: true };
      apiClient.get.mockResolvedValueOnce({ data: { data: mockPage } });

      const result = await getUserXpEvents(42, {
        source: 'ADMIN_ADJUST',
        from: '2026-11-01T00:00:00',
        to: '',
        page: 1,
        size: 20,
        sort: 'createdAt,desc',
      });

      expect(apiClient.get).toHaveBeenCalledWith('/admin/gamification/users/42/xp-events', {
        params: {
          source: 'ADMIN_ADJUST',
          from: '2026-11-01T00:00:00',
          page: 1,
          size: 20,
          sort: 'createdAt,desc',
        },
      });
      expect(result).toEqual(mockPage);
    });

    it('adjustUserXp calls POST /admin/gamification/users/:userId/xp-adjustments with trimmed reason', async () => {
      const mockAdjustment = { userId: 42, totalXp: 200, adjustedAmount: -50, currentLevel: 2 };
      apiClient.post.mockResolvedValueOnce({ data: { data: mockAdjustment } });

      const result = await adjustUserXp(42, { amount: '-50', reason: '  Farming penalty  ' });

      expect(apiClient.post).toHaveBeenCalledWith('/admin/gamification/users/42/xp-adjustments', {
        amount: -50,
        reason: 'Farming penalty',
      });
      expect(result).toEqual(mockAdjustment);
    });
  });
});
