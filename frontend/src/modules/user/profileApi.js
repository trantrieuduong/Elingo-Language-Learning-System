import apiClient from '../../services/apiClient';

export const getMyProfileApi = async () => {
  const response = await apiClient.get('/users/me');
  return response.data;
};

export const getUserByIdOrUsernameApi = async (idOrUsername) => {
  const response = await apiClient.get(`/users/${encodeURIComponent(idOrUsername)}`);
  return response.data;
};

export const updateProfileApi = async (payload) => {
  const response = await apiClient.put('/users/me', payload);
  return response.data;
};

export const sendOtpUpdateEmailApi = async (newEmail) => {
  const response = await apiClient.post('/users/me/email/otp', { newEmail });
  return response.data;
};

export const updateEmailApi = async ({ newEmail, newEmailOtp, password }) => {
  const response = await apiClient.patch('/users/me/email', {
    newEmail,
    newEmailOtp,
    password,
  });
  return response.data;
};

export const setPasswordApi = async (newPassword) => {
  const response = await apiClient.post('/users/me/password', { newPassword });
  return response.data;
};

export const changePasswordApi = async ({ oldPassword, newPassword }) => {
  const response = await apiClient.patch('/users/me/password', { oldPassword, newPassword });
  return response.data;
};

export const getProductTourStatusApi = async (version = 'v1') => {
  const response = await apiClient.get('/users/me/product-tour', {
    params: { version },
  });
  return response.data;
};

export const markProductTourSeenApi = async (version = 'v1') => {
  const response = await apiClient.post('/users/me/product-tour', null, {
    params: { version },
  });
  return response.data;
};
