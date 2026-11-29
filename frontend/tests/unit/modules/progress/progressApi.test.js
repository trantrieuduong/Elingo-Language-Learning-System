import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../../src/services/apiClient';
import {
  getDailyStudyProgressApi,
  getProgressOverviewApi,
  getSkillProgressApi,
} from '../../../../src/modules/progress/progressApi';

vi.mock('../../../../src/services/apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

describe('progressApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getProgressOverviewApi calls GET /progress/overview and returns data', async () => {
    const payload = { success: true, data: { totalLearnedCards: 120 } };
    apiClient.get.mockResolvedValueOnce({ data: payload });

    const res = await getProgressOverviewApi();

    expect(apiClient.get).toHaveBeenCalledWith('/progress/overview');
    expect(res).toEqual(payload);
  });

  it('getSkillProgressApi calls GET /progress/skills and returns data', async () => {
    const payload = { success: true, data: { flashcard: { masteredCards: 50 } } };
    apiClient.get.mockResolvedValueOnce({ data: payload });

    const res = await getSkillProgressApi();

    expect(apiClient.get).toHaveBeenCalledWith('/progress/skills');
    expect(res).toEqual(payload);
  });

  it('getDailyStudyProgressApi passes days param when provided', async () => {
    const payload = { success: true, data: [] };
    apiClient.get.mockResolvedValueOnce({ data: payload });

    const res = await getDailyStudyProgressApi(30);

    expect(apiClient.get).toHaveBeenCalledWith('/progress/daily', {
      params: { days: 30 },
    });
    expect(res).toEqual(payload);
  });

  it('getDailyStudyProgressApi omits params when days is not provided', async () => {
    const payload = { success: true, data: [] };
    apiClient.get.mockResolvedValueOnce({ data: payload });

    await getDailyStudyProgressApi();

    expect(apiClient.get).toHaveBeenCalledWith('/progress/daily', {
      params: undefined,
    });
  });
});
