import { useState } from 'react';
import { useFavorites } from '../../store/favorites';
import { useProducts } from '../../hooks/useProducts';
import { Link, NavLink } from 'react-router-dom';
import { productImage, SHOP_CATEGORIES } from '../../lib/catalog';
import { confirmAction } from '../../store/feedback';
import { useAuth } from '../../store/auth';

export default function MegaMenu({ open, onClose }) {
  const { slugs } = useFavorites();
  const { user, logout } = useAuth();
  const [category, setCategory] = useState(SHOP_CATEGORIES[0].slug);
  const { data } = useProducts({ category, limit: 4 }, open);

  return (
    <div id="store-shop-menu" className="store-header-panel" aria-hidden={!open} inert={open ? undefined : ''}>
      <div className="store-wrap store-mega-menu">
        <nav aria-label="Danh mục sản phẩm">
          <Link className="store-text-link" to="/san-pham" onClick={onClose}>
            Xem tất cả sản phẩm <span aria-hidden="true">↗</span>
          </Link>
          <ul className="store-menu-categories mt-6 grid grid-cols-2 gap-3">
            {SHOP_CATEGORIES.map(({ slug, name }) => (
              <li key={slug}>
                <NavLink data-preview={category === slug} onFocus={() => setCategory(slug)}
                  onPointerEnter={(event) => { if (event.pointerType === 'mouse') setCategory(slug); }}
                  to={`/danh-muc/${slug}`} onClick={onClose}>{name}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="store-menu-photo">
          <div className="store-menu-preview" key={category}>
            {data?.items.map((product) => (
              <Link key={product.id} to={`/san-pham/${product.slug}`} onClick={onClose}>
                <img src={productImage(product).url} alt="" width="150" height="150" />
                {product.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="store-menu-aside grid justify-items-start gap-4">
          <Link to="/skin-quiz" onClick={onClose}>Tìm routine với Skin Quiz <span aria-hidden="true">↗</span></Link>
          <Link to="/tra-cuu" onClick={onClose}>Quét mã vạch</Link>
          <Link to="/thanh-phan" onClick={onClose}>Từ điển thành phần</Link>
          <Link to="/tu-van" onClick={onClose}>Tư vấn sản phẩm</Link>
          <Link to="/yeu-thich" onClick={onClose}>Yêu thích ({slugs.length})</Link>
          <Link to="/don-hang" onClick={onClose}>Đơn hàng của tôi</Link>
          <Link to={user ? '/tai-khoan' : '/dang-nhap'} onClick={onClose}>{user?.fullName ?? 'Đăng nhập'}</Link>
          {user && user.role !== 'CUSTOMER' && <Link to="/admin">Quản trị</Link>}
          {user && <button type="button" onClick={() => { onClose(); confirmAction('Đăng xuất?', 'Bản nháp giao hàng và nội dung tư vấn sẽ được xóa.', 'Đăng xuất', logout); }}>Đăng xuất</button>}
        </div>
      </div>
    </div>
  );
}
