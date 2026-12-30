import { useQuery, useIsFetching, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { vnd } from '../../../lib/format';
import Seo from '../../../components/Seo';
import { channels, period, reportParams, seedRange, useFilters } from './filters';
import Reports from './Reports';
import './Dashboard.css';

const percent = (value) => value.toLocaleString('vi-VN', { style: 'percent', minimumFractionDigits: 2 });

const metrics = [
  ['revenue', 'Doanh thu', vnd],
  ['orders', 'Đơn hàng'],
  ['aov', 'Trung bình mỗi đơn', vnd],
  ['conversionRate', 'Tỷ lệ chuyển đổi', percent],
  ['customers', 'Khách hàng'],
  ['repeatRate', 'Tỷ lệ mua lại', percent],
];

export default function Dashboard() {
  const { filters, update, reset } = useFilters();
  const { from, to, channel } = filters;
  const valid = Boolean(from && to && from <= to);
  const client = useQueryClient();
  const fetching = useIsFetching({ queryKey: ['dashboard', filters] });
  const refresh = () => client.invalidateQueries({ queryKey: ['dashboard', filters] });
  const kpi = useQuery({
    queryKey: ['dashboard', filters, 'kpi'],
    queryFn: ({ signal }) => api.get('/analytics/kpi', { params: reportParams(filters), signal }).then((r) => r.data),
    enabled: valid,
  });
  return (
    <section className="admin-grid admin-dashboard">
      <Seo title="Tổng quan · Quản trị" />
      <header>
        <h1>Tổng quan</h1>
        <button className="admin-primary" disabled={!valid || Boolean(fetching)} onClick={refresh}>
          {fetching ? 'Đang tải…' : '↻ Làm mới'}
        </button>
      </header>
      <div className="admin-tools report-filters">
        <label>Từ ngày<input type="date" value={from} onChange={(e) => update({ from: e.target.value })} /></label>
        <label>Đến ngày<input type="date" value={to} onChange={(e) => update({ to: e.target.value })} /></label>
        <label>Kênh bán<select value={channel} onChange={(e) => update({ channel: e.target.value })}>
          <option value="">Tất cả kênh</option>
          {Object.entries(channels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <div className="report-presets">
          {[7, 30].map((days) => {
            const range = period(days);
            return <button key={days} aria-pressed={from === range.from && to === range.to}
              onClick={() => update(range)}>{days} ngày</button>;
          })}
          <button aria-pressed={from === seedRange.from && to === seedRange.to}
            onClick={() => update(seedRange)}>Kỳ mẫu</button>
          <button onClick={reset}>Đặt lại</button>
        </div>
      </div>
      {!valid ? <p role="alert">Chọn đủ hai ngày và đặt ngày bắt đầu trước hoặc bằng ngày kết thúc.</p> :
        kpi.isError ? <p role="alert">Chưa tải được chỉ số. <button onClick={() => kpi.refetch()}>Thử lại</button></p> :
        <dl className="admin-metrics" aria-live="polite">
          {metrics.map(([key, name, format]) => {
            const value = kpi.data?.[key];
            return <div key={key}><dt>{name}</dt>
              <dd>{Number.isFinite(value) ? (format ? format(value) : value.toLocaleString('vi-VN')) : '—'}</dd>
            </div>;
          })}
        </dl>}
      {valid && <>
        {kpi.data && <p className="report-note">Giờ Việt Nam · Đơn đã thanh toán, đang giao hoặc hoàn tất.
          {' '}Chuyển đổi tính trên {kpi.data.sessions.toLocaleString('vi-VN')} phiên truy cập{channel && ' từ ' + channels[channel]}.
          {' '}Mua lại tính theo khách có ít nhất hai đơn trong kỳ.</p>}
        <Reports filters={filters} />
      </>}
    </section>
  );
}
