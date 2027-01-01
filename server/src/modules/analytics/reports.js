const DAY = 86400000;
const localTime = (date) => new Date(+date + 7 * 3600000);
const dayKey = (date) => date.toISOString().slice(0, 10);

export function summarizeKpi(orders, visits, { from, to }) {
  const duration = to - from + 1;
  const count = Math.min(14, Math.ceil(duration / DAY));
  const bucket = () => ({ orders: 0, revenue: 0, sessions: 0, buyers: new Map() });
  const current = bucket(), previous = bucket();
  const series = Array.from({ length: count }, bucket);
  function targets(time) {
    if (time < from) return [previous];
    return [current, series[Math.floor((time - from) / duration * count)]];
  }
  for (const { atTime, userId, total } of orders) {
    for (const row of targets(atTime)) {
      row.revenue += Number(total);
      row.orders++;
      row.buyers.set(userId, (row.buyers.get(userId) ?? 0) + 1);
    }
  }
  for (const { atTime } of visits) for (const row of targets(atTime)) row.sessions++;
  function metrics({ revenue, orders, sessions, buyers }) {
    const customers = buyers.size;
    return { revenue, orders, sessions, customers,
      aov: orders ? Math.round(revenue / orders) : 0,
      conversionRate: sessions ? orders / sessions : 0,
      repeatRate: customers ? [...buyers.values()].filter((n) => n > 1).length / customers : 0 };
  }
  return { ...metrics(current), previous: metrics(previous), series: series.map(metrics) };
}
const monthIndex = (month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

// Input rows are grouped by Vietnam calendar day. Preserve zero-sales intervals.
export function trend(rows, { from, to }) {
  if (!rows.length) return { interval: 'day', points: [] };
  const start = Date.parse(dayKey(localTime(from)));
  const end = Date.parse(dayKey(localTime(to)));
  const days = (end - start) / DAY + 1;
  const interval = days <= 93 ? 'day' : days <= 366 ? 'week' : 'month';
  const points = [];
  let i = 0;
  for (let date = new Date(start); +date <= end;) {
    const first = dayKey(date);
    if (interval === 'month') date.setUTCMonth(date.getUTCMonth() + 1, 1);
    else date.setUTCDate(date.getUTCDate() + (interval === 'week' ? 7 : 1));
    const last = dayKey(new Date(Math.min(end, +date - DAY)));
    const point = { first, last, orders: 0, revenue: 0 };
    while (i < rows.length && rows[i].date <= last) {
      point.orders += Number(rows[i].orders);
      point.revenue += Number(rows[i].revenue);
      i++;
    }
    points.push(point);
  }
  return { interval, points };
}

// Allocate each order total exactly once, including discounts. Share line revenue
// equally between the product's tags and keep rounding differences within the line.
export function skinTree(orders) {
  const roots = new Map();
  function add(map, key, amount) {
    if (!map.has(key)) map.set(key, { key, value: 0, children: new Map() });
    const node = map.get(key);
    node.value += amount;
    return node.children;
  }
  for (const { total, items } of orders) {
    const subtotal = items.reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
    if (!subtotal) {
      add(add(add(roots, 'unknown', total), 'unknown', total), 'Chưa phân loại', total);
      continue;
    }
    let cumulative = 0;
    for (const { product, unitPrice, qty } of items) {
      const before = Math.round(total * cumulative / subtotal);
      cumulative += unitPrice * qty;
      const amount = Math.round(total * cumulative / subtotal) - before;
      const skins = product.skinTypes.length ? product.skinTypes : ['unknown'];
      const concerns = product.concerns.length ? product.concerns : ['unknown'];
      const size = skins.length * concerns.length;
      let index = 0;
      for (const skin of skins) {
        for (const concern of concerns) {
          const share = Math.floor(amount / size) + (index++ < amount % size ? 1 : 0);
          const categories = add(add(roots, skin, share), concern, share);
          const products = add(categories, product.category.name, share);
          const category = categories.get(product.category.name);
          category.slug = product.category.slug;
          if (product.slug) {
            add(products, product.slug, share);
            products.get(product.slug).name = product.name;
          }
        }
      }
    }
  }
  const list = (map) => [...map.values()].sort((a, b) => b.value - a.value)
    .map(({ children, ...node }) => children.size ? { ...node, children: list(children) } : node);
  return list(roots);
}

const stages = ['page_view', 'product_view', 'add_to_cart', 'begin_checkout', 'purchase'];

export function funnel(events) {
  const sessions = new Map();
  for (const { sessionId, eventName } of events) {
    if (!sessions.has(sessionId)) sessions.set(sessionId, { stage: 0, quiz: false });
    const state = sessions.get(sessionId);
    if (eventName === 'quiz_complete') state.quiz = true;
    if (eventName === stages[state.stage]) state.stage++;
  }
  const counts = { withQuiz: stages.map(() => 0), withoutQuiz: stages.map(() => 0) };
  for (const { stage, quiz } of sessions.values()) {
    const row = quiz ? counts.withQuiz : counts.withoutQuiz;
    for (let i = 0; i < stage; i++) row[i]++;
  }
  return counts;
}

// Only include first purchases in the selected period. Months with no return
// purchases are zero, while unobserved future months have no cell.
export function cohorts(rows, to) {
  const end = monthIndex(dayKey(localTime(to)));
  const groups = new Map();
  for (const { firstMonth, activeMonth, customers } of rows) {
    if (!groups.has(firstMonth)) groups.set(firstMonth, {
      month: firstMonth, counts: Array(end - monthIndex(firstMonth) + 1).fill(0),
    });
    groups.get(firstMonth).counts[monthIndex(activeMonth) - monthIndex(firstMonth)] = Number(customers);
  }
  return [...groups.values()];
}

export function partnerStats(rows) {
  return rows.map(({ id, name, code, platform, campaignCost, commissionRate, orders, revenue, cost }) => {
    const commission = Math.round(Number(revenue) * commissionRate);
    const profit = Number(revenue) - Number(cost) - campaignCost - commission;
    return {
      id, name, code, platform, campaignCost, commission, orders: Number(orders),
      revenue: Number(revenue), cost: Number(cost), roi: campaignCost ? profit / campaignCost : null,
    };
  });
}
