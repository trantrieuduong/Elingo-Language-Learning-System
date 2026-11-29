import apiClient from '../../services/apiClient';

export const getProgressOverviewApi = async () => {
  const response = await apiClient.get('/progress/overview');
  return response.data;
};

export const getSkillProgressApi = async () => {
  const response = await apiClient.get('/progress/skills');
  return response.data;
};

export const getDailyStudyProgressApi = async (days) => {
  const response = await apiClient.get('/progress/daily', {
    params: days ? { days } : undefined,
  });
  return response.data;
};
