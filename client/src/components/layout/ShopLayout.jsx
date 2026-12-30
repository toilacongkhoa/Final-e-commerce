import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router-dom';
import { useCart } from '../../store/cart';
import { productImage, shadeGroupFor } from '../../lib/catalog';
import CartDrawer from '../cart/CartDrawer';
import Header from './Header';
import Footer from './Footer';
import './ShopLayout.css';

export default function ShopLayout() {
  const { pathname, search } = useLocation();
  const allProducts = useMatch('/san-pham');
  const category = useMatch('/danh-muc/:category');
  const detail = useMatch('/san-pham/:slug');
  const isCollection = Boolean(allProducts || category || detail);
  const previousSlug = useRef(null);
  const cartDialog = useRef(null);
  const add = useCart((state) => state.add);

  useEffect(() => {
    cartDialog.current?.close();
    const slug = detail?.params.slug;
    const changingShade = shadeGroupFor(slug)?.some((shade) => shade.slug === previousSlug.current);
    if (!changingShade) window.scrollTo(0, 0);
    previousSlug.current = slug;
  }, [pathname, search, detail?.params.slug]);

  function showCart() {
    cartDialog.current.showModal();
  }

  function addToCart(product, quantity = 1) {
    add({ ...product, images: [productImage(product)] }, quantity);
    showCart();
  }

  function addExtras(products, source = 'routine') {
    for (const product of products) add({ ...product, images: [productImage(product)] }, 1, source);
    showCart();
  }

  function revealImage(event) {
    if (event.target.tagName === 'IMG') event.target.classList.add('store-loaded');
  }

  return (
    <div onLoadCapture={revealImage} className={isCollection ? 'storefront collection' : 'storefront'}>
      <a className="store-skip" href="#store-main">Đến nội dung</a>
      <Header isCollection={isCollection} onOpenCart={showCart} />
      <main id="store-main" className={pathname === '/' ? 'store-main' : 'store-main store-wrap store-page'}>
        <Outlet context={{ addToCart, addExtras }} />
      </main>
      <CartDrawer dialogRef={cartDialog} />
      <Footer isCollection={isCollection || pathname === '/'} />
    </div>
  );
}
