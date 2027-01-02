// Đơn mô phỏng chỉ tồn tại trong tab hiện tại. Không lưu biểu mẫu liên hệ.
export const freeShipping = 500000;
export const campaigns = [
  ['linh_beauty', 'Linh Beauty', 'LINH10'], ['mai_skin', 'Mai Skin', 'MAI10'],
  ['an_review', 'An Review', 'AN10'], ['ha_glow', 'Hà Glow', 'HA10'],
  ['vy_daily', 'Vy Daily', 'VY10'], ['thu_makeup', 'Thu Makeup', 'THU10'],
  ['minh_care', 'Minh Care', 'MINH10'], ['yen_blog', 'Yến Blog', 'YEN10'],
];
const key = (user) => 'gl_demo_orders_' + (user?.id ?? 'guest');

export function readOrders(user) {
  return JSON.parse(sessionStorage.getItem(key(user)) ?? '[]');
}

export const stages = ['Đã nhận đơn', 'Đang chuẩn bị', 'Đang giao', 'Đã giao'];

export function orderStatus(order) {
  if (order.paymentMethod === 'VNPAY' && order.status === 'PENDING') return 'Chờ thanh toán';
  if (order.status === 'REFUNDED') return 'Đã hoàn tiền';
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
