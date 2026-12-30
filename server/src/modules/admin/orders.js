import { HttpError } from '../../lib/httpError.js';

export async function changeOrder(db, id, { status }) {
  const order = await db.order.findUniqueOrThrow({ where: { id },
    select: { status: true, paymentMethod: true, paidAt: true, total: true, code: true } });
  const cod = order.paymentMethod === 'COD';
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
  if (collect) {
    const payment = await db.payment.findFirst({ where: { orderId: id, provider: 'COD', status: 'PENDING' } });
    if (payment) await db.payment.update({ where: { id: payment.id }, data: { status: 'SUCCESS' } });
    else await db.payment.create({ data: { provider: 'COD', status: 'SUCCESS', orderId: id,
      txnRef: order.code + '-COD', amount: order.total } });
  }
  return { id, meta: { from: order.status, to: status } };
}
