import { orderStatus, stages, updateProgress } from '../../lib/demoOrders';
import { confirmAction, notify } from '../../store/feedback';
import { useAuth } from '../../store/auth';
import Button from '../../components/ui/Button';
import './Payment.css';

const date = (time) => new Date(time).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

export default function OrderProgress({ order, onChange }) {
  const user = useAuth((state) => state.user);
  const { cancelled, times = [order.date], step = 0 } = order;
  function change(cancel = false) {
    const next = updateProgress(user, order.ref, cancel);
    if (!next) return notify('Không thể cập nhật đơn này.');
    onChange(next);
    notify('Đơn thử · ' + orderStatus(next));
  }
  return (
    <section className="order-progress">
      <div className="gl-row"><h2>Theo dõi đơn</h2><span className="gl-label">Mô phỏng</span></div>
      <ol aria-live="polite">
        {stages.map((stage, index) => cancelled && index > step ? null : (
          <li key={stage} data-done={step >= index} aria-current={!cancelled && index === step ? 'step' : undefined}>
            <span>{stage}</span>{times[index] && <small>{date(times[index])}</small>}
          </li>
        ))}
        {cancelled && <li className="order-cancelled">Đã hủy <small>{date(cancelled)}</small></li>}
      </ol>
      {!cancelled && step < stages.length - 1 && <div className="progress-actions">
        <Button onClick={() => change()}>Mô phỏng bước tiếp →</Button>
        {step < 2 && <button className="store-text-link" onClick={() => confirmAction('Hủy đơn thử?',
          'Đơn ' + order.ref + ' sẽ dừng ở bước hiện tại và vẫn có trong lịch sử.', 'Hủy đơn', () => change(true))}>Hủy đơn</button>}
      </div>}
    </section>
  );
}
