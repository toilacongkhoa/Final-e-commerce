import { HttpError } from '../../lib/httpError.js';

export async function recordPurchase(db, order, id) {
  const { sessionId, userId, utmSource, utmMedium, utmCampaign } = order;
  if (sessionId) await db.event.create({ data: {
    sessionId, userId, utmSource, utmMedium, utmCampaign, eventName: 'purchase',
    props: { order_id: id, total: order.total },
  } });
}

export async function changeOrder(db, id, { status, paymentFailed = false }) {
  const order = await db.order.findUniqueOrThrow({ where: { id },
    select: { status: true, paymentMethod: true, paidAt: true, total: true, code: true,
      checkoutKey: true, voucherId: true, sessionId: true, userId: true,
      utmSource: true, utmMedium: true, utmCampaign: true } });
  const cod = order.paymentMethod === 'COD';
  if (!cod && order.checkoutKey && status === 'CANCELLED' && !paymentFailed) {
    throw new HttpError(409, 'Đơn đang chờ kết quả từ VNPay.');
  }
  const allowed = {
    PENDING: cod && !order.paidAt ? ['SHIPPING', 'CANCELLED'] : order.paidAt ? ['SHIPPING'] : ['CANCELLED'],
    PAID: ['SHIPPING'],
    SHIPPING: cod || order.paidAt ? ['COMPLETED'] : [],
  };
  if (!allowed[order.status]?.includes(status)) throw new HttpError(409, 'Không thể chuyển trạng thái đơn hàng này.');
  const now = new Date();
  const complete = status === 'COMPLETED';
  const collect = complete && cod && !order.paidAt;
  const changed = await db.order.updateMany({
    where: { id, status: order.status, paidAt: order.paidAt },
    data: { status, ...(complete && { completedAt: now }), ...(collect && { paidAt: now }),
      ...(status === 'CANCELLED' && { cancelledAt: now }) },
  });
  if (!changed.count) throw new HttpError(409, 'Đơn vừa thay đổi. Hãy tải lại trước khi cập nhật.');
  // Chỉ đơn tạo từ giỏ đã giữ hàng. Dữ liệu mẫu không trừ kho.
  if (status === 'CANCELLED' && order.checkoutKey) {
    const items = await db.orderItem.findMany({ where: { orderId: id }, orderBy: { productId: 'asc' } });
    for (const { productId, qty } of items) {
      await db.product.update({ where: { id: productId }, data: { stock: { increment: qty } } });
    }
    if (order.voucherId) await db.voucher.updateMany({
      where: { id: order.voucherId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } },
    });
    // Chưa thu tiền nên không tính hủy COD là một lần thanh toán thất bại.
    await db.payment.deleteMany({ where: { orderId: id, provider: 'COD', status: 'PENDING' } });
  }
  if (collect) {
    const payment = await db.payment.findFirst({ where: { orderId: id, provider: 'COD', status: 'PENDING' } });
    if (payment) await db.payment.update({ where: { id: payment.id }, data: { status: 'SUCCESS' } });
    else await db.payment.create({ data: { provider: 'COD', status: 'SUCCESS', orderId: id,
      txnRef: order.code + '-COD', amount: order.total } });
    await recordPurchase(db, order, id);
  }
  return { id, meta: { from: order.status, to: status } };
}
