import { cardSelect } from '../products/card.js';

const steps = [
  { slug: 'sua-rua-mat', name: 'Làm sạch' },
  { slug: 'toner', name: 'Toner', optional: true },
  { slug: 'serum', name: 'Serum', optional: true },
  { slug: 'kem-duong', name: 'Dưỡng ẩm' },
  { slug: 'chong-nang', name: 'Chống nắng', dayOnly: true },
];

export function eligible({ skinType, sensitive }) {
  return {
    status: 'ACTIVE', stock: { gt: 0 },
    ...(skinType && { skinTypes: { array_contains: [skinType] } }),
    ...((sensitive || skinType === 'SENSITIVE') && { ingredients: { none: { ingredient: { irritant: true } } } }),
  };
}

export function rank(products, concerns) {
  const score = product => product.concerns.filter(c => concerns.includes(c)).length;
  return [...products].sort((a, b) => score(b) - score(a) || b.ratingAvg - a.ratingAvg ||
    b.ratingCount - a.ratingCount || a.id - b.id);
}

export async function recommend(db, profile) {
  const products = await db.product.findMany({
    where: { ...eligible(profile), category: { slug: { in: steps.map(s => s.slug) } } }, select: cardSelect,
  });
  const ranked = rank(products, profile.concerns);
  return steps.map(step => ({ ...step, items: ranked.filter(p => p.category.slug === step.slug).slice(0, 24) }));
}
