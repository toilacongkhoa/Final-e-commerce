import { prisma } from '../lib/prisma.js';
import { loadSales } from './sales.js';
import { loadFunnel, loadSecurity } from './activity.js';

let running;

export function refreshAnalytics(db = prisma) {
  // The scheduler and the refresh endpoint share a single in-flight job.
  if (running) return running;
  running = db.$transaction(async (tx) => {
    // DELETE participates in rollback, unlike MySQL TRUNCATE.
    await tx.aggDailySales.deleteMany();
    await tx.aggCustomerOrders.deleteMany();
    await tx.aggKolPerformance.deleteMany();
    await tx.aggSalesBySkinConcern.deleteMany();
    await tx.aggFunnelDaily.deleteMany();
    await tx.aggSecurityDaily.deleteMany();
    const counts = await loadSales(tx);
    counts.aggFunnelDaily = await loadFunnel(tx);
    counts.aggSecurityDaily = await loadSecurity(tx);
    return counts;
  }, { timeout: 120000 }).finally(() => { running = undefined; });
  return running;
}
