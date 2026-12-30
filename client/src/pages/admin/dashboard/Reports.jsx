import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { reportParams } from './filters';
import Sales from './Sales';
import Customers from './Customers';
import Operations from './Operations';

const groups = {
  'Bán hàng': { View: Sales, paths: ['sales-trend', 'traffic'] },
  'Khách hàng': { View: Customers, paths: ['sunburst', 'funnel', 'repeat-cohort'] },
  'Vận hành': { View: Operations, paths: ['kol-roi', 'security'] },
};

export default function Reports({ filters }) {
  const [group, setGroup] = useState('Bán hàng');
  const { View, paths } = groups[group];
  const queries = useQueries({
    queries: paths.map((path) => ({
      queryKey: ['dashboard', filters, path],
      queryFn: ({ signal }) => api.get('/analytics/' + path, { params: reportParams(filters), signal }).then((r) => r.data),
    })),
  });
  const reports = Object.fromEntries(paths.map((path, index) => [path, queries[index]]));
  return (
    <section className="report-preview">
      <h2>Báo cáo chi tiết</h2>
      <p>Chọn kỳ mẫu để xem từ 21/06 đến 20/12/2026.</p>
      <div className="report-tabs">
        {Object.keys(groups).map((name) => <button key={name} aria-pressed={group === name}
          onClick={() => setGroup(name)}>{name}</button>)}
      </div>
      <div className="report-grid"><View reports={reports} /></div>
    </section>
  );
}
