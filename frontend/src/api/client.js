import axios from 'axios';

const TOKEN_KEY = 'helpdesk_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Same-origin by default: in production Express serves this app, and in development
// Vite proxies /api to the backend (see vite.config.js). Set VITE_API_URL only when
// the frontend is hosted on a different domain than the API.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  // Unwrap axios' envelope so callers get { success, data, meta, message } directly.
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const body = error.response?.data || {};

    // Expired / invalid token -> log out everywhere (AuthContext listens for this).
    if (status === 401 && tokenStorage.get()) {
      tokenStorage.clear();
      window.dispatchEvent(new Event('auth:logout'));
    }

    let message = body.message;
    if (!message) {
      if (error.code === 'ECONNABORTED') message = 'The server took too long to respond. Please try again.';
      else if (!error.response) message = 'Cannot reach the server. Check your internet connection.';
      else message = 'Something went wrong. Please try again.';
    }

    return Promise.reject({ status, message, errors: body.errors || [] });
  }
);

export default api;
