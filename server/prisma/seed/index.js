// Dữ liệu mô phỏng GlowLab trong sáu tháng.
//
// Tài khoản thử (chỉ dùng trên máy local):
//   admin@glowlab.local    / Admin@123456   (ADMIN)
//   staff@glowlab.local    / Staff@123456   (STAFF)
//   khach@glowlab.local    / Khach@123456   (CUSTOMER)
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { BRANDS, CATEGORIES, INGREDIENTS, PRODUCTS } from './catalog.js';
import { ean13 } from './ean13.js';
import { seedCustomers } from './generate.js';
import { seedActivity } from './activity.js';
import { seedMarketing } from './simulation.js';
import { seedMocProducts } from './moc.js';
import { refreshAnalytics } from '../../src/jobs/etl.js';

const prisma = new PrismaClient();

export const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  const sandbox = process.env.NODE_ENV === 'production';
  if (sandbox && (await prisma.user.count() || await prisma.product.count() ||
      !['ADMIN', 'STAFF', 'CUSTOMER'].every(role => process.env['SEED_' + role]?.length >= 20))) {
    throw new Error('Sandbox cần CSDL trống và ba mật khẩu SEED riêng.');
  }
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
        createdAt: new Date('2026-06-01T00:00:00+07:00'),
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
  ];
  for (const [email, pw, fullName, role] of users) {
    await prisma.user.create({ data: { email, fullName, role, passwordHash: await bcrypt.hash(sandbox ? process.env['SEED_' + role] : pw, 12) } });
  }

  const customerCount = await seedCustomers(prisma);

  const vouchers = await seedMarketing(prisma);
  const { orderCount, eventCount } = await seedActivity(prisma, vouchers);
  const mocProducts = await seedMocProducts(prisma);
  console.log('ETL Dashboard:', await refreshAnalytics(prisma));
  console.log('KOL, voucher, thanh toán, quiz, đăng nhập:', await Promise.all(
    [prisma.kol, prisma.voucher, prisma.payment, prisma.quizResult, prisma.loginAttempt].map((model) => model.count())
  ));
  console.log(`Seed xong: ${brands.length + 1} thương hiệu, ${CATEGORIES.length} danh mục, ${PRODUCTS.length + mocProducts.length} sản phẩm, ${customerCount} khách hàng, ${users.length} tài khoản nội bộ, ${orderCount} đơn hàng, ${eventCount} sự kiện.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
