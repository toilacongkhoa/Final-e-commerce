import { campaigns, coupons } from '../../lib/demoOrders';
import { getProducts } from '../../services/product.service';

async function productRows() {
  const page = await getProducts({ limit: 48 });
  const rest = await Promise.all(Array.from({ length: page.pages - 1 }, (_, i) => getProducts({ page: i + 2, limit: 48 })));
  return [page, ...rest].flatMap((data) => data.items.map((p) => ({
    id: p.id, name: p.name, brand: p.brand.name, price: p.price, stock: p.stock,
  })));
}

export const sections = {
  'san-pham': {
    title: 'Sản phẩm',
    fields: [
      ['name', 'Tên sản phẩm'], ['brand', 'Thương hiệu'], ['price', 'Giá bán', 'money'], ['stock', 'Tồn kho', 'number'],
    ],
    load: productRows,
  },
  'don-hang': {
    title: 'Đơn hàng',
    fields: [
      ['name', 'Mã đơn'], ['method', 'Thanh toán', ['COD', 'VNPay']], ['total', 'Tổng tiền', 'money'],
      ['status', 'Trạng thái', ['Chờ xử lý', 'Đã thanh toán', 'Đang giao', 'Hoàn thành', 'Đã hủy', 'Hoàn tiền']],
    ],
    rows: [
      { id: 1, name: 'GL-DEMO01', method: 'COD', total: 395000, status: 'Chờ xử lý' },
      { id: 2, name: 'GL-DEMO02', method: 'VNPay', total: 570000, status: 'Đã thanh toán' },
    ],
  },
  voucher: {
    title: 'Voucher',
    fields: [
      ['name', 'Mã ưu đãi'], ['value', 'Giảm (%)', 'percent'], ['min', 'Đơn tối thiểu', 'money'], ['max', 'Giảm tối đa', 'money'],
    ],
    rows: coupons.map((name, id) => ({ id, name, value: 10, min: 300000, max: 100000 })),
  },
  kol: {
    title: 'KOL',
    fields: [['name', 'Đối tác'], ['slug', 'Mã chiến dịch'], ['code', 'Voucher']],
    rows: campaigns.map(([slug, name, code], id) => ({ id, slug, name, code })),
  },
  'nguoi-dung': {
    title: 'Người dùng',
    fields: [['name', 'Họ tên'], ['email', 'Email', 'email'], ['role', 'Vai trò', ['Khách hàng', 'Nhân viên', 'Quản trị viên']]],
    rows: [{ id: 1, name: 'Khách mẫu', email: 'demo@example.com', role: 'Khách hàng' }],
  },
  'nhat-ky': {
    title: 'Nhật ký bảo mật', readOnly: true,
    fields: [['name', 'Hoạt động'], ['actor', 'Tài khoản'], ['time', 'Thời gian'], ['status', 'Kết quả']],
    rows: [{ id: 1, name: 'Đăng nhập', actor: 'demo@example.com', time: '09:30 · 30/12/2026', status: 'Thành công' }],
  },
};
