// Thông tin SEO dùng chung cho HTML Express và điều hướng React.
import { categoryImages, productImage } from './productImages.mjs';

export const PAGE_SIZE = 27;
const pages = {
  '/': ['GlowLab | Mỹ phẩm và chăm sóc da theo loại da',
    'Khám phá mỹ phẩm, tra cứu thành phần và làm Skin Quiz để tìm các bước chăm sóc buổi sáng và buổi tối phù hợp với làn da của bạn.', 'routine'],
  '/skin-quiz': ['Skin Quiz | Tìm hiểu làn da',
    'Trả lời các câu hỏi về làn da và thói quen hằng ngày để nhận gợi ý sản phẩm và các bước chăm sóc da sáng, tối từ GlowLab.', 'editorial/cheek-window'],
  '/thanh-phan': ['Từ điển thành phần mỹ phẩm',
    'Tra cứu tên và vai trò của từng thành phần mỹ phẩm, từ Niacinamide đến Hyaluronic Acid. Xem những sản phẩm có chứa thành phần bạn quan tâm.', 'texture-cream'],
  '/tra-cuu': ['Tra cứu mã vạch mỹ phẩm',
    'Quét mã vạch, tải ảnh hoặc nhập dãy số trên bao bì để tìm tên, thương hiệu và thông tin sản phẩm trong danh mục GlowLab.', 'routine'],
  '/tu-van': ['Tư vấn chọn mỹ phẩm',
    'Tìm sản phẩm theo loại da, nhu cầu và ngân sách. Bạn có thể dùng kết quả Skin Quiz để bắt đầu cuộc trò chuyện với GlowLab.', 'editorial/hand-daylight'],
  '/gioi-thieu': ['Về GlowLab',
    'Tìm hiểu cách GlowLab kết hợp Skin Quiz, từ điển thành phần và danh mục mỹ phẩm để giúp bạn chọn sản phẩm chăm sóc da.', 'editorial/shoulder-linen'],
  '/faq': ['Câu hỏi thường gặp',
    'Xem hướng dẫn sử dụng Skin Quiz, lưu sản phẩm yêu thích, tra mã vạch, áp mã giảm giá và quản lý đơn hàng trên GlowLab.', 'edit-moisturizer'],
  '/chinh-sach': ['Chính sách mua hàng và thông tin tài khoản',
    'Tìm hiểu phạm vi bản thử GlowLab, quy trình thanh toán, giao hàng mô phỏng, hủy đơn và cách dữ liệu tài khoản được lưu trữ.', 'routine'],
};
export const publicPaths = [...Object.keys(pages), '/san-pham'];

const privatePaths = /^\/(?:gio-hang|thanh-toan(?:\/ket-qua)?|verify\/[^/]+|don-hang(?:\/[^/]+)?|quen-mat-khau|doi-mat-khau|dang-nhap|dang-ky|yeu-thich|tai-khoan|admin(?:\/[^/]+)?)$/;
const schema = (type, fields) => ({ '@context': 'https://schema.org', '@type': type, ...fields });
const preview = (text) => text.length > 160 ? text.slice(0, 157).replace(/\s+\S*$/, '') + '…' : text;
export const serializeLd = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

export function collectionParams(params) {
  const page = Number(params.get('page'));
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    filtered: ['q', 'skin', 'concern', 'sort'].some((key) => params.get(key)?.trim()),
  };
}

function breadcrumbs(origin, items) {
  return schema('BreadcrumbList', {
    itemListElement: [['Trang chủ', origin + '/'], ...items].map(([name, item], index) => ({
      '@type': 'ListItem', position: index + 1, name, item,
    })),
  });
}

function productHead(origin, p) {
  const url = origin + '/san-pham/' + p.slug;
  let image;
  try {
    const src = new URL(productImage(p).url, origin);
    if (['http:', 'https:'].includes(src.protocol)) image = src.href;
  } catch { /* Ảnh lỗi không được làm gián đoạn trang sản phẩm. */ }
  return {
    title: p.name + ' | ' + p.brand.name, description: preview(p.description),
    url, image, type: 'product',
    ld: [
      schema('Product', {
        name: p.name, sku: p.sku, image, description: p.description,
        ...(/^\d{13}$/.test(p.barcode) && { gtin13: p.barcode }),
        brand: { '@type': 'Brand', name: p.brand.name },
        offers: {
          '@type': 'Offer', priceCurrency: 'VND', price: p.salePrice ?? p.price, url,
          availability: 'https://schema.org/' + (p.stock > 0 ? 'InStock' : 'OutOfStock'),
        },
        ...(p.ratingCount > 0 && { aggregateRating: {
          '@type': 'AggregateRating', ratingValue: p.ratingAvg.toFixed(1), reviewCount: p.ratingCount,
        } }),
      }),
      breadcrumbs(origin, [[p.category.name, origin + '/danh-muc/' + p.category.slug], [p.name, url]]),
    ],
  };
}

function ingredientHead(origin, info) {
  const url = origin + '/thanh-phan/' + info.slug;
  const image = origin + '/storefront/texture-gel.webp';
  const title = info.name + ' trong mỹ phẩm | ' + info.function;
  const description = preview(info.name + ' – ' + info.description);
  return {
    title, description, url, image, type: 'article',
    ld: [
      schema('Article', {
        headline: title, description, image, mainEntityOfPage: url, inLanguage: 'vi',
        author: { '@type': 'Organization', name: 'GlowLab', url: origin + '/' },
      }),
      breadcrumbs(origin, [['Từ điển thành phần', origin + '/thanh-phan'], [info.name, url]]),
    ],
  };
}

function collectionHead(origin, params, category, total) {
  const { page, filtered } = collectionParams(params);
  if (!filtered && page > 1 && (page - 1) * PAGE_SIZE >= total) return null;
  const path = category ? '/danh-muc/' + category.slug : '/san-pham';
  const url = origin + path + (page > 1 ? '?page=' + page : '');
  const name = category?.name ?? 'Tất cả sản phẩm';
  const title = name + (page > 1 ? ' – Trang ' + page : '');
  const description = category
    ? 'Khám phá danh mục ' + name + ' tại GlowLab. Lọc theo loại da và nhu cầu, so sánh giá, thương hiệu và thành phần từng sản phẩm.'
    : 'Khám phá mỹ phẩm chăm sóc da và trang điểm tại GlowLab. Lọc theo loại da, nhu cầu và sắp xếp theo giá để tìm sản phẩm phù hợp.';
  const image = origin + '/storefront/' + (categoryImages[category?.slug] ?? 'collection') + '.webp';
  if (filtered || total === 0) return { title: params.get('q')?.trim() ? 'Kết quả tìm kiếm' : title, noindex: true };
  return {
    title, description, image, url,
    ld: [
      schema('CollectionPage', { name: title, description, url, image, inLanguage: 'vi' }),
      breadcrumbs(origin, [[title, url]]),
    ],
  };
}

function resolve(origin, path, params, { product, ingredient, category, total, title, missing }) {
  if (missing) return null;
  if (product) return productHead(origin, product);
  if (ingredient) return ingredientHead(origin, ingredient);
  if (category || path === '/san-pham') return collectionHead(origin, params, category, total);
  if (privatePaths.test(path)) return { title: title || 'Khu vực riêng tư', noindex: true };
  if (!Object.hasOwn(pages, path)) return null;
  const [heading, description, photo] = pages[path];
  const url = origin + path;
  return {
    title: heading, description, url, image: origin + '/storefront/' + photo + '.webp',
    ld: path === '/' ? [schema('WebSite', { name: 'GlowLab', url, inLanguage: 'vi' })]
      : [breadcrumbs(origin, [[heading, url]])],
  };
}

export function pageHead(origin, pathname, params, data = {}) {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const head = resolve(origin, path, params, data);
  if (!head) return { title: 'Không tìm thấy trang | GlowLab', noindex: true, status: 404 };
  return { ...head, title: path === '/' ? head.title : head.title + ' | GlowLab', status: 200 };
}

export function metaTags({ title, description, url, image, noindex, type = 'website' }) {
  if (noindex) return [{ name: 'robots', content: 'noindex, follow' }];
  return [
    { name: 'description', content: description },
    { property: 'og:type', content: type },
    { property: 'og:locale', content: 'vi_VN' },
    { property: 'og:site_name', content: 'GlowLab' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    ...(image ? [{ property: 'og:image', content: image }, { name: 'twitter:image', content: image }] : []),
  ];
}
