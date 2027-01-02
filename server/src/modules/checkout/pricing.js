import { HttpError } from '../../lib/httpError.js';

export function totals(subtotal, voucher, now = new Date()) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0 || subtotal > 2147483647) {
    throw new HttpError(400, 'Giá trị đơn quá lớn. Vui lòng chia thành nhiều đơn.');
  }
  let discount = 0;
  if (voucher) {
    const { startsAt, endsAt, minOrder, maxUses, usedCount, type, value, maxDiscount } = voucher;
    if (now < startsAt || now >= endsAt) throw new HttpError(409, 'Mã ưu đãi ngoài thời gian áp dụng.');
    if (maxUses != null && usedCount >= maxUses) throw new HttpError(409, 'Mã ưu đãi đã hết lượt.');
    if (subtotal < minOrder) throw new HttpError(409, 'Mã áp dụng từ ' + minOrder.toLocaleString('vi-VN') + ' ₫.');
    const amount = type === 'PERCENT' ? Math.round(subtotal * value / 100) : value;
    discount = Math.min(amount, maxDiscount ?? subtotal, subtotal);
  }
  const shipping = subtotal >= 500000 ? 0 : 30000;
  return { subtotal, shipping, discount, total: subtotal + shipping - discount, code: voucher?.code ?? '' };
}

export async function quote(db, items, code) {
  const products = await db.product.findMany({
    where: { id: { in: items.map(item => item.id) }, status: 'ACTIVE' },
    select: { id: true, name: true, price: true, salePrice: true, stock: true, costPrice: true },
    orderBy: { id: 'asc' },
  });
  if (products.length !== items.length) throw new HttpError(409, 'Có sản phẩm ngừng bán. Vui lòng chỉnh sửa giỏ hàng.');
  const lines = products.map(product => {
    const { qty } = items.find(item => item.id === product.id);
    if (qty > product.stock) throw new HttpError(409, product.name + ' chỉ còn ' + product.stock + ' sản phẩm.');
    return { productId: product.id, productName: product.name, qty,
      unitPrice: product.salePrice ?? product.price, unitCost: product.costPrice };
  });
  const voucher = code ? await db.voucher.findUnique({ where: { code } }) : null;
  if (code && !voucher) throw new HttpError(400, 'Mã ưu đãi không hợp lệ.');
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const prices = lines.map(({ productId, unitPrice }) => ({ id: productId, price: unitPrice }));
  return { lines, products, voucher, summary: { ...totals(subtotal, voucher), prices } };
}
