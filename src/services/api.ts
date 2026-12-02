import axios from 'axios';

export const API_ORIGIN = import.meta.env.VITE_API_BASE_URL || '';

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const smsService = {
  send: async (to: string, message: string) => {
    try {
      const response = await api.post('/sms/send', { to, message });
      return response.data;
    } catch (error) {
      console.error('SMS Send Error:', error);
      throw error;
    }
  }
};

export default api;
