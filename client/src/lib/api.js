// Client HTTP dùng chung. Access token giữ trong bộ nhớ (không localStorage, tránh XSS đánh cắp);
// refresh token nằm trong cookie httpOnly, gửi kèm header CSRF khi làm mới.
import axios from 'axios';

let accessToken = null;
export const setAccessToken = (t) => { accessToken = t; };

export function csrfHeaders() {
  const token = document.cookie.split('; ').find((cookie) => cookie.startsWith('csrf_token='));
  return { 'X-CSRF-Token': token?.slice('csrf_token='.length) ?? '' };
}

export const api = axios.create({ baseURL: '/api', withCredentials: true });

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing = null;
export const refreshSession = () => {
  refreshing ??= axios
    .post('/api/auth/refresh', null, { withCredentials: true, headers: csrfHeaders() })
    .then((r) => { setAccessToken(r.data.accessToken); return r.data; })
    .finally(() => { refreshing = null; });
  return refreshing;
};

api.interceptors.response.use(undefined, async (error) => {
  const original = error.config;
  if (error.response?.status === 401 && !original._retry && !original.url.startsWith('/auth/')) {
    original._retry = true;
    try {
      await refreshSession();
      return api(original);
    } catch { /* hết phiên: trả lỗi gốc */ }
  }
  return Promise.reject(error);
});

export const errorMessage = (e) => e?.response?.data?.error ?? 'Có lỗi xảy ra, vui lòng thử lại';
