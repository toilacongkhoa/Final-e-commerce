import { NavLink } from 'react-router-dom';
import { SHOP_CATEGORIES, SHOP_GROUPS } from '../../../lib/catalog';

export default function CollectionBanner({ title, category }) {
  const shortcuts = SHOP_CATEGORIES.filter(({ slug }) =>
    ['serum', 'kem-duong', 'chong-nang', 'son-moi', category].includes(slug)
  );
  return (
    <>
      <header className="store-catalog-heading">
        <img className="store-zoom" src="/storefront/collection.webp" alt="" />
        <h1 className="store-heading">{title}</h1>
      </header>
      <nav className="store-category-strip flex items-center" aria-label="Danh mục sản phẩm">
        {[...SHOP_GROUPS, ...shortcuts].map(({ slug, name }) => <NavLink to={`/danh-muc/${slug}`} key={slug}>{name}</NavLink>)}
        <NavLink to="/san-pham" end>Tất cả</NavLink>
      </nav>
    </>
  );
}
