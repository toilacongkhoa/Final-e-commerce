import { prisma } from '../../lib/prisma.js';

export function categoryFilter(slug) {
  return slug ? { category: { OR: [{ slug }, { parent: { slug } }] } } : {};
}

export function findCategory(slug) {
  return prisma.category.findUnique({ where: { slug }, select: { name: true, slug: true } });
}
