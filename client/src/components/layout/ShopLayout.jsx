import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { useCart } from '../../store/cart';
import useShopScroll from '../../hooks/useShopScroll';
import { productImage } from '../../lib/catalog';
import CartDrawer from '../cart/CartDrawer';
import ChatProvider from '../chat/ChatProvider';
import ChatLauncher from '../chat/ChatLauncher';
import Header from './Header';
import Footer from './Footer';
import './ShopLayout.css';

export default function ShopLayout() {
  const { pathname, search } = useLocation();
  const allProducts = useMatch('/san-pham');
  const category = useMatch('/danh-muc/:category');
  const detail = useMatch('/san-pham/:slug');
  const isCollection = Boolean(allProducts || category || detail);
  const userId = useAuth((state) => state.user?.id);
  // Bản nháp chỉ tồn tại trong bộ nhớ và tách riêng khi đổi tài khoản.
  const drafts = useMemo(() => ({}), [userId]);
  const [compact, setCompact] = useState(true);
  useShopScroll(detail?.params.slug);
  const cartDialog = useRef(null);
  const [cartNotice, setCartNotice] = useState(null);
  const add = useCart((state) => state.add);

  useEffect(() => {
    cartDialog.current?.close();
  }, [pathname, search]);

  function showCart(message = '') {
    setCartNotice(message ? { message, items: useCart.getState().items } : null);
    cartDialog.current.showModal();
  }

  function addToCart(product, quantity = 1) {
    const added = add({ ...product, images: [productImage(product)] }, quantity);
    if (added === quantity) return showCart();
    showCart(added
      ? `Chỉ thêm được ${added} trong số ${quantity} sản phẩm vì đã đạt giới hạn tồn kho.`
      : `${product.name} đã đạt số lượng tối đa trong giỏ.`);
  }

  function addExtras(products, source = 'routine', quantities = {}) {
    let added = 0;
    let requested = 0;
    for (const product of products) {
      const qty = quantities[product.id] ?? 1;
      requested += qty;
      added += add({ ...product, images: [productImage(product)] }, qty, source);
    }
    showCart(added === requested ? '' :
      `Đã thêm ${added}/${requested} sản phẩm. Các món còn lại đã đạt giới hạn tồn kho.`);
  }

  function revealImage(event) {
    if (event.target.tagName === 'IMG') event.target.classList.add('store-loaded');
  }

  return (
    <div onLoadCapture={revealImage} className={isCollection ? 'storefront collection' : 'storefront'}>
      <a className="store-skip" href="#store-main">Đến nội dung</a>
      <Header isCollection={isCollection} onOpenCart={showCart} />
      <ChatProvider key={userId ?? 'guest'}>
        <main id="store-main" className={pathname === '/' ? 'store-main' : 'store-main store-wrap store-page'}>
          <Outlet context={{ addToCart, addExtras, compact, setCompact, drafts }} />
        </main>
        <ChatLauncher />
      </ChatProvider>
      <CartDrawer dialogRef={cartDialog} notice={cartNotice} />
      <Footer isCollection={isCollection || pathname === '/'} />
    </div>
  );
}
