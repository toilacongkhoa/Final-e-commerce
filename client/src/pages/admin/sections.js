import { CONCERN_LABEL, SKIN_LABEL, vnd } from '../../lib/format';

const roles = { CUSTOMER: 'Khách hàng', STAFF: 'Nhân viên', ADMIN: 'Quản trị viên' };
const status = { ACTIVE: 'Đang bán', HIDDEN: 'Đã ẩn' };
const methods = { VNPAY: 'VNPay', COD: 'COD' };
const platforms = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', facebook: 'Facebook' };
const types = { PERCENT: 'Phần trăm', FIXED: 'Số tiền' };
const result = { SUCCESS: 'Thành công', FAILED: 'Thất bại' };
const actions = {
  LOGIN: 'Đăng nhập', PAYMENT: 'Thanh toán', CREATE_PRODUCT: 'Thêm sản phẩm', UPDATE_PRODUCT: 'Sửa sản phẩm',
  UPDATE_ORDER: 'Cập nhật đơn', CREATE_VOUCHER: 'Thêm voucher', UPDATE_VOUCHER: 'Sửa voucher',
  DELETE_VOUCHER: 'Xóa voucher', CREATE_KOL: 'Thêm KOL', UPDATE_KOL: 'Sửa KOL', DELETE_KOL: 'Xóa KOL',
  CREATE_USER: 'Thêm tài khoản', UPDATE_USER: 'Sửa tài khoản', DELETE_USER: 'Xóa tài khoản',
};
export const orderStatus = {
  PENDING: 'Chờ xử lý', PAID: 'Đã thanh toán', SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy', REFUNDED: 'Hoàn tiền',
};

export function transitions(row) {
  if (row.status === 'PENDING') {
    if (row.paidAt) return ['SHIPPING'];
    return row.paymentMethod === 'COD' ? ['SHIPPING', 'CANCELLED'] : ['CANCELLED'];
  }
  if (row.status === 'PAID') return ['SHIPPING'];
  if (row.status === 'SHIPPING' && (row.paidAt || row.paymentMethod === 'COD')) return ['COMPLETED'];
  return [];
}

const code = { pattern: '[a-zA-Z0-9_\\-]{2,60}', title: 'Từ 2 đến 60 chữ cái không dấu, số, dấu gạch nối hoặc gạch dưới' };
const stock = ['stock', 'Tồn kho', 'number'];
const price = ['price', 'Giá bán', 'money', { min: 1 }];
const campaignCost = ['campaignCost', 'Chi phí', 'money'];
const followers = ['followers', 'Người theo dõi', 'number'];
const commission = ['commissionRate', 'Hoa hồng (%)', 'percent'];
const minOrder = ['minOrder', 'Đơn tối thiểu', 'money'];
const role = ['role', 'Vai trò', roles];
const userName = ['fullName', 'Họ tên'];
const email = ['email', 'Email', 'email'];

export const sections = {
  'san-pham': {
    title: 'Sản phẩm', path: 'products', filter: ['Trạng thái', status],
    search: 'Tên, SKU, mã vạch, thương hiệu…',
    columns: [['name', 'Tên sản phẩm'], ['brand.name', 'Thương hiệu'], price, stock, ['status', 'Trạng thái', status]],
    editor: (row, staff) => staff ? [stock] : [
      ['name', 'Tên sản phẩm'], ...(!row.id ? [['sku', 'SKU', 'text', code],
        ['barcode', 'Mã vạch', 'text', { pattern: '[0-9]{8,14}', title: 'Từ 8 đến 14 chữ số' }]] : []),
      ['brandId', 'Thương hiệu', 'brands'], ['categoryId', 'Danh mục', 'categories'],
      price, ['salePrice', 'Giá ưu đãi', 'money', { optional: true, min: 1 }],
      ['costPrice', 'Giá vốn', 'money'], stock, ['status', 'Trạng thái', status],
      ['description', 'Mô tả', 'textarea', { optional: true }],
      ['skinTypes', 'Loại da', 'tags', { labels: SKIN_LABEL }], ['concerns', 'Vấn đề da', 'tags', { labels: CONCERN_LABEL }],
    ],
    create: true,
  },
  'don-hang': {
    title: 'Đơn hàng', path: 'orders', filter: ['Trạng thái', orderStatus],
    search: 'Mã đơn, người nhận, SĐT, tỉnh, voucher…',
    columns: [['code', 'Mã đơn'], ['createdAt', 'Ngày đặt', 'time'], ['receiverName', 'Người nhận'],
      ['paymentMethod', 'Thanh toán', methods], ['total', 'Tổng tiền', 'money'], ['status', 'Trạng thái', orderStatus]],
  },
  voucher: {
    title: 'Voucher', path: 'vouchers', filter: ['Hình thức', types], search: 'Mã ưu đãi, tên KOL…',
    columns: [['code', 'Mã ưu đãi'], ['value', 'Mức giảm', (row) => row.type === 'PERCENT' ? row.value + '%' : vnd(row.value)],
      minOrder, ['usedCount', 'Đã dùng', (row) => row.usedCount + ' / ' + (row.maxUses ?? '∞')],
      ['kol', 'Đối tác', (row) => row.kol?.name, { noSort: true }], ['endsAt', 'Hết hạn', 'time']],
    editor: () => [['code', 'Mã ưu đãi', 'text', code], ['type', 'Hình thức', types],
      ['value', 'Mức giảm (% hoặc ₫)', 'number', { min: 1 }], minOrder,
      ['maxDiscount', 'Giảm tối đa', 'money', { optional: true, min: 1 }],
      ['maxUses', 'Giới hạn lượt dùng', 'number', { optional: true, min: 1 }],
      ['startsAt', 'Bắt đầu (giờ Việt Nam)', 'datetime-local'], ['endsAt', 'Kết thúc (giờ Việt Nam)', 'datetime-local'],
      ['kolId', 'Đối tác KOL', 'kols', { optional: true }]],
    create: true, remove: true,
  },
  kol: {
    title: 'Đối tác KOL', path: 'kols', filter: ['Nền tảng', platforms], search: 'Tên, mã chiến dịch, nền tảng…',
    columns: [['name', 'Đối tác'], ['code', 'Chiến dịch'], ['platform', 'Nền tảng', platforms],
      ['vouchers', 'Voucher', (row) => row.vouchers.map((v) => v.code).join(', '), { noSort: true }], campaignCost, commission],
    editor: () => [['name', 'Tên đối tác'], ['code', 'Mã chiến dịch', 'text', code], ['platform', 'Nền tảng', platforms],
      followers, campaignCost, commission],
    create: true, remove: true,
  },
  'nguoi-dung': {
    title: 'Người dùng', path: 'users', filter: ['Vai trò', roles], search: 'Họ tên, email…',
    columns: [userName, email, role, ['skinType', 'Loại da', SKIN_LABEL, { noSort: true }], ['createdAt', 'Ngày tạo', 'time']],
    editor: (row) => [userName, email, role, ...(!row.id ? [['password', 'Mật khẩu', 'password',
      { minLength: 8, maxLength: 72, autoComplete: 'new-password' }]] : [])],
    create: true, remove: true,
  },
  'nhat-ky': {
    title: 'Nhật ký bảo mật', path: 'audit-logs', filter: ['Kết quả', result], search: 'Tài khoản, IP, mã đơn, hành động…',
    columns: [['action', 'Hoạt động', actions], ['actor', 'Tài khoản'], ['target', 'Đối tượng', null, { noSort: true }],
      ['ip', 'Địa chỉ IP', null, { noSort: true }], ['createdAt', 'Thời gian', 'time'], ['status', 'Kết quả', result, { noSort: true }]],
  },
};
