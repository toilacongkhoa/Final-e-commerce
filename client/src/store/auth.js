import { create } from 'zustand';
import { csrfHeaders, refreshSession } from '../lib/api';
import * as auth from '../services/auth.service';

export const useAuth = create((set) => ({
  user: null,
  ready: false,
  async init() {
    if (!csrfHeaders()['X-CSRF-Token']) {
      set({ ready: true });
      return;
    }
    try {
      const { user } = await refreshSession();
      set({ user });
    } catch { /* chưa đăng nhập */ }
    set({ ready: true });
  },
  async login(email, password) {
    const user = await auth.login(email, password);
    set({ user });
    return user;
  },
  async register(payload) {
    const user = await auth.register(payload);
    set({ user });
    return user;
  },
  async logout() {
    await auth.logout().catch(() => {}); // Vẫn đăng xuất cục bộ khi mất kết nối.
    set({ user: null });
  },
}));
