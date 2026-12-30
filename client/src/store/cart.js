// Giỏ hàng phía client (lưu localStorage). TODO(SV2, tuần 2): đồng bộ với /api/cart khi đăng nhập
// để server phát hiện giỏ hàng bỏ quên.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { track } from '../lib/tracker';

export const useCart = create(persist((set, get) => ({
  items: [],
  giftBag: null,
  setGiftBag(giftBag) { set({ giftBag }); },
  add(product, qty = 1, source = 'product') {
    const { id, slug, name, brand, stock, images } = product;
    const items = get().items;
    const previous = items.find((item) => item.id === id)?.qty ?? 0;
    const added = Math.min(qty, (stock ?? Infinity) - previous);
    if (!Number.isSafeInteger(added) || added < 1) return;
    const line = {
      id, slug, name, brand: brand?.name, stock, image: images?.[0]?.url,
      price: product.salePrice ?? product.price, qty: previous + added,
    };
    // Đặt món vừa thêm lên đầu, kể cả khi đã có cùng mã hàng.
    set({ items: [line, ...items.filter((item) => item.id !== id)] });
    track('add_to_cart', { productId: id, qty: added, source });
  },
  setQty(id, qty) {
    if (!Number.isSafeInteger(qty)) return;
    set({ items: get().items.map((item) => item.id === id
      ? { ...item, qty: Math.max(1, Math.min(qty, item.stock ?? Infinity)) }
      : item) });
  },
  remove(id) {
    const items = get().items.filter((item) => item.id !== id);
    set({ items, giftBag: items.length ? get().giftBag : null });
  },
  clear() { set({ items: [], giftBag: null }); },
}), { name: 'gl_cart' }));

export const cartCount = (s) => s.items.reduce((n, i) => n + i.qty, 0);
export const cartTotal = (s) => s.items.reduce((n, i) => n + i.qty * i.price, 0);
