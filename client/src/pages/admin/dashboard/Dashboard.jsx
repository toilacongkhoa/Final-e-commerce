import { useMutation, useQuery, useIsFetching, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { vnd, SKIN_LABEL, CONCERN_LABEL } from '../../../lib/format';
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

function Comparison({ data, field }) {
  if (!data?.series) return null;
  const values = data.series.map((row) => row[field]);
  const max = Math.max(...values) || 1;
  const points = values.map((value, i) => [i * 100 / Math.max(1, values.length - 1), 29 - value / max * 26]);
  const previous = data.previous[field];
  const delta = previous ? (data[field] - previous) / previous : null;
  const label = delta == null ? (data[field] ? 'Kỳ trước 0' : 'Không đổi') :
    delta === 0 ? 'Không đổi' : (delta > 0 ? '↑ ' : '↓ ') + percent(Math.abs(delta));
  return <>
    <svg className="report-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,32 ${points.join(' ')} 100,32`} fill="currentColor" opacity=".1" />
      <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
    <small className={delta < 0 ? 'report-down' : 'report-up'}>{label}</small>
  </>;
}

export default function Dashboard() {
  const { filters, update, reset } = useFilters();
  const { from, to, channel } = filters;
  const valid = Boolean(from && to && from <= to);
  const client = useQueryClient();
  const fetching = useIsFetching({ queryKey: ['dashboard', filters] });
  const options = useQuery({ queryKey: ['dashboard-options'], queryFn: async () => (await api.get('/analytics/options')).data });
  const refresh = useMutation({
    mutationFn: () => api.post('/analytics/refresh'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['dashboard'] }),
  });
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
        <button className="admin-primary" disabled={!valid || Boolean(fetching) || refresh.isPending} onClick={() => refresh.mutate()}>
          {refresh.isPending ? 'Đang tổng hợp…' : fetching ? 'Đang tải…' : '↻ Làm mới'}
        </button>
      </header>
      {refresh.isError && <p role="alert">Chưa cập nhật được bảng tổng hợp. Vui lòng thử lại.</p>}
      {refresh.isSuccess && <p role="status">Đã cập nhật 6 bảng tổng hợp.</p>}
      {options.isError && <button onClick={() => options.refetch()}>Tải lại danh mục và KOL</button>}
      <div className="admin-tools report-filters">
        <label>Từ ngày<input type="date" value={from} onChange={(e) => update({ from: e.target.value })} /></label>
        <label>Đến ngày<input type="date" value={to} onChange={(e) => update({ to: e.target.value })} /></label>
        <label>Kênh bán<select value={channel} onChange={(e) => update({ channel: e.target.value })}>
          <option value="">Tất cả kênh</option>
          {Object.entries(channels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        {[
          ['category', 'Danh mục', options.data?.categories.map((c) => [c.slug, c.name])],
          ['skin', 'Loại da', Object.entries(SKIN_LABEL)],
          ['concern', 'Vấn đề da', Object.entries(CONCERN_LABEL)],
          ['kol', 'KOL', options.data?.kols.map((k) => [k.code, k.name])],
        ].map(([key, label, choices]) => <label key={key}>{label}
          <select value={filters[key]} onChange={(e) => update({ [key]: e.target.value })}>
            <option value="">Tất cả</option>
            {choices?.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>)}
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
              <Comparison data={kpi.data} field={key} />
            </div>;
          })}
        </dl>}
      {valid && <>
        {kpi.data && <p className="report-note">So với kỳ liền trước cùng số ngày · Giờ Việt Nam · Đơn đã thanh toán, đang giao hoặc hoàn tất.
          {' '}Chuyển đổi tính trên {kpi.data.sessions.toLocaleString('vi-VN')} phiên truy cập{channel && ' từ ' + channels[channel]}.
          {' '}Mua lại tính theo khách có ít nhất hai đơn trong kỳ.</p>}
        {(filters.category || filters.skin || filters.concern) && <p className="report-note">
          Bộ lọc sản phẩm chọn các đơn và phiên có ít nhất một sản phẩm phù hợp. Doanh thu tính trên toàn đơn.
        </p>}
        {filters.kol && <p className="report-note">Đơn hàng lọc theo mã giảm giá của KOL, phiên truy cập lọc theo chiến dịch KOL.</p>}
        <Reports filters={filters} />
      </>}
    </section>
  );
}
