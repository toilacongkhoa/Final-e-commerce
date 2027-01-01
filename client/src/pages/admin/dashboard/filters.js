import { create } from 'zustand';

// Dashboard dates and SQL buckets use Vietnam time, regardless of browser timezone.
const day = 86_400_000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

export function period(days) {
  const today = Date.now() + 7 * 3600000;
  return { from: iso(today - (days - 1) * day), to: iso(today) };
}

export const seedRange = { from: '2026-06-21', to: '2026-12-20' };
export const channels = {
  google: 'Google', facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram',
  youtube: 'YouTube', email: 'Email', direct: 'Trực tiếp',
};

export function reportParams(filters) {
  return { view: 'dashboard', ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) };
}

const defaults = () => ({ ...period(180), channel: '', category: '', skin: '', concern: '', kol: '' });
export const useFilters = create((set) => ({
  filters: defaults(),
  update: (values) => set((state) => ({ filters: { ...state.filters, ...values } })),
  reset: () => set({ filters: defaults() }),
}));
