import { api } from '../lib/api';

export async function getProducts(filters) {
  const { data } = await api.get('/products', { params: filters });
  return data;
}

export async function getProduct(slug) {
  const { data } = await api.get(`/products/${slug}`);
  return data;
}
