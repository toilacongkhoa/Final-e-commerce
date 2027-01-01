import { useState } from 'react';
import { Link } from 'react-router-dom';
import { vnd } from '../../../lib/format';
import Chart, { axis, palette, percent } from './Chart';

const roi = (item) => item.roi == null ? '—' : percent(item.roi);

function Partners({ query }) {
  const [code, setCode] = useState('');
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
        <select aria-label="Đối tác" value={current.code} onChange={(e) => setCode(e.target.value)}>
          {partners.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
        <small>{current.orders} đơn · ROI {roi(current)}</small>
        <div className="report-breakdown">
          <div>Doanh thu từ mã giảm giá<strong>{vnd(current.revenue)}</strong></div>
          <div>Giá vốn<strong>{vnd(current.cost)}</strong></div>
          <div>Hoa hồng<strong>{vnd(current.commission)}</strong></div>
          <div>Chi phí chiến dịch<strong>{vnd(current.campaignCost)}</strong></div>
        </div>
      </>}
      <p>Chỉ hiển thị KOL có đơn dùng mã trong kỳ. ROI trừ giá vốn, hoa hồng và toàn bộ chi phí chiến dịch, sau đó chia cho chi phí chiến dịch.</p>
    </Chart>
  );
}

function Incidents({ query }) {
  const hours = query.data ?? [];
  const sum = (key) => hours.reduce((total, row) => total + row[key], 0);
  return (
    <Chart query={query} title="Sự cố theo giờ" empty={!sum('logins') && !sum('payments')} option={{
      legend: { top: 5, icon: 'circle', itemWidth: 12, itemGap: 9 }, tooltip: { trigger: 'axis' },
      grid: { top: 64, bottom: 30, left: 36, right: 16 },
      xAxis: { type: 'category', data: hours.map(({ hour }) => hour + 'h') }, yAxis: { ...axis, minInterval: 1 },
      series: [
        { type: 'line', name: 'Sai đăng nhập', data: hours.map((row) => row.logins) },
        { type: 'line', name: 'Lỗi thanh toán', data: hours.map((row) => row.payments) },
      ],
    }}>
      <div className="report-breakdown">
        <div>Đăng nhập thất bại<strong>{sum('logins')}</strong></div>
        <div>Thanh toán thất bại<strong>{sum('payments')}</strong></div>
      </div>
      <p>Sự cố cộng dồn theo giờ Việt Nam. Bộ lọc kênh chỉ áp dụng cho thanh toán vì nhật ký đăng nhập không lưu kênh.</p>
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
