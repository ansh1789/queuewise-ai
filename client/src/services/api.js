import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let inMemoryToken = null;

export const setAuthToken = (token) => {
  inMemoryToken = token || null;
};

export const getAuthToken = () => inMemoryToken;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export default api;
