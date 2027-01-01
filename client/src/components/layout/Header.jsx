import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { cartCount, useCart } from '../../store/cart';
import MegaMenu from './MegaMenu';
import SearchBar from './SearchBar';
import './Header.css';

export default function Header({ isCollection, onOpenCart }) {
  const user = useAuth((state) => state.user);
  const count = useCart(cartCount);
  const [panel, setPanel] = useState(null);
  const header = useRef(null);
  const menuButton = useRef(null);
  const searchDialog = useRef(null);
  const { pathname, search } = useLocation();

  useEffect(() => {
    setPanel(null);
    searchDialog.current.close();
    const bar = header.current;
    bar.classList.remove('is-hidden');
    let previous = window.scrollY;
    function scroll() {
      const y = Math.max(window.scrollY, 0);
      bar.classList.toggle('at-top', y < 8);
      if (y < bar.offsetHeight) bar.classList.remove('is-hidden');
      else if (Math.abs(y - previous) < 6) return;
      else bar.classList.toggle('is-hidden', y > previous);
      previous = y;
    }
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, [pathname, search]);

  useEffect(() => {
    if (!panel) return;
    function outside(event) {
      if (!header.current.contains(event.target)) setPanel(null);
    }
    function escape(event) {
      if (event.key !== 'Escape') return;
      setPanel(null);
      menuButton.current.focus({ preventScroll: true });
    }
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [panel]);

  function leaveMenu() {
    if (panel === 'hover') setPanel(null);
  }

  function showSearch() {
    setPanel(null);
    searchDialog.current.showModal();
    searchDialog.current.querySelector('input').focus();
  }

  return (
    <>
      {isCollection && (
        <Link to="/skin-quiz" className="store-wrap collection-announcement">
          Tìm sản phẩm theo loại da cùng Skin Quiz ↗
        </Link>
      )}
      <header className={pathname === '/' ? 'store-header store-overlay' : 'store-header'}
        ref={header} data-menu={Boolean(panel)} onPointerLeave={leaveMenu}>
        <div className="store-wrap store-header-row">
          <Link to="/" className="store-logo" onPointerEnter={leaveMenu} aria-label="GlowLab, trang chủ">glowlab<span>.</span></Link>
          <nav className="store-primary-nav" aria-label="Điều hướng chính">
            <button
              type="button" ref={menuButton} className="store-nav-button"
              aria-expanded={Boolean(panel)} aria-controls="store-shop-menu"
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' && !panel) setPanel('hover');
              }}
              onClick={() => setPanel(panel === 'click' ? null : 'click')}
            >
              <span className="store-menu-desktop">Cửa hàng</span>
              <span className="store-menu-mobile">Menu</span>
              <span className="store-chevron" aria-hidden="true" />
            </button>
            <NavLink className="store-nav-quiz" onPointerEnter={leaveMenu} to="/skin-quiz">Skin Quiz</NavLink>
            {isCollection && <NavLink className="store-nav-quiz" onPointerEnter={leaveMenu} to="/danh-muc/trang-diem">Trang điểm</NavLink>}
          </nav>
          <div className="store-tools" onPointerEnter={leaveMenu}>
            <button
              type="button" className="store-nav-button" aria-label="Tìm kiếm"
              aria-haspopup="dialog" onClick={showSearch}
            >
              <span className="store-search-icon" aria-hidden="true" />
              <span className="store-search-label">Tìm kiếm</span>
            </button>
            <Link className="store-account-link" to={user ? '/tai-khoan' : '/dang-nhap'}>Tài khoản</Link>
            <button
              type="button" className="store-cart-link" aria-label={`Giỏ hàng, ${count} sản phẩm`}
              onClick={() => { setPanel(null); onOpenCart(); }}
            >
              Giỏ<span className="store-cart-word"> hàng</span> (<span key={count} className="cart-tick">{count}</span>)
            </button>
          </div>
        </div>
        <MegaMenu open={Boolean(panel)} onClose={() => setPanel(null)} />
      </header>
      <SearchBar dialogRef={searchDialog} />
    </>
  );
}
