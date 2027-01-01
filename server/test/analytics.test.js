import { describe, expect, it } from 'vitest';
import { cohorts, funnel, partnerStats, skinTree, trend, summarizeKpi } from '../src/modules/analytics/reports.js';

describe('Analytics', () => {
  it('so sánh hai kỳ cùng độ dài và tính mua lại trên toàn kỳ', () => {
    const from = new Date('2026-07-01T00:00:00+07:00');
    const to = new Date('2026-07-02T23:59:59.999+07:00');
    const orders = [new Date(+from - 1), from, to].map((atTime) => ({ userId: 1, total: 100, atTime }));
    const report = summarizeKpi(orders, orders, { from, to });
    expect(report).toMatchObject({ orders: 2, sessions: 2, revenue: 200, repeatRate: 1,
      previous: { orders: 1, revenue: 100, repeatRate: 0 } });
    expect(report.series.map((point) => point.orders)).toEqual([1, 1]);
    expect(summarizeKpi([], [], { from, to }).conversionRate).toBe(0);
  });

  it('giữ đúng sản phẩm và chia hết tiền khi xem chi tiết từng vấn đề da', () => {
    const product = { slug: 'glow', name: 'Glow', skinTypes: ['DRY'], concerns: ['aging', 'pores'],
      category: { slug: 'serum', name: 'Serum' } };
    const [skin] = skinTree([{ total: 101, items: [{ product, qty: 1, unitPrice: 120 }] }]);
    const products = skin.children.map((tag) => tag.children[0].children[0]);
    expect(products.map((p) => p.value)).toEqual([51, 50]);
    expect(products[0]).toMatchObject({ name: 'Glow', key: 'glow' });
  });
  it('giữ tổng doanh thu sau giảm giá với sản phẩm có nhiều nhãn', () => {
    const product = { skinTypes: ['DRY', 'NORMAL'], concerns: ['acne', 'pores'], category: { name: 'Serum' } };
    const tree = skinTree([{ total: 101, items: [
      { qty: 2, unitPrice: 40, product },
      { qty: 1, unitPrice: 80, product: { ...product, skinTypes: ['OILY'], concerns: [] } },
    ] }]);
    const sum = (nodes) => nodes.reduce((n, row) => n + row.value, 0);
    expect(sum(tree)).toBe(101);
    expect(tree.find((row) => row.key === 'OILY').value).toBe(50);
    for (const row of [...tree, ...tree.flatMap((row) => row.children)]) {
      expect(sum(row.children)).toBe(row.value);
    }
  });

  it('đếm phiên theo đúng thứ tự và không đếm trùng lượt xem', () => {
    const session = (sessionId, names) => names.map((eventName) => ({ sessionId, eventName }));
    const data = funnel([
      ...session('a', ['page_view', 'page_view', 'quiz_complete', 'product_view', 'add_to_cart', 'begin_checkout', 'purchase']),
      ...session('b', ['page_view', 'add_to_cart', 'product_view', 'purchase']),
      ...session('c', ['page_view', 'quiz_start', 'product_view', 'add_to_cart']),
    ]);
    expect(data.withQuiz).toEqual([1, 1, 1, 1, 1]);
    expect(data.withoutQuiz).toEqual([2, 2, 1, 0, 0]);
  });

  it('tính ngày Việt Nam, gồm ngày đầu, ngày trống và ngày cuối', () => {
    const { points } = trend([{ date: '2026-01-02', revenue: 100, orders: 1n }],
      { from: new Date('2025-12-30T17:00:00Z'), to: new Date('2026-01-02T16:59:59Z') });
    expect(points.map((row) => row.first)).toEqual(['2025-12-31', '2026-01-01', '2026-01-02']);
    expect(points.map((row) => row.orders)).toEqual([0, 0, 1]);
  });

  it('phân biệt tháng không mua lại và tháng ngoài kỳ', () => {
    expect(cohorts([
      { firstMonth: '2025-12', activeMonth: '2025-12', customers: 20n },
      { firstMonth: '2025-12', activeMonth: '2026-02', customers: 5n },
      { firstMonth: '2026-02', activeMonth: '2026-02', customers: 2n },
    ], new Date('2026-02-01T00:00:00+07:00'))).toEqual([
      { month: '2025-12', counts: [20, 0, 5] }, { month: '2026-02', counts: [2] },
    ]);
  });

  it('tính ROI từ giá vốn lịch sử, hoa hồng và chi phí chiến dịch', () => {
    const row = { revenue: 1000, orders: 4n, cost: 500, commissionRate: .1, campaignCost: 250 };
    const [paid, free] = partnerStats([row, { ...row, campaignCost: 0 }]);
    expect(paid).toMatchObject({ orders: 4, commission: 100, roi: .6 });
    expect(free.roi).toBeNull();
  });
});
