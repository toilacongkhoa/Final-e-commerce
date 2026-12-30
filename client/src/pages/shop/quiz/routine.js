import { getProducts, getProduct } from '../../../services/product.service';
import { CONCERN_LABEL, SKIN_LABEL } from '../../../lib/format';

const steps = [
  { slug: 'sua-rua-mat', name: 'Làm sạch' },
  { slug: 'toner', name: 'Toner', optional: true },
  { slug: 'serum', name: 'Serum', optional: true },
  { slug: 'kem-duong', name: 'Dưỡng ẩm' },
  { slug: 'chong-nang', name: 'Chống nắng', dayOnly: true },
];

export const priceOf = (item) => Number(item.salePrice ?? item.price);

function matches(item, result) {
  return item.concerns.filter((value) => result.concerns.includes(value));
}

export function reasonFor(item, result) {
  return [SKIN_LABEL[result.skinType], ...matches(item, result).map((key) => CONCERN_LABEL[key])].join(' · ');
}

async function matchStep(step, result) {
  const { items } = await getProducts({ category: step.slug, skin: result.skinType, sort: 'rating', limit: 24 });
  const ranked = items.filter((item) => item.stock > 0)
    .sort((a, b) => matches(b, result).length - matches(a, result).length);
  if (!result.sensitive && result.skinType !== 'SENSITIVE') return { ...step, items: ranked };

  // Screen alternatives too, not just the first recommendation. Limit concurrent detail lookups.
  const screened = [];
  for (const item of ranked) {
    const details = await getProduct(item.slug);
    if (details.stock > 0 && !details.ingredients.some(({ ingredient }) => ingredient.irritant)) {
      screened.push(item);
    }
  }
  return { ...step, items: screened };
}

export function getRoutine(result) {
  return Promise.all(steps.map((step) => matchStep(step, result)));
}

export function visibleSteps(data, { day = true, simple, selected = {}, excluded = [] }) {
  return data.filter((step) => (day || !step.dayOnly) && (!simple || !step.optional))
    .map((step) => ({
      ...step,
      product: step.items.find((item) => item.id === selected[step.slug]) ?? step.items[0],
      included: !excluded.includes(step.slug),
    }));
}
