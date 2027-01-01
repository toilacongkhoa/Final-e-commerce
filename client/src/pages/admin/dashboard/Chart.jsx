import ReactECharts from 'echarts-for-react';
import { useEffect, useState } from 'react';
import useReducedMotion from '../../../hooks/useReducedMotion';

export const palette = ['#506449', '#be9364', '#95ac93', '#aa7564', '#879aa8', '#9384a5', '#866a50'];
export const axis = { type: 'value', splitLine: { lineStyle: { color: '#ebede6' } } };
export const percent = (value) => value.toLocaleString('vi-VN', { style: 'percent', maximumFractionDigits: 2 });

export default function Chart({ query, title, children, events, option, empty, height = 288 }) {
  const reduced = useReducedMotion();
  const [instance, setInstance] = useState(null);
  useEffect(() => {
    if (!instance || instance.isDisposed() || query.isPending || query.isError || empty) return;
    const observer = new ResizeObserver(() => {
      if (!instance.isDisposed() && instance.getWidth() !== instance.getDom().clientWidth) {
        instance.resize({ width: 'auto', height: 'auto', animation: { duration: 0 } });
      }
    });
    observer.observe(instance.getDom());
    return () => observer.disconnect();
  }, [instance, query.isPending, query.isError, empty]);
  return (
    <article className="report-chart">
      <h3>{title}</h3>
      {query.isPending ? <p className="report-empty" role="status">Đang tải dữ liệu…</p> :
        query.isError ? <p className="report-empty" role="alert">Chưa tải được báo cáo. <button onClick={() => query.refetch()}>Thử lại</button></p> :
        <>
          {empty ? <p className="report-empty">Chưa có dữ liệu cho lựa chọn này.</p> :
            <ReactECharts autoResize={false} onChartReady={setInstance} style={{ height, width: '100%', overflow: 'hidden' }} notMerge onEvents={events} option={{
              animation: !reduced, animationDuration: 360, color: palette, textStyle: { color: '#4a5146', fontFamily: 'Arial' },
              aria: { enabled: true }, grid: { left: 36, top: 48, right: 24, bottom: 36 },
              ...option,
              tooltip: { confine: true, renderMode: 'richText', ...option.tooltip },
            }} />}
          {children}
        </>}
    </article>
  );
}
