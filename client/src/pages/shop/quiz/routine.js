import { CONCERN_LABEL, SKIN_LABEL } from '../../../lib/format';

export const priceOf = (item) => Number(item.salePrice ?? item.price);

function matches(item, result) {
  return item.concerns.filter((value) => result.concerns.includes(value));
}

export function reasonFor(item, result) {
  return [SKIN_LABEL[result.skinType], ...matches(item, result).map((key) => CONCERN_LABEL[key])].join(' · ');
}

export function visibleSteps(data, { day = true, simple, selected = {}, excluded = [] }) {
  return data.filter((step) => (day || !step.dayOnly) && (!simple || !step.optional))
    .map((step) => ({
      ...step,
      product: step.items.find((item) => item.id === selected[step.slug]) ?? step.items[0],
      included: !excluded.includes(step.slug),
    }));
}

function cheapest(items) {
  return items.reduce((best, item) => priceOf(item) < priceOf(best) ? item : best, items[0]);
}

export function budgetPlan(steps, budget) {
  const withPrices = steps.map(step => ({ ...step, product: cheapest(step.items), included: false }));
  const core = withPrices.filter(step => !step.optional && step.product);
  const minimum = core.reduce((sum, step) => sum + priceOf(step.product), 0);
  const optional = withPrices.filter(step => step.optional && step.product);
  const order = budget < minimum ? core : [...core, ...optional];
  let remaining = budget;

  // Đặt trước món rẻ nhất cho mỗi bước cơ bản trước khi thêm bước phụ hoặc nâng cấp.
  for (const step of order) {
    const price = priceOf(step.product);
    if (price > remaining) continue;
    step.included = true;
    remaining -= price;
  }
  for (const step of order) {
    if (!step.included) continue;
    const allowance = priceOf(step.product) + remaining;
    const preferred = step.items.find(item => priceOf(item) <= allowance);
    remaining = allowance - priceOf(preferred);
    step.product = preferred;
  }
  return { steps: withPrices, minimum };
}
