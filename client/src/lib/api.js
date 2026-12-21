// Client HTTP dùng chung. Access token giữ trong bộ nhớ (không localStorage, tránh XSS đánh cắp);
// refresh token nằm trong cookie httpOnly, gửi kèm header CSRF khi làm mới.
import axios from 'axios';

let accessToken = null;
export const setAccessToken = (t) => { accessToken = t; };

const readCookie = (name) => document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1];

export const api = axios.create({ baseURL: '/api', withCredentials: true });

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing = null;
export const refreshSession = () => {
  refreshing ??= axios
    .post('/api/auth/refresh', null, { withCredentials: true, headers: { 'X-CSRF-Token': readCookie('csrf_token') ?? '' } })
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
