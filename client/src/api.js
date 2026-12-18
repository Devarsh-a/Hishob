import axios from 'axios';
import { clearAuthSession, getStoredToken } from './auth';

const desktopApiUrl = window.hishobDesktop?.apiUrl;

const resolveBrowserApiUrl = () => {
  const configuredUrl = import.meta.env.REACT_APP_API_URL;

  if (configuredUrl) {
    return configuredUrl;
  }

  if (desktopApiUrl) {
    return desktopApiUrl;
  }

  const { protocol, hostname, port } = window.location;

  if (port === '5000') {
    return '/api/v1';
  }

  return `${protocol}//${hostname}:5000/api/v1`;
};

const baseURL = resolveBrowserApiUrl();

const api = axios.create({
  baseURL,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = error.config?.headers?.Authorization;
    if (error.response?.status === 401 && sentToken && sentToken === `Bearer ${getStoredToken()}`) {
      clearAuthSession();

      const next = window.location.hash === '#/history' ? '/history' : '/';
      window.location.replace(`#/login?expired=1&next=${next}`);
    }

    return Promise.reject(error);
  }
);

export default api;
