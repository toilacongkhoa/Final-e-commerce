// Seed nền: danh mục, sản phẩm mẫu, tài khoản thử, 1 KOL + voucher.
// SV3: viết thêm generate.js để sinh 80 sản phẩm, 400 khách, ~800 đơn, ~60.000 events trong 6 tháng
// (docs/THIET_KE_HE_THONG.md mục 9), gọi từ cuối file này.
//
// Tài khoản thử (chỉ dùng trên máy local):
//   admin@glowlab.local    / Admin@123456   (ADMIN)
//   staff@glowlab.local    / Staff@123456   (STAFF)
//   khach@glowlab.local    / Khach@123456   (CUSTOMER)
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { BRANDS, CATEGORIES, INGREDIENTS, PRODUCTS } from './catalog.js';
import { ean13 } from './ean13.js';

const prisma = new PrismaClient();

export const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  console.log('Xóa dữ liệu cũ...');
  // Thứ tự xóa theo khóa ngoại
  for (const model of ['event', 'auditLog', 'loginAttempt', 'pointLedger', 'review', 'payment', 'orderItem',
    'order', 'voucher', 'kol', 'cartItem', 'cart', 'quizResult', 'productIngredient', 'productImage', 'product',
    'ingredient', 'category', 'brand', 'address', 'refreshToken', 'user']) {
    await prisma[model].deleteMany();
  }

  const brands = [];
  for (const [name, origin] of BRANDS) brands.push(await prisma.brand.create({ data: { name, origin, slug: slugify(name) } }));

  const cats = {};
  for (const [name, slug, parent] of CATEGORIES) {
    cats[slug] = await prisma.category.create({ data: { name, slug, parentId: parent ? cats[parent].id : null } });
  }

  const ings = [];
  for (const [name, fn, irritant, description] of INGREDIENTS) {
    ings.push(await prisma.ingredient.create({ data: { name, slug: slugify(name), function: fn, irritant, description } }));
  }

  let i = 0;
  for (const [name, bi, cat, price, skinTypes, concerns, usageDays, ingIdx, description] of PRODUCTS) {
    i += 1;
    const slug = slugify(`${name} ${brands[bi].name}`);
    await prisma.product.create({
      data: {
        sku: `GL-${String(i).padStart(4, '0')}`,
        barcode: ean13(i),
        name, slug, description, price,
        salePrice: i % 3 === 0 ? Math.round((price * 0.85) / 1000) * 1000 : null,
        costPrice: Math.round(price * 0.55),
        stock: 20 + ((i * 37) % 180),
        usageDays, skinTypes, concerns,
        brandId: brands[bi].id,
        categoryId: cats[cat].id,
        images: { create: [{ url: `https://picsum.photos/seed/${slug}/600/600`, alt: name }] },
        ingredients: { create: ingIdx.map((k) => ({ ingredientId: ings[k].id })) },
      },
    });
  }

  const users = [
    ['admin@glowlab.local', 'Admin@123456', 'Quản trị viên', 'ADMIN'],
    ['staff@glowlab.local', 'Staff@123456', 'Nhân viên kho', 'STAFF'],
    ['khach@glowlab.local', 'Khach@123456', 'Nguyễn Thị Khách', 'CUSTOMER'],
  ];
  for (const [email, pw, fullName, role] of users) {
    await prisma.user.create({ data: { email, fullName, role, passwordHash: await bcrypt.hash(pw, 12) } });
  }

  const kol = await prisma.kol.create({
    data: { code: 'linh_beauty', name: 'Linh Beauty', platform: 'tiktok', followers: 350000, campaignCost: 15000000, commissionRate: 0.08 },
  });
  await prisma.voucher.create({
    data: { code: 'LINH10', type: 'PERCENT', value: 10, maxDiscount: 100000, minOrder: 300000, maxUses: 500,
      startsAt: new Date('2026-06-01'), endsAt: new Date('2027-03-31'), kolId: kol.id },
  });

  console.log(`Seed xong: ${brands.length} thương hiệu, ${CATEGORIES.length} danh mục, ${PRODUCTS.length} sản phẩm, ${users.length} tài khoản.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
