import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useAuth } from './auth';
import { notify } from './feedback';

const empty = [];
const useSaved = create(persist((set) => ({
  lists: {},
  replace(owner, list) {
    set(({ lists }) => ({ lists: { ...lists, [owner]: list } }));
  },
}), { name: 'gl_favorites', partialize: ({ lists }) => ({ lists }) }));

export function useFavorites() {
  const owner = useAuth((state) => state.user?.id ?? 'guest');
  const slugs = useSaved((state) => state.lists[owner] ?? empty);
  const replace = useSaved((state) => state.replace);
  function toggle(slug) {
    const saved = slugs.includes(slug);
    replace(owner, saved ? slugs.filter((item) => item !== slug) : [slug, ...slugs]);
    notify(saved ? 'Đã bỏ khỏi danh sách yêu thích.' : 'Đã lưu vào danh sách yêu thích.');
  }
  return { slugs, toggle };
}
