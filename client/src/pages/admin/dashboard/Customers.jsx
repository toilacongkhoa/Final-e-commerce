import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SKIN_LABEL, CONCERN_LABEL, vnd } from '../../../lib/format';
import Chart, { palette, percent } from './Chart';
import { useFilters } from './filters';

function Skin({ query }) {
  const [map, setMap] = useState(false);
  const { filters, update } = useFilters();
  const tree = (query.data ?? []).map((node, i) => {
    const skin = node.key;
    const itemStyle = { color: palette[i % palette.length] };
    return { name: SKIN_LABEL[skin] ?? 'Chưa phân loại', skin, value: node.value, itemStyle,
      children: node.children.map((tag) => ({
        name: CONCERN_LABEL[tag.key] ?? 'Chưa phân loại', skin, concern: tag.key, value: tag.value,
        children: tag.children.map((cat) => ({
          name: cat.key, skin, concern: tag.key, category: cat.slug, value: cat.value, products: cat.children,
        })),
      })),
    };
  });
  const selected = tree.find((node) => node.skin === filters.skin);
  const tag = selected?.children.find((node) => node.concern === filters.concern);
  const category = tag?.children.find((node) => node.category === filters.category);
  function select(data) {
    if (!data || !SKIN_LABEL[data.skin]) return;
    update({ skin: data.skin, concern: CONCERN_LABEL[data.concern] ? data.concern : '', category: data.category ?? '' });
  }
  return (
    <Chart query={query} title="Doanh thu theo loại da" empty={!tree.length}
      events={{ click: ({ data }) => select(data) }} option={{
        tooltip: { formatter: ({ treePathInfo, name, value }) => {
          const path = treePathInfo?.map((item) => item.name).filter(Boolean);
          return (path?.length ? path.join(' › ') : name) + '\n' + vnd(value);
        } },
        series: [{ type: map ? 'treemap' : 'sunburst', data: tree, radius: ['9%', '97%'], sort: null, nodeClick: false,
          roam: false, breadcrumb: { show: false }, width: '100%', height: '96%', visibleMin: 0,
          label: { fontSize: 11, overflow: 'truncate', minAngle: 14, width: map ? null : 42 },
          ...(map ? { upperLabel: { show: true, height: 21, color: '#273523', backgroundColor: '#f2f4ed' } }
            : { levels: [{}, { label: { show: false } }, { label: { show: false } }, { label: { show: false } }] }),
          itemStyle: { borderWidth: 1, borderColor: '#fff' } }],
      }}>
      {tree.length > 0 && <>
        <button aria-pressed={map} onClick={() => setMap(!map)}>{map ? 'Dạng tròn' : 'Dạng ô'}</button>
        {selected && <button onClick={() => update(category ? { category: '' } : tag ? { concern: '' } : { skin: '' })}>← Quay lại</button>}
        <p>{[selected?.name, tag?.name, category?.name].filter(Boolean).join(' › ') || 'Chọn một loại da để xem chi tiết'}</p>
        <div className="report-breakdown drill-list">
          {category ? category.products?.map((p) =>
            <Link key={p.key} to={'/san-pham/' + p.key}>{p.name}<strong>{vnd(p.value)} ↗</strong></Link>) :
            (tag?.children ?? selected?.children ?? tree).map((row) =>
              <button key={row.name} onClick={() => select(row)}>
                <span>{row.itemStyle && <i className="report-dot" style={{ background: row.itemStyle.color }} />}{row.name}</span>
                <strong>{vnd(row.value)} ›</strong>
              </button>)}
        </div>
        <p>Doanh thu phân bổ theo giá trị từng món, chia đều cho các loại da và vấn đề da ghi trên sản phẩm. {map ? 'Các ô nhỏ nhất là danh mục.' : 'Vòng ngoài cùng là danh mục.'}</p>
      </>}
    </Chart>
  );
}

const stages = ['Xem trang', 'Xem sản phẩm', 'Thêm giỏ', 'Thanh toán', 'Mua hàng'];
const colors = ['#e4e9dc', '#d2dfc6', '#bdcfaf', '#a9c199', '#95b584'];

function Funnel({ query }) {
  const [choice, setGroup] = useState('');
  const group = choice || (query.data?.withQuiz[0] ? 'withQuiz' : 'withoutQuiz');
  const counts = query.data?.[group] ?? [];
  return (
    <Chart query={query} title="Phễu chuyển đổi" empty={!counts[0]} option={{
      tooltip: { formatter: ({ name, dataIndex: i, value }) => name + ' · ' + value + ' phiên' +
        (i && counts[i - 1] ? '\nRời trước bước này  ' + percent(1 - value / counts[i - 1]) : '') },
      series: [{ type: 'funnel', sort: 'none', top: 10, bottom: 8, left: '3%', width: '94%', minSize: '48%', gap: 4,
        max: counts[0], label: { position: 'inside', color: '#192719', formatter: '{b} · {c}' },
        data: counts.map((value, i) => ({ name: stages[i], value, itemStyle: { color: colors[i] } })) }],
    }}>
      <select aria-label="Nhóm khách" value={group} onChange={(e) => setGroup(e.target.value)}>
        <option value="withQuiz">Có làm Skin Quiz</option><option value="withoutQuiz">Không làm Skin Quiz</option>
      </select>
      <div className="report-breakdown">
        {Object.entries(query.data ?? {}).map(([key, row]) => <div key={key}>
          <span>{key === 'withQuiz' ? 'Có làm quiz' : 'Không làm quiz'}</span>
          <strong>{row[0] ? percent(row.at(-1) / row[0]) : '—'}</strong>
        </div>)}
      </div>
      <p>Tỷ lệ phiên đi từ xem trang đến mua hàng theo thứ tự các bước. Mỗi phiên chỉ được tính một lần, dù xem nhiều sản phẩm.</p>
    </Chart>
  );
}

function Cohort({ query }) {
  const rows = query.data ?? [];
  const months = rows[0]?.counts.length ?? 0;
  return (
    <Chart query={query} title="Tỷ lệ mua lại theo tháng" empty={!rows.length}
      height={Math.max(278, Math.min(600, rows.length * 34 + 105))} option={{
        grid: { top: 12, bottom: months > 8 ? 98 : 68, left: 66, right: 12 },
        tooltip: { formatter: ({ value: [x, y, rate] }) => {
          const { month, counts } = rows[y];
          return 'Mua lần đầu ' + month + '\n' + (x ? 'Sau ' + x + ' tháng' : 'Tháng đầu') +
            ' · ' + counts[x] + '/' + counts[0] + ' khách (' + rate + '%)';
        } },
        dataZoom: months > 8 ? [{ type: 'slider', xAxisIndex: 0, bottom: 52, height: 15, endValue: 7 }] : [],
        visualMap: { min: 0, max: 100, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 12, itemHeight: 125,
          inRange: { color: ['#f0f3ec', '#b9d1ad', '#5e7753'] } },
        xAxis: { type: 'category', data: Array.from({ length: months }, (_, i) => i ? '+' + i : 'Gốc') },
        yAxis: { type: 'category', inverse: true, data: rows.map(({ month }) => month) },
        series: [{ type: 'heatmap', label: { show: true, fontSize: 10, formatter: (p) => Math.round(p.value[2]) + '%' },
          data: rows.flatMap(({ counts }, y) => counts.map((v, x) => [x, y, counts[0] ? Number((v * 100 / counts[0]).toFixed(2)) : 0])) }],
      }}>
      <p>Mỗi hàng gồm khách mua lần đầu trong tháng đó trên kênh đang xem. Cột +1 là tỷ lệ quay lại ngay tháng sau. Ô trống là tháng ngoài kỳ.</p>
    </Chart>
  );
}

export default function Customers({ reports }) {
  return <>
    <Skin query={reports.sunburst} />
    <Funnel query={reports.funnel} />
    <Cohort query={reports['repeat-cohort']} />
  </>;
}
