export const cardSelect = {
  id: true, name: true, slug: true, price: true, salePrice: true, ratingAvg: true, ratingCount: true,
  skinTypes: true, concerns: true, stock: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  images: { select: { url: true, alt: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 2 },
};
