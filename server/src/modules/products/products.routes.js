// Chủ sở hữu: SV1. Tìm kiếm & lọc đa tiêu chí, chi tiết, tra cứu barcode.
import { cardSelect } from './card.js';
import { categoryFilter, findCategory } from './category.js';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { HttpError, ah } from '../../lib/httpError.js';
import { validate } from '../../middlewares/validate.js';

const router = Router();

const SORTS = {
  newest: { createdAt: 'desc' },
  price_asc: { price: 'asc' },
  price_desc: { price: 'desc' },
  rating: { ratingAvg: 'desc' },
};

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().optional(), // slug
  brand: z.string().optional(), // slug
  skin: z.enum(['DRY', 'OILY', 'COMBINATION', 'SENSITIVE', 'NORMAL']).optional(),
  concern: z.string().optional(),
  min: z.coerce.number().int().min(0).optional(),
  max: z.coerce.number().int().min(0).optional(),
  sort: z.enum(Object.keys(SORTS)).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

router.get('/', validate({ query: listQuery }), ah(async (req, res) => {
  const { q, category, brand, skin, concern, min, max, sort, page, limit } = req.valid.query;
  const where = {
    status: 'ACTIVE',
    ...(q && { OR: [{ name: { contains: q } }, { description: { contains: q } }] }),
    ...categoryFilter(category),
    ...(brand && { brand: { slug: brand } }),
    ...(skin && { skinTypes: { array_contains: [skin] } }),
    ...(concern && { concerns: { array_contains: [concern] } }),
    ...((min != null || max != null) && { price: { gte: min, lte: max } }),
  };
  const [items, total, categoryInfo] = await prisma.$transaction([
    prisma.product.findMany({ where, select: cardSelect, orderBy: SORTS[sort], skip: (page - 1) * limit, take: limit }),
    prisma.product.count({ where }),
    ...(category ? [findCategory(category)] : []),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit), category: categoryInfo });
}));

router.get('/barcode/:code', validate({ params: z.object({ code: z.string().regex(/^\d{8,14}$/) }) }), ah(async (req, res) => {
  const product = await prisma.product.findUnique({ where: { barcode: req.valid.params.code }, select: cardSelect });
  if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm với mã vạch này');
  res.json(product);
}));

router.get('/:slug', ah(async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, status: 'ACTIVE' },
    include: {
      brand: true,
      category: { include: { parent: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      ingredients: { include: { ingredient: true } },
      reviews: { take: 10, orderBy: { createdAt: 'desc' }, include: { user: { select: { fullName: true } } } },
    },
  });
  if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm');
  const { costPrice, ...publicProduct } = product; // không lộ giá vốn
  res.json(publicProduct);
}));

export default router;
