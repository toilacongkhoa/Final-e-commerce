import { create } from 'zustand';
import { api, refreshSession, setAccessToken } from '../lib/api';

const readCookie = (name) => document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1];

export const useAuth = create((set) => ({
  user: null,
  ready: false,
  async init() {
    try { const { user } = await refreshSession(); set({ user }); } catch { /* chưa đăng nhập */ }
    set({ ready: true });
  },
  async login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    setAccessToken(data.accessToken);
    set({ user: data.user });
    return data.user;
  },
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    setAccessToken(data.accessToken);
    set({ user: data.user });
    return data.user;
  },
  async logout() {
    await api.post('/auth/logout', null, { headers: { 'X-CSRF-Token': readCookie('csrf_token') ?? '' } }).catch(() => {});
    setAccessToken(null);
    set({ user: null });
  },
}));
