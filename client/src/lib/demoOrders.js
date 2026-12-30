// Đơn mô phỏng chỉ tồn tại trong tab hiện tại. Không lưu biểu mẫu liên hệ.
export const freeShipping = 500000;
export const campaigns = [
  ['linh_beauty', 'Linh Beauty', 'LINH10'], ['mai_skin', 'Mai Skin', 'MAI10'],
  ['an_review', 'An Review', 'AN10'], ['ha_glow', 'Hà Glow', 'HA10'],
  ['vy_daily', 'Vy Daily', 'VY10'], ['thu_makeup', 'Thu Makeup', 'THU10'],
  ['minh_care', 'Minh Care', 'MINH10'], ['yen_blog', 'Yến Blog', 'YEN10'],
];
export const coupons = [...campaigns.map((entry) => entry[2]),
  'WELCOME10', 'GLOW10', 'SKIN10', 'SUMMER10', 'BEAUTY10', 'FLASH10', 'WINTER10'];

export function demoTotals(subtotal, code) {
  const shipping = subtotal >= freeShipping ? 0 : 30000;
  const discount = subtotal >= 300000 && coupons.includes(code) ? Math.min(100000, Math.round(subtotal * .1)) : 0;
  return { subtotal, shipping, discount, code: discount ? code : '', total: subtotal + shipping - discount };
}

const key = (user) => 'gl_demo_orders_' + (user?.id ?? 'guest');

export function readOrders(user) {
  return JSON.parse(sessionStorage.getItem(key(user)) ?? '[]');
}

export function recordOrder(user, details) {
  const order = { ...details, ref: 'GL-' + crypto.randomUUID().slice(0, 8).toUpperCase(), date: Date.now() };
  sessionStorage.setItem(key(user), JSON.stringify([order, ...readOrders(user)].slice(0, 30)));
  return order;
}

export const stages = ['Đã nhận đơn', 'Đang chuẩn bị', 'Đang giao', 'Đã giao'];

export function orderStatus(order) {
  return order.cancelled ? 'Đã hủy' : stages[order.step ?? 0];
}

export function updateProgress(user, ref, cancel) {
  const orders = readOrders(user);
  const order = orders.find((item) => item.ref === ref);
  if (!order || order.cancelled || (order.step ?? 0) >= stages.length - 1) return;
  if (cancel) {
    if ((order.step ?? 0) > 1) return;
    order.cancelled = Date.now();
  } else {
    order.step = (order.step ?? 0) + 1;
    order.times = [...(order.times ?? [order.date]), Date.now()];
  }
  sessionStorage.setItem(key(user), JSON.stringify(orders));
  return order;
}
