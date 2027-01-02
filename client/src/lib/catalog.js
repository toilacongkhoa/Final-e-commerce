import { productImage, productPhotos } from '../../../shared/productImages.mjs';
export { SHOP_CATEGORIES, productImage } from '../../../shared/productImages.mjs';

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

const editorialPath = (name) => `/storefront/editorial/${name}.webp`;
const texturePath = (name) => `/storefront/texture-${name}.webp`;

export const homeCategoryImages = {
  'kem-duong': editorialPath('skin-hydrated'),
  'son-moi': editorialPath('lip-soft'),
  'chong-nang': editorialPath('shoulder-linen'),
  'sua-rua-mat': editorialPath('foam-macro'),
  'kem-nen': texturePath('base'),
  serum: editorialPath('gel-macro'),
  'dac-tri-mun': editorialPath('skin-natural'),
};

export const homeSkinImages = {
  DRY: editorialPath('balm-macro'),
  OILY: editorialPath('skin-clean'),
  COMBINATION: '/storefront/edit-toner.webp',
  SENSITIVE: editorialPath('cheek-window'),
  NORMAL: editorialPath('hand-daylight'),
};

const photos = {
  foam: [editorialPath('foam-macro'), 'Bọt làm sạch trên nền sứ'],
  clean: [editorialPath('skin-clean'), 'Cận cảnh vùng hàm với giọt nước'],
  gel: [editorialPath('gel-macro'), 'Vệt gel trong trên nền kính'],
  drops: [texturePath('gel'), 'Giọt gel trong'],
  cheek: [editorialPath('cheek-window'), 'Cận cảnh vùng má dưới ánh sáng cửa sổ'],
  temple: [editorialPath('skin-fresh'), 'Cận cảnh vùng thái dương'],
  natural: [editorialPath('skin-natural'), 'Cận cảnh kết cấu vùng da má'],
  hand: [editorialPath('hand-daylight'), 'Mu bàn tay dưới ánh nắng'],
  shoulder: [editorialPath('shoulder-linen'), 'Cận cảnh vùng vai bên vải lanh'],
  skinSun: [editorialPath('skin-daylight'), 'Cận cảnh làn da dưới ánh nắng'],
  balm: [editorialPath('balm-macro'), 'Vệt kem trên nền sứ'],
  cream: [texturePath('cream'), 'Cận cảnh bề mặt kem'],
  creamStill: ['/storefront/edit-moisturizer.webp', 'Minh họa kết cấu kem dưỡng trong hũ'],
  base: [texturePath('base'), 'Kết cấu kem nền màu be'],
  even: [editorialPath('skin-even'), 'Cận cảnh vùng má và đường hàm'],
  lips: [editorialPath('lip-soft'), 'Cận cảnh môi tông hồng'],
};

const categoryPreviews = {
  'sua-rua-mat': [photos.foam, photos.clean, photos.gel],
  'tay-trang': [photos.clean, photos.drops],
  toner: [photos.drops, photos.gel, photos.temple],
  serum: [photos.gel, photos.drops, photos.cheek, photos.hand, photos.temple],
  'kem-duong': [photos.balm, photos.cream, photos.shoulder, photos.hand, photos.creamStill],
  'chong-nang': [photos.shoulder, photos.hand, photos.cream, photos.skinSun],
  'mat-na': [photos.balm, photos.cream, photos.gel, photos.drops, photos.creamStill],
  'dac-tri-mun': [photos.natural, photos.gel, photos.temple],
  'kem-nen': [photos.even, photos.base],
  'son-moi': [photos.lips],
};

function editorialChoices(product) {
  const shade = sampleShade(product);
  if (shade) return [[editorialPath(`lip-${shade}`), 'Cận cảnh sắc son trên môi']];
  // Các mã kem nền có ảnh sản phẩm riêng. Ảnh da chung không thể hiện từng tông.
  if (shadeGroupFor(product.slug)) return [];
  const choices = categoryPreviews[product.category?.slug] ?? [];
  if (!choices.length) return choices;
  const seed = Array.from(product.slug).reduce((hash, char) => (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0, 0);
  const offset = seed % choices.length;
  return [...choices.slice(offset), ...choices.slice(0, offset)];
}

function previewChoices(product) {
  const cover = productImage(product).url;
  const urls = new Set([
    ...productPhotos(product).map(({ url }) => url),
    ...editorialChoices(product).map(([url]) => url),
  ]);
  urls.delete(cover);
  return [...urls];
}

export function editorialPreviews(products, reserved = []) {
  const used = new Set([...reserved, ...products.map(product => productImage(product).url)]);
  const candidates = products.map((product, index) => ({ index, choices: previewChoices(product) }))
    .sort((a, b) => a.choices.length - b.choices.length);
  const previews = Array(products.length).fill(null);
  for (const { index, choices } of candidates) {
    const image = choices.find(url => !used.has(url));
    if (image) {
      used.add(image);
      previews[index] = image;
    }
  }
  return previews;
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
  const gallery = productPhotos(product);
  if (gallery.length > 1) return gallery;
  const cover = gallery[0] ?? productImage(product);
  const context = editorialChoices(product).find(([url]) => url !== cover.url);
  return context ? [cover, { url: context[0], alt: context[1], editorial: true }] : [cover];
}

export function shadeTexture(shade) {
  return texturePath(shade.image);
}
