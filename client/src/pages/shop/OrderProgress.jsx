import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelOrder } from '../../services/order.service';
import { errorMessage } from '../../lib/api';
import { orderStatus, stages, updateProgress } from '../../lib/demoOrders';
import { confirmAction, notify } from '../../store/feedback';
import { useAuth } from '../../store/auth';
import Button from '../../components/ui/Button';
import './Payment.css';

const date = (time) => new Date(time).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

export default function OrderProgress({ order, onChange }) {
  const user = useAuth((state) => state.user);
  const cache = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => cancelOrder(order.ref),
    onSuccess: next => {
      cache.setQueryData(['orders', user.id, order.ref], next);
      for (const key of ['products', 'product', 'admin']) cache.invalidateQueries({ queryKey: [key] });
      notify('Đã hủy đơn ' + order.ref + '.');
    },
    onError: error => notify(errorMessage(error)),
    onSettled: () => cache.invalidateQueries({ queryKey: ['orders', user.id] }),
  });
  const { cancelled, times = [order.date], step = 0 } = order;
  function change(cancel = false) {
    const next = updateProgress(user, order.ref, cancel);
    if (!next) return notify('Không thể cập nhật đơn này.');
    onChange(next);
    notify('Đơn thử · ' + orderStatus(next));
  }
  return (
    <section className="order-progress">
      <div className="gl-row"><h2>Theo dõi đơn</h2><span className="gl-label">{order.persisted ? orderStatus(order) : 'Mô phỏng'}</span></div>
      <ol aria-live="polite">
        {stages.map((stage, index) => cancelled && index > step ? null : (
          <li key={stage} data-done={step >= index} aria-current={!cancelled && index === step ? 'step' : undefined}>
            <span>{stage}</span>{times[index] && <small>{date(times[index])}</small>}
          </li>
        ))}
        {cancelled && <li className="order-cancelled">Đã hủy <small>{date(cancelled)}</small></li>}
      </ol>
      {order.persisted && order.status === 'PENDING' && order.method === 'COD' && !order.paidAt &&
        <button className="store-text-link" disabled={cancel.isPending} onClick={() => confirmAction('Hủy đơn hàng?',
          'Đơn ' + order.ref + ' sẽ được hủy và vẫn có trong lịch sử.', 'Hủy đơn', () => cancel.mutate())}>Hủy đơn</button>}
      {!order.persisted && !cancelled && step < stages.length - 1 && <div className="progress-actions">
        <Button onClick={() => change()}>Mô phỏng bước tiếp →</Button>
        {step < 2 && <button className="store-text-link" onClick={() => confirmAction('Hủy đơn thử?',
          'Đơn ' + order.ref + ' sẽ dừng ở bước hiện tại và vẫn có trong lịch sử.', 'Hủy đơn', () => change(true))}>Hủy đơn</button>}
      </div>}
    </section>
  );
}
