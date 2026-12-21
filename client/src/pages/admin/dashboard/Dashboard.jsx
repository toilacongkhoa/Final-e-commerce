// Chủ sở hữu: SV3. Danh sách 8 biểu đồ: docs/final/THIET_KE_HE_THONG.md mục 8.
// Mọi biểu đồ đọc chung bộ lọc từ useFilters; click phần tử gọi setFilter để cross-filter.
import { useQuery } from '@tanstack/react-query';
import ReactECharts from 'echarts-for-react';
import { api } from '../../../lib/api';
import { vnd } from '../../../lib/format';
import { useFilters } from './filters';

const fetcher = (path, filters) => api.get(`/analytics/${path}`, { params: filters }).then((r) => r.data);

function Kpi({ label, value }) {
  return <div className="card p-4"><p className="text-xs text-gray-500">{label}</p><p className="mt-1 text-xl font-semibold">{value}</p></div>;
}

export default function Dashboard() {
  const { filters, setFilter } = useFilters();
  const kpi = useQuery({ queryKey: ['kpi', filters], queryFn: () => fetcher('kpi', filters) });

  // Biểu đồ mẫu: thay bằng dữ liệu /analytics/sunburst khi API xong
  const sunburstDemo = {
    tooltip: {},
    series: [{
      type: 'sunburst', radius: [0, '90%'],
      data: [
        { name: 'Da dầu', children: [{ name: 'Mụn', value: 40 }, { name: 'Lỗ chân lông', value: 20 }] },
        { name: 'Da khô', children: [{ name: 'Thiếu nước', value: 30 }, { name: 'Lão hóa', value: 15 }] },
      ],
    }],
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="mr-auto text-2xl font-semibold">Dashboard</h1>
        <label className="text-sm">Từ <input type="date" className="input w-auto" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} /></label>
        <label className="text-sm">Đến <input type="date" className="input w-auto" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} /></label>
        <select className="input w-auto" value={filters.channel ?? ''} onChange={(e) => setFilter('channel', e.target.value || undefined)} aria-label="Kênh">
          <option value="">Mọi kênh</option>
          {['google', 'facebook', 'tiktok', 'email', 'direct'].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Kpi label="Doanh thu" value={kpi.data ? vnd(kpi.data.revenue) : '...'} />
        <Kpi label="Số đơn" value={kpi.data?.orders ?? '...'} />
        <Kpi label="AOV" value={kpi.data ? vnd(kpi.data.aov) : '...'} />
        <Kpi label="Tỷ lệ chuyển đổi" value={kpi.data ? `${(kpi.data.conversionRate * 100).toFixed(2)}%` : '...'} />
        <Kpi label="Khách hàng" value={kpi.data?.customers ?? '...'} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-4">
          <h2 className="mb-2 font-medium">Doanh thu theo loại da → vấn đề da (mẫu)</h2>
          <ReactECharts option={sunburstDemo} style={{ height: 320 }}
            onEvents={{ click: (e) => setFilter('skinLabel', e.name) }} />
        </div>
        <div className="card flex items-center justify-center p-4 text-sm text-gray-500">
          TODO(SV3): xu hướng doanh thu, phễu, ROI KOL, cohort, traffic, giám sát an toàn
        </div>
      </div>
    </div>
  );
}
