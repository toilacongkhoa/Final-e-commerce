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
    <Chart query={sales} title="Doanh thu và số đơn" empty={!points.length} option={{
      tooltip: { trigger: 'axis', formatter: ([item]) => {
        const point = points[item.dataIndex];
        return [range(point), 'Doanh thu  ' + vnd(point.revenue), 'Đơn hàng  ' + point.orders].join('\n');
      } },
      legend: { top: 5, left: 0, icon: 'circle', itemWidth: 12, itemGap: 9 },
      xAxis: { type: 'category', data: points.map(({ first }) => interval === 'month' ? first.slice(0, 7) : shortDate(first)),
        axisLabel: { hideOverlap: true } },
      yAxis: [axis, { ...axis, minInterval: 1, splitLine: { show: false } }],
      grid: { top: 56, left: 6, right: 6, bottom: 44, containLabel: true },
      dataZoom: [{ type: 'slider', bottom: 4, height: 16, borderColor: 'transparent', fillerColor: '#80957033' }],
      series: [
        { name: 'Doanh thu (triệu ₫)', type: 'line', data: points.map((p) => p.revenue / 1e6),
          smooth: .2, lineStyle: { width: 3 }, symbolSize: 6 },
        { name: 'Đơn hàng', type: 'bar', yAxisIndex: 1, data: points.map((p) => p.orders),
          barMaxWidth: 25, itemStyle: { color: '#d6dfcb', borderRadius: [5, 5, 0, 0] } },
      ],
    }}>
      {points.length > 0 && <p>Tổng hợp theo {periodName}. Kéo thanh bên dưới biểu đồ để phóng to một khoảng thời gian.</p>}
    </Chart>
    <Chart query={reports.traffic} title="Nguồn đơn hàng" empty={!traffic.length}
      events={{ click: ({ data }) => { if (data?.channel) update({ channel: data.channel }); } }}
      option={{
        legend: { bottom: 0, icon: 'circle', itemWidth: 12, itemGap: 10 },
        tooltip: { formatter: ({ data, percent }) => [data.name + ' · ' + percent + '%',
          data.orders + ' đơn', vnd(data.revenue)].join('\n') },
        series: [{ type: 'pie', center: ['50%', '39%'], radius: ['40%', '66%'], label: { show: false },
          itemStyle: { borderWidth: 3, borderColor: '#fff', borderRadius: 5 },
          data: traffic.map((row) => ({ ...row, name: channels[row.channel] ?? row.channel, value: row[metric] })) }],
      }}>
      <select aria-label="Chỉ số theo kênh" value={metric} onChange={(e) => setMetric(e.target.value)}>
        <option value="orders">Số đơn</option><option value="revenue">Doanh thu</option>
      </select>
      {traffic.length > 0 && <details><summary>Chi tiết theo kênh</summary><dl>
        {traffic.map((row) => <div className="contents" key={row.channel}>
          <dt>{channels[row.channel] ?? row.channel}</dt>
          <dd>{metric === 'orders' ? row.orders + ' đơn' : vnd(row.revenue)}</dd>
        </div>)}
      </dl></details>}
    </Chart>
  </>;
}
