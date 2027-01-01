import { useState } from 'react';
import { Link } from 'react-router-dom';
import { vnd } from '../../../lib/format';
import Chart, { axis, palette, percent } from './Chart';
import { useFilters } from './filters';

const roi = (item) => item.roi == null ? '—' : percent(item.roi);

function Partners({ query }) {
  const { filters: { kol: code }, update } = useFilters();
  const setCode = (kol) => update({ kol: kol === code ? '' : kol });
  const partners = (query.data ?? []).filter((item) => item.orders);
  const current = partners.find((item) => item.code === code) ?? partners[0];
  return (
    <Chart query={query} title="Hiệu quả KOL (triệu ₫)" empty={!current}
      events={{ click: ({ data }) => setCode(data.code) }} option={{
        tooltip: { formatter: ({ data }) => [data.name + ' · ' + data.orders + ' đơn',
          'Chi phí  ' + vnd(data.campaignCost), 'Doanh thu  ' + vnd(data.revenue), 'ROI  ' + roi(data)].join('\n') },
        xAxis: { ...axis, name: 'Chi phí', nameLocation: 'center', nameGap: 26, boundaryGap: [0, '14%'] },
        yAxis: { ...axis, name: 'Doanh thu', boundaryGap: [0, '14%'] }, grid: { top: 38, bottom: 49, left: 39, right: 25 },
        series: [{ type: 'scatter', symbolSize: (value) => Math.max(10, Math.sqrt(value[2]) * 5),
          data: partners.map((item) => ({ ...item, value: [item.campaignCost / 1e6, item.revenue / 1e6, item.orders],
            itemStyle: { color: palette[item === current ? 0 : 2] } })) }],
      }}>
      {current && <>
        <select aria-label="Đối tác" value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">Tất cả KOL</option>
          {partners.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
        <small>{current.name} · {current.orders} đơn · ROI {roi(current)}</small>
        <div className="report-breakdown">
          <div>Doanh thu từ mã giảm giá<strong>{vnd(current.revenue)}</strong></div>
          <div>Giá vốn<strong>{vnd(current.cost)}</strong></div>
          <div>Hoa hồng<strong>{vnd(current.commission)}</strong></div>
          <div>Chi phí chiến dịch<strong>{vnd(current.campaignCost)}</strong></div>
        </div>
      </>}
      {!!partners.length && <div className="report-scroll"><table className="report-table">
        <thead><tr><th>KOL</th><th>Đơn</th><th>Chi phí</th><th>Doanh thu</th><th>ROI</th></tr></thead>
        <tbody>{partners.map((p) => <tr key={p.code}>
          <td><button onClick={() => setCode(p.code)}>{p.name}</button></td><td>{p.orders}</td>
          <td>{vnd(p.campaignCost)}</td><td>{vnd(p.revenue)}</td><td>{roi(p)}</td>
        </tr>)}</tbody>
      </table></div>}
      <p>Chọn điểm hoặc tên để lọc toàn trang. Chỉ tính đơn đã thu tiền có mã KOL. ROI trừ giá vốn, hoa hồng và toàn bộ chi phí chiến dịch, sau đó chia cho chi phí chiến dịch.</p>
    </Chart>
  );
}

function Incidents({ query }) {
  const { hours = [], incidents = [] } = query.data ?? {};
  const [expanded, setExpanded] = useState(null);
  const [limit, setLimit] = useState(6);
  const [kind, setKind] = useState('');
  const alerts = incidents.filter((row) => !kind || kind === row.kind);
  const labels = { login: 'IP đăng nhập sai', payment: 'Lỗi thanh toán', cancel: 'Hủy đơn', voucher: 'Thử mã' };
  const sum = (key) => hours.reduce((total, row) => total + row[key], 0);
  return (
    <Chart query={query} title="Sự cố theo giờ" empty={!sum('logins') && !sum('payments') && !sum('cancellations')} option={{
      legend: { top: 5, icon: 'circle', itemWidth: 12, itemGap: 9 }, tooltip: { trigger: 'axis' },
      grid: { top: 64, bottom: 30, left: 36, right: 16 },
      xAxis: { type: 'category', data: hours.map(({ hour }) => hour + 'h') }, yAxis: { ...axis, minInterval: 1 },
      series: [
        { type: 'line', name: 'Sai đăng nhập', data: hours.map((row) => row.logins) },
        { type: 'line', name: 'Hủy đơn', data: hours.map((row) => row.cancellations) },
        { type: 'line', name: 'Lỗi thanh toán', data: hours.map((row) => row.payments) },
      ],
    }}>
      <div className="report-breakdown">
        <div>Đăng nhập thất bại<strong>{sum('logins')}</strong></div>
        <div>Thanh toán thất bại<strong>{sum('payments')}</strong></div>
      </div>
      <div className="report-breakdown">
        <div>Tỷ lệ thanh toán lỗi<strong>{sum('attempts') ? percent(sum('payments') / sum('attempts')) : '—'}</strong></div>
        <div>Đơn hủy<strong>{sum('cancellations')}</strong></div>
      </div>
      <p>Giờ Việt Nam. Đăng nhập tính toàn hệ thống. Mã giảm giá thống kê theo phiên truy cập.</p>
      <h4>Nhật ký cảnh báo</h4>
      <select aria-label="Loại cảnh báo" value={kind} onChange={(e) => { setKind(e.target.value); setLimit(6); }}>
        <option value="">Tất cả cảnh báo</option>
        {Object.entries(labels).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      <p>Ngưỡng minh họa mỗi giờ, chỉ để hiển thị. Vàng từ 2 lần, đỏ từ 5 lần. Mỗi lỗi thanh toán đều được liệt kê.</p>
      {!alerts.length && <p>Không có cảnh báo trong kỳ.</p>}
      {alerts.slice(0, limit).map((row) => {
        const id = JSON.stringify([row.kind, row.key, row.date, row.hour]);
        const count = row.logs.length;
        const level = count >= 5 ? 'high' : count >= 2 ? 'medium' : 'low';
        return <div key={id} className="report-alert">
          <button aria-expanded={expanded === id} onClick={() => setExpanded(expanded === id ? null : id)}>
            <span>{labels[row.kind]} {['login', 'voucher'].includes(row.kind) && row.key}
              <small>{row.date.split('-').reverse().join('/')} · {row.hour}h</small></span>
            <b className={level}>{count} lần {expanded === id ? '−' : '+'}</b>
          </button>
          {expanded === id && <>
            <ul>{row.logs.map(({ atTime, detail, orderCode }, i) => <li key={i}>
              {new Date(atTime).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {detail}
              {orderCode && <Link to="/admin/nhat-ky" state={{ auditQuery: orderCode }}> · Xem nhật ký đơn ↗</Link>}
            </li>)}</ul>
            {row.kind === 'login' && <Link to="/admin/nhat-ky" state={{ auditQuery: row.key }}>Nhật ký của IP này ↗</Link>}
          </>}
        </div>;
      })}
      {limit < alerts.length && <button onClick={() => setLimit(limit + 6)}>Xem thêm</button>}
      <Link to="/admin/nhat-ky">Nhật ký bảo mật ↗</Link>
    </Chart>
  );
}

export default function Operations({ reports }) {
  return <>
    <Partners query={reports['kol-roi']} />
    <Incidents query={reports.security} />
  </>;
}
