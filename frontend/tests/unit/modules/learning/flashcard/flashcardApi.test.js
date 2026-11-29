import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '@/services/apiClient';
import {
  getStarredCardsApi,
  getHiddenCardsApi,
  toggleStarApi,
} from '@/modules/learning/flashcard/flashcardApi';

vi.mock('@/services/apiClient', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  },
}));

describe('flashcard/flashcardApi.js', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getStarredCardsApi', () => {
    it('calls GET /flashcards/stars with pagination params and returns response.data', async () => {
      const mockPayload = {
        success: true,
        data: { content: [{ id: 1, term: 'Resilience' }], page: 2, size: 20, totalPages: 3 },
      };
      apiClient.get.mockResolvedValue({ data: mockPayload });

      const result = await getStarredCardsApi({ page: 2, size: 20 });

      expect(apiClient.get).toHaveBeenCalledWith('/flashcards/stars', {
        params: { page: 2, size: 20 },
      });
      expect(result).toEqual(mockPayload);
    });

    it('defaults params to empty object when omitted', async () => {
      apiClient.get.mockResolvedValue({ data: { success: true, data: { content: [] } } });

      await getStarredCardsApi();

      expect(apiClient.get).toHaveBeenCalledWith('/flashcards/stars', { params: {} });
    });
  });

  describe('getHiddenCardsApi', () => {
    it('calls GET /flashcards/hidden with pagination params and returns response.data', async () => {
      const mockPayload = {
        success: true,
        data: { content: [{ id: 2, term: 'Persistent' }], page: 1, size: 20, totalPages: 1 },
      };
      apiClient.get.mockResolvedValue({ data: mockPayload });

      const result = await getHiddenCardsApi({ page: 1, size: 20 });

      expect(apiClient.get).toHaveBeenCalledWith('/flashcards/hidden', {
        params: { page: 1, size: 20 },
      });
      expect(result).toEqual(mockPayload);
    });
  });

  describe('toggleStarApi', () => {
    it('calls PUT /flashcards/stars with starred: false for unstar and returns response.data', async () => {
      const mockPayload = { success: true };
      apiClient.put.mockResolvedValue({ data: mockPayload });

      const result = await toggleStarApi(101, false);

      expect(apiClient.put).toHaveBeenCalledWith('/flashcards/stars', {
        cardId: 101,
        starred: false,
      });
      expect(result).toEqual(mockPayload);
    });
  });
});
