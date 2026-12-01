import apiClient from '../../services/apiClient';

export const getPublicStatsApi = () => apiClient.get('/public/stats');
