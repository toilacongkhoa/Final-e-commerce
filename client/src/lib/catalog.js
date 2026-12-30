export const SORT_LABELS = {
  newest: 'Mới nhất',
  price_asc: 'Giá tăng dần',
  price_desc: 'Giá giảm dần',
  rating: 'Đánh giá cao',
};

export const SHOP_GROUPS = [
  { slug: 'cham-soc-da-mat', name: 'Chăm sóc da' },
  { slug: 'trang-diem', name: 'Trang điểm' },
];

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

const categoryImages = {
  ...Object.fromEntries(SHOP_CATEGORIES.map(({ slug, image }) => [slug, image])),
  'trang-diem': 'makeup',
};

export function productImage(product) {
  const image = product.images?.[0];
  if (image?.url && !image.url.startsWith('https://picsum.photos/')) return image;
  const type = categoryImages[product.category?.slug] ?? 'serum';
  // Mỗi nhóm có 5 ảnh minh họa cho dữ liệu mẫu của shop.
  const variant = product.id % 5;
  const file = sampleShade(product) ?? (variant ? `${type}-${variant}` : type);
  return { url: `/storefront/${file}.webp`, alt: `Ảnh minh họa ${product.name}`, illustration: true };
}

export function editorialImage(product) {
  const alternate = product.images?.[1]?.url;
  if (alternate && !alternate.startsWith('https://picsum.photos/')) return alternate;
  const type = sampleShade(product) ?? categoryImages[product.category?.slug] ?? 'glow';
  return `/storefront/edit-${type}.webp`;
}

// Các tông màu trong dữ liệu mẫu là những sản phẩm có mã hàng riêng.
export const shadeGroups = [
  [
    { slug: 'son-thoi-do-gach-innisfree', name: 'Đỏ gạch', color: '#a44232', image: 'brick' },
    { slug: 'son-thoi-cam-dat-innisfree', name: 'Cam đất', color: '#cc744c', image: 'clay' },
  ],
  [
    { slug: 'kem-nen-li-tong-sang-innisfree', name: 'Sáng', color: '#efd1b3' },
    { slug: 'kem-nen-li-tong-tu-nhien-innisfree', name: 'Tự nhiên', color: '#d4a77d' },
  ],
  [
    { slug: 'kem-nen-khoang-tong-hong-avene', name: 'Hồng', color: '#e4b8a7' },
    { slug: 'kem-nen-khoang-tong-be-avene', name: 'Be', color: '#d2ac86' },
  ],
];

export function shadeGroupFor(slug) {
  return shadeGroups.find((group) => group.some((item) => item.slug === slug));
}

function sampleShade(product) {
  return shadeGroupFor(product.slug)?.find((item) => item.slug === product.slug)?.image;
}

export function productGallery(product) {
  const photos = product.images.filter(({ url }) => url && !url.startsWith('https://picsum.photos/'));
  if (photos.length) return photos;
  const type = categoryImages[product.category.slug];
  const texture = sampleShade(product) ?? ({
    makeup: 'base', serum: 'gel', toner: 'gel', cleanser: 'gel', lip: 'gel',
  }[type] ?? 'cream');
  return [
    { url: editorialImage(product), alt: 'Ảnh minh họa ' + product.name },
    productImage(product),
    { url: `/storefront/texture-${texture}.webp`, alt: 'Minh họa kết cấu mỹ phẩm' },
  ];
}
