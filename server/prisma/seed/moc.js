import { pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { ean13 } from './ean13.js';

const products = [
  {
    sku: 'MOC-DEWDROP-30', slug: 'dewdrop-serum', name: 'Dewdrop Serum',
    categorySlug: 'serum', image: 'dew', pack: 'Chai Dewdrop Serum 30 ml',
    description: 'Tinh chất mỏng nhẹ cho bước cấp ẩm hằng ngày.',
    price: 329000, skinTypes: ['DRY', 'NORMAL', 'COMBINATION', 'OILY'], concerns: ['dehydration'],
  },
  {
    sku: 'MOC-CLOUD-100', slug: 'cloud-wash', name: 'Cloud Wash',
    categorySlug: 'sua-rua-mat', image: 'cloud', pack: 'Tuýp Cloud Wash 100 ml',
    description: 'Gel tạo bọt mềm cho bước làm sạch đầu tiên.',
    price: 249000, skinTypes: [], concerns: [],
  },
  {
    sku: 'MOC-SOFT-SEAL-50', slug: 'soft-seal-cream', name: 'Soft Seal Cream',
    categorySlug: 'kem-duong', image: 'soft', pack: 'Hũ Soft Seal Cream 50 g',
    description: 'Kem dưỡng mềm mịn để khép lại chu trình chăm sóc da.',
    price: 389000, skinTypes: [], concerns: [],
  },
];

export async function seedMocProducts(prisma) {
  return prisma.$transaction(async (db) => {
    const categories = await db.category.findMany({ where: { slug: { in: products.map(({ categorySlug }) => categorySlug) } } });
    const categoryIds = new Map(categories.map(({ slug, id }) => [slug, id]));
    if (categoryIds.size !== products.length) throw new Error('Danh mục GlowLab chưa đủ để thêm bộ mộc.');

    const { id: brandId } = await db.brand.upsert({
      where: { slug: 'moc' }, update: {}, create: { name: 'mộc.', slug: 'moc' },
    });

    const result = [];
    for (const [index, entry] of products.entries()) {
      const { categorySlug, image, pack, ...product } = entry;
      const record = await db.product.upsert({
        where: { sku: product.sku },
        // Preserve price changes, stock and photos on subsequent runs.
        update: {},
        create: {
          ...product,
          brandId,
          categoryId: categoryIds.get(categorySlug),
          barcode: ean13(960001 + index, '200'),
          costPrice: Math.round(product.price * 0.55),
          stock: 12,
          images: { create: [
            { url: `/storefront/hero/${image}_cut.webp`, alt: pack, sortOrder: 0 },
            { url: `/storefront/hero/${image}_fx.webp`, alt: `Minh họa kết cấu ${product.name}`, sortOrder: 1 },
          ] },
        },
        select: { sku: true, slug: true, stock: true },
      });
      if (record.slug !== product.slug) throw new Error(`Mã hàng ${product.sku} đang thuộc sản phẩm khác.`);
      result.push(record);
    }
    return result;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const prisma = new PrismaClient();
  try {
    console.table(await seedMocProducts(prisma));
  } catch (error) {
    console.error('Không thể nạp bộ mộc.', error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
