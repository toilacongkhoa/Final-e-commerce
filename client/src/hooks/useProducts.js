import { useQueries, useQuery } from '@tanstack/react-query';
import { getProduct, getProducts } from '../services/product.service';

export function useProducts(filters, enabled = true) {
  return useQuery({
    queryKey: ['products', filters],
    enabled,
    queryFn: () => getProducts(filters),
  });
}

export function useProduct(slug) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProduct(slug),
  });
}

// Nạp sẵn chi tiết các mã cùng bảng màu để đổi màu không làm mất vị trí cuộn.
export function useShades(group) {
  const results = useQueries({
    queries: group.map(({ slug }) => ({
      queryKey: ['product', slug],
      queryFn: () => getProduct(slug),
    })),
  });
  return group.flatMap((shade, index) => {
    const product = results[index].data;
    return product ? [{ ...shade, product }] : [];
  });
}
