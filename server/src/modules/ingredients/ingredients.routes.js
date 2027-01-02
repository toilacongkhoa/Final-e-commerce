import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { ah, HttpError } from '../../lib/httpError.js';

export const ingredientsRouter = Router();
const summary = { name: true, slug: true };

export function listIngredients() {
  return prisma.ingredient.findMany({ select: summary, orderBy: { name: 'asc' } });
}

export function findIngredient(slug, withProducts = false) {
  return prisma.ingredient.findUnique({
    where: { slug },
    select: {
      ...summary, function: true, description: true,
      ...(withProducts && {
        products: {
          where: { product: { status: 'ACTIVE' } },
          orderBy: { productId: 'asc' },
          select: { product: { select: {
            ...summary,
            category: { select: { slug: true } },
            images: { select: { url: true }, orderBy: { sortOrder: 'asc' }, take: 1 },
            ingredients: { select: { ingredient: { select: summary } } },
          } } },
        },
      }),
    },
  });
}

ingredientsRouter.get('/', ah(async (_req, res) => res.json(await listIngredients())));
ingredientsRouter.get('/:slug', ah(async (req, res) => {
  const info = await findIngredient(req.params.slug, true);
  if (!info) throw new HttpError(404, 'Không tìm thấy thành phần');
  res.json({ ...info, products: info.products.map(({ product }) => product) });
}));
