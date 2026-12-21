// Giỏ hàng phía client (lưu localStorage). TODO(SV2, tuần 2): đồng bộ với /api/cart khi đăng nhập
// để server phát hiện giỏ hàng bỏ quên.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { track } from '../lib/tracker';

export const useCart = create(persist((set, get) => ({
  items: [], // { id, slug, name, price, image, qty }
  add(product, qty = 1, source = 'product') {
    const price = product.salePrice ?? product.price;
    const items = [...get().items];
    const found = items.find((i) => i.id === product.id);
    if (found) found.qty += qty;
    else items.push({ id: product.id, slug: product.slug, name: product.name, price, image: product.images?.[0]?.url, qty });
    set({ items });
    track('add_to_cart', { productId: product.id, qty, source });
  },
  setQty(id, qty) { set({ items: get().items.map((i) => (i.id === id ? { ...i, qty: Math.max(1, qty) } : i)) }); },
  remove(id) { set({ items: get().items.filter((i) => i.id !== id) }); },
  clear() { set({ items: [] }); },
}), { name: 'gl_cart' }));

export const cartCount = (s) => s.items.reduce((n, i) => n + i.qty, 0);
export const cartTotal = (s) => s.items.reduce((n, i) => n + i.qty * i.price, 0);
