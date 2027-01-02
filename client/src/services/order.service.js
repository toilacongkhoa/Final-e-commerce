import { api } from '../lib/api';
import { productImage } from '../lib/catalog';

export const cartLines = items => items.map(({ id, qty }) => ({ id, qty }));

export function productLine(product, qty) {
  return { id: product.id, slug: product.slug, name: product.name, brand: product.brand.name,
    stock: product.stock, price: product.salePrice ?? product.price, image: productImage(product).url, qty };
}

function toOrder(row) {
  const { code, createdAt, paymentMethod, status, items, shippingFee, voucher } = row;
  return {
    ...row, ref: code, code: voucher?.code, persisted: true, date: Date.parse(createdAt),
    method: paymentMethod === 'COD' ? 'COD' : 'VNPay', shipping: shippingFee,
    items: items.map(({ product, productName, unitPrice, qty }) => ({
      ...productLine(product, qty), name: productName ?? product.name, price: unitPrice,
    })),
    step: { PENDING: 0, PAID: 1, SHIPPING: 2, COMPLETED: 3 }[status] ?? 0,
    cancelled: status === 'CANCELLED' ? row.cancelledAt ?? createdAt : null,
    times: [createdAt, paymentMethod === 'VNPAY' ? row.paidAt : null, null, row.completedAt],
  };
}

export async function listOrders() {
  return (await api.get('/orders/me')).data.map(toOrder);
}

export async function getOrder(ref) {
  return toOrder((await api.get('/orders/' + encodeURIComponent(ref))).data);
}

export async function cancelOrder(ref) {
  return toOrder((await api.post('/orders/' + encodeURIComponent(ref) + '/cancel')).data);
}
