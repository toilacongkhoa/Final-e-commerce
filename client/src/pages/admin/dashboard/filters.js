// Bộ lọc dùng chung cho mọi biểu đồ (cross-filter).
import { create } from 'zustand';

const iso = (d) => d.toISOString().slice(0, 10);

export const useFilters = create((set) => ({
  filters: { from: iso(new Date(Date.now() - 180 * 86_400_000)), to: iso(new Date()), channel: undefined, category: undefined, skin: undefined },
  setFilter: (key, value) => set((s) => ({ filters: { ...s.filters, [key]: value } })),
  reset: () => set({ filters: { from: iso(new Date(Date.now() - 180 * 86_400_000)), to: iso(new Date()) } }),
}));
