import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = Cookies.get('accessToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = Cookies.get('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data;

          Cookies.set('accessToken', accessToken, { expires: 1 });
          Cookies.set('refreshToken', newRefreshToken, { expires: 7 });

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          }

          return api(originalRequest);
        }
      } catch (refreshError) {
        // Clear tokens and redirect to login
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; firstName: string; lastName?: string }) =>
    api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  logout: (refreshToken?: string) =>
    api.post('/auth/logout', { refreshToken }),

  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),

  me: () =>
    api.get('/auth/me'),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', data),
};

// Habits API
export const habitsApi = {
  getAll: (includeArchived?: boolean) =>
    api.get('/habits', { params: { includeArchived } }),

  getToday: () =>
    api.get('/habits/today'),

  getOne: (id: string) =>
    api.get(`/habits/${id}`),

  create: (data: {
    title: string;
    description?: string;
    color?: string;
    icon?: string;
    frequency?: string;
    customDays?: number[];
    reminderTime?: string;
    startDate?: string;
    targetCount?: number;
  }) => api.post('/habits', data),

  update: (id: string, data: any) =>
    api.patch(`/habits/${id}`, data),

  archive: (id: string) =>
    api.post(`/habits/${id}/archive`),

  unarchive: (id: string) =>
    api.post(`/habits/${id}/unarchive`),

  delete: (id: string) =>
    api.delete(`/habits/${id}`),

  toggle: (id: string, data: { date: string; notes?: string }) =>
    api.post(`/habits/${id}/toggle`, data),

  getLogs: (id: string, startDate: string, endDate: string) =>
    api.get(`/habits/${id}/logs`, { params: { startDate, endDate } }),
};

// Users API
export const usersApi = {
  getProfile: () =>
    api.get('/users/profile'),

  updateProfile: (data: { firstName?: string; lastName?: string; timezone?: string }) =>
    api.patch('/users/profile', data),

  getStats: () =>
    api.get('/users/stats'),
};

// Analytics API
export const analyticsApi = {
  getDashboard: () =>
    api.get('/analytics/dashboard'),

  getWeekly: (startDate?: string, endDate?: string) =>
    api.get('/analytics/weekly', { params: { startDate, endDate } }),

  getMonthly: (year?: number, month?: number) =>
    api.get('/analytics/monthly', { params: { year, month } }),

  getHeatmap: (months?: number) =>
    api.get('/analytics/heatmap', { params: { months } }),

  getWeeklyComparison: () =>
    api.get('/analytics/weekly-comparison'),

  getMonthlyComparison: () =>
    api.get('/analytics/monthly-comparison'),

  getHabitAnalytics: (habitId: string) =>
    api.get(`/analytics/habits/${habitId}`),

  exportData: (format: 'csv' | 'json' = 'json', startDate?: string, endDate?: string) =>
    api.get('/analytics/export', {
      params: { format, startDate, endDate },
      responseType: format === 'csv' ? 'blob' : 'json',
    }),
};
