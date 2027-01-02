import { randomBytes } from 'node:crypto';
import { Faker, vi } from '@faker-js/faker';
import bcrypt from 'bcrypt';

// Dùng bộ 63 tỉnh/thành theo thiết kế đồ án. Faker còn liệt kê cả Hà Tây.
const otherProvinces = vi.location.state.filter((name) => !['Hà Tây', 'Hồ Chí Minh', 'Hà Nội'].includes(name));
const surnames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Phan', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Võ'];
const names = [
  'Minh Anh', 'Ngọc Hân', 'Thanh Trúc', 'Thu Hà', 'Khánh Linh', 'Thảo Vy', 'Bảo Ngọc',
  'Quỳnh Chi', 'Phương Thảo', 'Hải Yến', 'Mai Anh', 'Kim Ngân', 'Hà My', 'Tú Uyên',
  'Quốc Huy', 'Minh Quân', 'Gia Bảo', 'Hoàng Nam', 'Tuấn Kiệt', 'Đức Anh', 'Nhật Minh',
];
const streets = ['Lê Lợi', 'Nguyễn Du', 'Trần Phú', 'Lý Thường Kiệt', 'Nguyễn Trãi', 'Quang Trung'];
const skinTypes = ['DRY', 'OILY', 'COMBINATION', 'SENSITIVE', 'NORMAL'];

export function generateCustomers() {
  const faker = new Faker({ locale: vi });
  faker.seed(20260621);
  const pick = (items) => faker.helpers.arrayElement(items);

  // Phủ đủ các tỉnh, sau đó ưu tiên hai thành phố lớn.
  const locations = faker.helpers.shuffle([
    ...Array(120).fill('Hồ Chí Minh'),
    ...Array(80).fill('Hà Nội'),
    ...otherProvinces,
    ...Array.from({ length: 200 - otherProvinces.length }, () => pick(otherProvinces)),
  ]);

  return locations.map((province, i) => ({
    email: i === 0 ? 'khach@glowlab.local' : `khach${String(i).padStart(3, '0')}@glowlab.local`,
    fullName: i === 0 ? 'Nguyễn Thị Khách' : `${pick(surnames)} ${pick(names)}`,
    phone: `090000${String(i + 1).padStart(4, '0')}`,
    role: 'CUSTOMER',
    skinType: pick(skinTypes),
    createdAt: faker.date.between({
      from: '2026-06-01T00:00:00+07:00',
      to: i === 0 ? '2026-06-20T23:59:59+07:00' : '2026-12-20T23:59:59+07:00',
    }),
    addresses: {
      create: {
        province,
        district: `Huyện mô phỏng ${faker.number.int({ min: 1, max: 10 })}`,
        ward: `Xã mô phỏng ${faker.number.int({ min: 1, max: 12 })}`,
        line: `${faker.number.int({ min: 1, max: 250 })} ${pick(streets)}`,
        isDefault: true,
      },
    },
  }));
}

export async function seedCustomers(prisma) {
  const customers = generateCustomers();
  // Chỉ tài khoản demo cần mật khẩu đăng nhập đã biết.
  const demoHash = await bcrypt.hash(process.env.NODE_ENV === 'production' ? process.env.SEED_CUSTOMER : 'Khach@123456', 12);
  const mockHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
  for (const [i, customer] of customers.entries()) {
    await prisma.user.create({ data: { ...customer, passwordHash: i === 0 ? demoHash : mockHash } });
  }
  return customers.length;
}
