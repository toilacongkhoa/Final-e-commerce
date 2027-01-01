import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/httpError.js';

const day = 86400000;
const ratio = (part, total) => total ? part / total : 0;

export async function reportFilter({ from, to, category, channel, skin }) {
  // ETL stores distinct rollups for the entire shop, parents and leaf categories.
  let categoryId = 0;
  if (category && category !== '0') {
    const where = /^\d+$/.test(category) ? { id: Number(category) } : { slug: category };
    const row = await prisma.category.findUnique({ where, select: { id: true } });
    if (!row) throw new HttpError(400, 'Danh mục không tồn tại');
    categoryId = row.id;
  }
  return { date: { gte: from, lte: to }, categoryId, utmSource: channel || undefined, skinType: skin };
}

async function metrics(tx, where) {
  const buyers = await tx.aggCustomerOrders.groupBy({
    by: ['userId'], where, _sum: { orderCount: true, revenue: true },
  });
  const traffic = await tx.aggFunnelDaily.aggregate({ where, _sum: { pageViews: true } });
  let revenue = 0, orders = 0, repeatCustomers = 0;
  for (const { _sum } of buyers) {
    revenue += Number(_sum.revenue);
    orders += _sum.orderCount;
    if (_sum.orderCount >= 2) repeatCustomers++;
  }
  const sessions = traffic._sum.pageViews ?? 0;
  return {
    revenue, orders, aov: Math.round(ratio(revenue, orders)), customers: buyers.length,
    sessions, conversionRate: ratio(orders, sessions), repeatCustomers,
    repeatPurchaseRate: ratio(repeatCustomers, buyers.length),
  };
}

export async function kpi(where) {
  const { gte, lte } = where.date;
  const previousDate = { gte: new Date(+gte - (lte - gte + day)), lte: new Date(+gte - day) };
  return prisma.$transaction(async (tx) => ({
    ...await metrics(tx, where),
    previous: await metrics(tx, { ...where, date: previousDate }),
  }));
}

export async function salesTrend(where, interval) {
  const rows = await prisma.aggDailySales.groupBy({
    by: ['date'], where, orderBy: { date: 'asc' }, _sum: { revenue: true, orderCount: true },
  });
  const points = new Map();
  for (const { date, _sum } of rows) {
    const offset = interval === 'week' ? (date.getUTCDay() + 6) % 7 : 0;
    const key = new Date(+date - offset * day).toISOString().slice(0, 10);
    const point = points.get(key) ?? { date: key, revenue: 0, orders: 0 };
    point.revenue += Number(_sum.revenue);
    point.orders += _sum.orderCount;
    points.set(key, point);
  }
  return [...points.values()];
}

export async function funnel(where) {
  const fields = ['pageViews', 'productViews', 'quizStarts', 'quizCompletions', 'addToCarts', 'checkouts', 'purchases'];
  const rows = await prisma.aggFunnelDaily.groupBy({
    by: ['tookQuiz'], where, _sum: Object.fromEntries(fields.map((field) => [field, true])),
  });
  function summarize(groups) {
    const counts = {};
    for (const field of fields) counts[field] = groups.reduce((sum, row) => sum + row._sum[field], 0);
    return { ...counts, purchaseRate: ratio(counts.purchases, counts.pageViews) };
  }
  return {
    total: summarize(rows),
    withQuiz: summarize(rows.filter((r) => r.tookQuiz)),
    withoutQuiz: summarize(rows.filter((r) => !r.tookQuiz)),
  };
}
