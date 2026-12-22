import { reconnectSocket } from '@/hooks/useSocket';
import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor — attach CSRF token from cookie
api.interceptors.request.use((config) => {
  // For state-changing methods, extract CSRF token from cookie
  if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase())) {
    const csrfToken = getCookie('que_csrf_token') || getCookie('csrf-token');
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

let refreshPromise;

// Response interceptor — unwrap { success, data, error } envelope
api.interceptors.response.use(
  (response) => {
    // If enveloped with success: true, return response.data so response.data.user etc. are accessible
    if (/^\/auth\/(login|logout|refresh)$/.test(response.config.url)) reconnectSocket();
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // 401 — attempt token refresh once for non-auth requests
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        refreshPromise ??= api.post('/auth/refresh', {}).finally(() => {
          refreshPromise = null;
        });
        await refreshPromise;
        return api(originalRequest);
      } catch {
        // Refresh failed — reject cleanly so Zustand auth store or ProtectedRoute handles state
        return Promise.reject(error.response?.data?.error || error);
      }
    }

    // Extract error body for consumers
    const apiError = error.response?.data?.error || {
      code: 'NETWORK_ERROR',
      message: error.message || 'Network error',
    };

    return Promise.reject(apiError);
  }
);

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
}

export default api;
