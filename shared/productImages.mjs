import { packshots } from './packshots.mjs';

export const SHOP_CATEGORIES = [
  { slug: 'sua-rua-mat', name: 'Sữa rửa mặt', image: 'cleanser' },
  { slug: 'tay-trang', name: 'Tẩy trang', image: 'toner' },
  { slug: 'toner', name: 'Toner', image: 'toner' },
  { slug: 'serum', name: 'Serum', image: 'serum' },
  { slug: 'kem-duong', name: 'Kem dưỡng', image: 'moisturizer' },
  { slug: 'chong-nang', name: 'Chống nắng', image: 'sunscreen' },
  { slug: 'mat-na', name: 'Mặt nạ', image: 'mask' },
  { slug: 'dac-tri-mun', name: 'Đặc trị mụn', image: 'serum' },
  { slug: 'kem-nen', name: 'Kem nền', image: 'makeup' },
  { slug: 'son-moi', name: 'Son môi', image: 'lip' },
];

export const categoryImages = {
  ...Object.fromEntries(SHOP_CATEGORIES.map(({ slug, image }) => [slug, image])),
  'trang-diem': 'makeup',
};

const isProductPhoto = ({ url }) => url && !url.startsWith('https://picsum.photos/');

export function productPhotos(product) {
  const seen = new Set();
  return (product.images ?? []).filter(photo => {
    if (!isProductPhoto(photo) || seen.has(photo.url)) return false;
    seen.add(photo.url);
    return true;
  });
}

export function productImage(product) {
  const image = product.images?.find(isProductPhoto);
  if (image) return image;
  const type = categoryImages[product.category?.slug] ?? 'serum';
  const file = packshots[product.slug] ?? type;
  return { url: `/storefront/${file}.webp`, alt: `Ảnh minh họa ${product.name}`, illustration: true };
}
