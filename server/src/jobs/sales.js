// Allocate integer VND using cumulative rounding so the parts always sum to the total.
export function allocate(total, weights) {
  let sum = weights.reduce((a, b) => a + b, 0);
  if (!sum) {
    weights = weights.map(() => 1);
    sum = weights.length;
  }
  let cumulative = 0;
  let previous = 0;
  return weights.map((weight) => {
    cumulative += weight;
    const next = Math.round(total * (cumulative / sum));
    const amount = next - previous;
    previous = next;
    return amount;
  });
}

function add(group, key, metrics) {
  const id = JSON.stringify(key);
  const row = group.get(id);
  if (!row) group.set(id, { ...key, ...metrics });
  else for (const [field, value] of Object.entries(metrics)) row[field] += value;
}

// Orders must be sorted by creation time for first-order cohorts.
export function aggregateSales(orders) {
  const daily = new Map(), customers = new Map(), creators = new Map(), concerns = new Map();
  const firstDates = new Map();
  for (const order of orders) {
    const { userId, items, total } = order;
    const date = new Date(+order.createdAt + 7 * 3600000);
    date.setUTCHours(0, 0, 0, 0);
    if (!firstDates.has(userId)) firstDates.set(userId, date);
    const dimensions = {
      date, utmSource: order.utmSource?.trim().toLowerCase() || 'direct',
      skinType: order.user.skinType ?? 'UNKNOWN',
    };
    const kol = order.paidAt && order.voucher?.kol;
    const weights = items.map((i) => i.qty * i.unitPrice);
    const revenues = allocate(total, weights);
    const commissions = kol ? allocate(Math.round(total * kol.commissionRate), weights) : [];
    const categories = new Map();
    for (const [index, item] of items.entries()) {
      const { product, productId, qty, unitCost } = item;
      const tags = [...new Set(product.concerns ?? [])];
      if (!tags.length) tags.push('unknown');
      const shares = allocate(revenues[index], tags.map(() => 1));
      // Count an order once per category and once overall, even with several items.
      const levels = [0, product.categoryId];
      if (product.category?.parentId) levels.push(product.category.parentId);
      for (const categoryId of levels) {
        const amounts = categories.get(categoryId) ?? { revenue: 0, cost: 0, unitsSold: 0, commission: 0 };
        amounts.revenue += revenues[index];
        amounts.cost += qty * unitCost;
        amounts.unitsSold += qty;
        amounts.commission += commissions[index] ?? 0;
        categories.set(categoryId, amounts);
        tags.forEach((concern, i) => add(concerns, { ...dimensions, categoryId, concern, productId },
          { revenue: shares[i], unitsSold: qty }));
      }
    }
    for (const [categoryId, { revenue, cost, unitsSold, commission }] of categories) {
      const key = { ...dimensions, categoryId };
      add(daily, key, { orderCount: 1, revenue, cost, unitsSold });
      add(customers, { ...key, userId, firstOrderDate: firstDates.get(userId) }, { orderCount: 1, revenue });
      if (kol) add(creators, { ...key, kolId: kol.id }, { orderCount: 1, revenue, cost, commission });
    }
  }
  return {
    aggDailySales: [...daily.values()], aggCustomerOrders: [...customers.values()],
    aggKolPerformance: [...creators.values()], aggSalesBySkinConcern: [...concerns.values()],
  };
}

export async function loadSales(tx) {
  const orders = await tx.order.findMany({
    where: { status: { in: ['PAID', 'SHIPPING', 'COMPLETED'] } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      createdAt: true, paidAt: true, userId: true, utmSource: true, total: true,
      user: { select: { skinType: true } },
      voucher: { select: { kol: { select: { id: true, commissionRate: true } } } },
      items: {
        orderBy: { productId: 'asc' },
        select: { productId: true, qty: true, unitPrice: true, unitCost: true,
          product: { select: { categoryId: true, concerns: true, category: { select: { parentId: true } } } } },
      },
    },
  });
  const counts = {};
  for (const [model, rows] of Object.entries(aggregateSales(orders))) {
    for (let i = 0; i < rows.length; i += 1000) {
      await tx[model].createMany({ data: rows.slice(i, i + 1000) });
    }
    counts[model] = rows.length;
  }
  return counts;
}
