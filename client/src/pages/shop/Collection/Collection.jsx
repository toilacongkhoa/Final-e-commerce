import { Link, useOutletContext } from 'react-router-dom';
import ProductFilter from '../../../components/product/ProductFilter';
import ProductGrid from '../../../components/product/ProductGrid';
import Button from '../../../components/ui/Button';
import Seo from '../../../components/Seo';
import useProductFilters from '../../../hooks/useProductFilters';
import { useProducts } from '../../../hooks/useProducts';
import { SHOP_CATEGORIES, SHOP_GROUPS } from '../../../lib/catalog';
import CollectionBanner from './CollectionBanner';
import './Collection.css';

const promotions = [
  { index: 0, path: '/skin-quiz', image: 'skin-quiz', title: 'Hiểu làn da của bạn.', link: 'Làm Skin Quiz' },
  { index: 4, path: '/san-pham?concern=dehydration', image: 'routine', title: 'Dưỡng ẩm mỗi ngày.', link: 'Khám phá sản phẩm' },
  { index: 7, path: '/danh-muc/son-moi', image: 'lip-3', title: 'Sắc môi tự nhiên.', link: 'Xem son môi' },
];

export default function Collection() {
  const { compact, setCompact } = useOutletContext();
  const { filters, updateFilter, clearFilters } = useProductFilters();
  const { category, q, skin, concern, page } = filters;
  const { data, isPending, isError, refetch } = useProducts(filters);
  const categoryName = [...SHOP_GROUPS, ...SHOP_CATEGORIES].find(({ slug }) => slug === category)?.name;
  const title = q ? `Kết quả cho “${q}”` : categoryName ?? 'Tất cả sản phẩm';
  // Chèn một ô giới thiệu cho mỗi 8 sản phẩm trên trang đầu khi duyệt danh mục.
  const showPromotions = page === 1 && !q && !skin && !concern;
  const promotionCount = showPromotions ? Math.floor((data?.items.length ?? 0) / 8) : 0;

  return (
    <>
      <Seo title={title} />
      <CollectionBanner title={title} category={category} />
      <ProductFilter
        filters={filters} updateFilter={updateFilter} clearFilters={clearFilters} total={data?.total}
        compact={compact} setCompact={setCompact}
      />
      {isPending && <p className="store-status" role="status">Đang tải sản phẩm…</p>}
      {isError && (
        <p className="store-status" role="status">
          Chưa tải được sản phẩm. <button className="store-text-link" type="button" onClick={() => refetch()}>Thử lại</button>
        </p>
      )}
      {data?.items.length === 0 && (
        <p className="store-status" role="status">
          Không tìm thấy sản phẩm phù hợp.{' '}
          {skin || concern ? <button className="store-text-link" onClick={clearFilters}>Xóa bộ lọc</button> :
            <Link className="store-text-link" to="/san-pham">Xem tất cả sản phẩm</Link>}
        </p>
      )}
      {data?.items.length > 0 && (
        <ProductGrid items={data.items} promotions={promotions.slice(0, promotionCount)} compact={compact} />
      )}
      {data?.pages > 1 && (
        <nav className="store-pagination mt-10 flex items-center justify-center gap-5" aria-label="Phân trang">
          <Button disabled={page <= 1} onClick={() => updateFilter('page', page - 1)}>Trang trước</Button>
          <span>Trang {page} / {data.pages}</span>
          <Button disabled={page >= data.pages} onClick={() => updateFilter('page', page + 1)}>Trang sau</Button>
        </nav>
      )}
    </>
  );
}
