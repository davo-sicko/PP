import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  withCredentials: true, // Важно для передачи httpOnly cookie (refresh token)
  timeout: 20000,
});

export const mediaURL = (value) => {
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  const base = api.defaults.baseURL.replace(/\/api\/?$/, '');
  return `${base}${value.startsWith('/') ? value : `/${value}`}`;
};

export async function uploadFile(file, onProgress) {
  if (!file) throw new Error('Выберите файл');
  if (file.size > 99 * 1024 * 1024) throw new Error('Максимальный размер файла — 99 МБ');
  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav', 'audio/ogg'].includes(file.type)) throw new Error('Неподдерживаемый тип файла');
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post('/uploads', form, { timeout: 180000, onUploadProgress: e => onProgress?.(e.total ? Math.round(e.loaded * 100 / e.total) : 0) });
  return data.url;
}

export function errorMessage(error) {
  return error?.response?.data?.error || error?.response?.data?.message || error?.message || 'Произошла ошибка';
}

// Добавляем access token к каждому запросу
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Обработка 401 ошибки (истек access token)
let refreshPromise;
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !originalRequest.url?.startsWith('/auth/')) {
      originalRequest._retry = true;
      try {
        // Пытаемся обновить токен по httpOnly cookie
        if (!refreshPromise) refreshPromise = axios.post(
          `${api.defaults.baseURL}/auth/refresh`,
          {},
          { withCredentials: true, timeout: 20000 }
        ).finally(() => { refreshPromise = null; });
        const { data } = await refreshPromise;
        
        // Сохраняем новые данные
        useAuthStore.getState().setAuth({ user: data.user, accessToken: data.accessToken });
        
        // Повторяем изначальный запрос с новым токеном
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Если обновить не удалось — разлогиниваем
        useAuthStore.getState().clearAuth();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
