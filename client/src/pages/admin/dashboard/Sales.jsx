import { useState } from 'react';
import { vnd } from '../../../lib/format';
import Chart, { axis } from './Chart';
import { channels, useFilters } from './filters';

const shortDate = (date) => date.slice(5).split('-').reverse().join('/');
const fullDate = (date) => date.split('-').reverse().join('/');

function range({ first, last }) {
  return first === last ? fullDate(first) : fullDate(first) + ' – ' + fullDate(last);
}

export default function Sales({ reports }) {
  const [metric, setMetric] = useState('orders');
  const update = useFilters((state) => state.update);
  const sales = reports['sales-trend'];
  const { points = [], interval } = sales.data ?? {};
  const traffic = reports.traffic.data ?? [];
  const periodName = { day: 'ngày', week: 'tuần', month: 'tháng' }[interval];
  return <>
    <Chart query={sales} title="Doanh thu và số đơn" empty={!points.length}
      events={{ datazoom: (event) => {
        const { start, end } = event.batch?.[0] ?? event;
        const at = (v) => points[Math.round(v * (points.length - 1) / 100)];
        if (at(start) && at(end)) update({ from: at(start).first, to: at(end).last });
      } }} option={{
      tooltip: { trigger: 'axis', formatter: ([item]) => {
        const point = points[item.dataIndex];
        return [range(point), 'Doanh thu  ' + vnd(point.revenue), 'Đơn hàng  ' + point.orders].join('\n');
      } },
      legend: { top: 5, left: 0, icon: 'circle', itemWidth: 12, itemGap: 9 },
      xAxis: { type: 'category', data: points.map(({ first }) => interval === 'month' ? first.slice(0, 7) : shortDate(first)),
        axisLabel: { hideOverlap: true } },
      yAxis: [axis, { ...axis, minInterval: 1, splitLine: { show: false } }],
      grid: { top: 56, left: 6, right: 6, bottom: 44, containLabel: true },
      dataZoom: [{ type: 'slider', realtime: false, bottom: 4, height: 16, borderColor: 'transparent', fillerColor: '#80957033' }],
      series: [
        { name: 'Doanh thu (triệu ₫)', type: 'line', data: points.map((p) => p.revenue / 1e6),
          smooth: .2, lineStyle: { width: 3 }, symbolSize: 6 },
        { name: 'Đơn hàng', type: 'bar', yAxisIndex: 1, data: points.map((p) => p.orders),
          barMaxWidth: 25, itemStyle: { color: '#d6dfcb', borderRadius: [5, 5, 0, 0] } },
      ],
    }}>
      {points.length > 0 && <p>Tổng hợp theo {periodName}. Kéo hai đầu thanh thời gian để lọc toàn bộ Dashboard.</p>}
    </Chart>
    <Chart query={reports.traffic} title="Nguồn đơn hàng" empty={!traffic.length}
      events={{ click: ({ data }) => { if (data?.channel) update({ channel: data.channel }); } }}
      option={{
        legend: { type: 'scroll', bottom: 0, icon: 'circle', itemWidth: 10 },
        grid: { top: 18, bottom: 46, left: 6, right: 8, containLabel: true },
        xAxis: { type: 'category', data: traffic[0]?.points.map((p) => shortDate(p.first)) ?? [] },
        yAxis: { ...axis, minInterval: metric === 'orders' ? 1 : 0,
          axisLabel: { formatter: (n) => metric === 'orders' ? n : (n / 1e6) + ' tr' } },
        tooltip: { trigger: 'axis', formatter: (rows) => [
          range(rows[0].data), ...rows.map((r) => r.seriesName + '  ' + (metric === 'orders' ? r.value + ' đơn' : vnd(r.value))),
        ].join('\n') },
        series: traffic.map((row) => ({
          type: 'bar', stack: 'channel', name: channels[row.channel] ?? row.channel, barMaxWidth: 32,
          emphasis: { focus: 'series' },
          data: row.points.map((p) => ({ ...p, channel: row.channel, value: p[metric] })),
        })),
      }}>
      <select aria-label="Chỉ số theo kênh" value={metric} onChange={(e) => setMetric(e.target.value)}>
        <option value="orders">Số đơn</option><option value="revenue">Doanh thu</option>
      </select>
      <p>Chọn một phần của cột để lọc theo kênh bán.</p>
      {traffic.length > 0 && <details><summary>Chi tiết theo kênh</summary><dl>
        {traffic.map((row) => <div className="contents" key={row.channel}>
          <dt>{channels[row.channel] ?? row.channel}</dt>
          <dd>{metric === 'orders' ? row.orders + ' đơn' : vnd(row.revenue)}</dd>
        </div>)}
      </dl></details>}
    </Chart>
  </>;
}
