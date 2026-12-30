import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { cartCount, cartTotal, useCart } from '../../store/cart';
import { vnd } from '../../lib/format';
import Button from '../ui/Button';
import CartItem from './CartItem';
import CartSuggestion from './CartSuggestion';
import GiftBag from './GiftBag';
import './Cart.css';

import { freeShipping } from '../../lib/demoOrders';

function CartHeader({ count, total, onNavigate }) {
  const Heading = onNavigate ? 'h2' : 'h1';
  const unlocked = total >= freeShipping;
  const title = count ? `${count} sản phẩm` : 'Giỏ hàng đang trống';
  return (
    <header className="cart-header">
      {onNavigate && (
        <button className="cart-close" type="button" onClick={onNavigate} aria-label="Đóng giỏ hàng">×</button>
      )}
      <Heading aria-live="polite">
        {!onNavigate && count > 0 ? 'Giỏ hàng · ' + title : title}
      </Heading>
      <div className="cart-shipping" data-unlocked={unlocked}>
        <div className="store-shipping-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.min(1, total / freeShipping)})` }} />
        </div>
        <p role="status">
          {unlocked ? 'Bạn đã được miễn phí vận chuyển' :
            <>Thêm <strong>{vnd(freeShipping - total)}</strong> để được miễn phí vận chuyển</>}
        </p>
      </div>
    </header>
  );
}

export default function CartContents({ onNavigate, notice }) {
  const items = useCart((state) => state.items);
  const removed = useCart((state) => state.removed);
  const undoRemove = useCart((state) => state.undoRemove);
  const count = useCart(cartCount);
  const total = useCart(cartTotal);
  const scroll = useRef(null);

  // Giữ nguyên vị trí khi dòng sản phẩm đổi thành nút Hoàn tác và ngược lại.
  const firstLineId = removed?.index === 0 ? removed.item.id : items[0]?.id;
  useLayoutEffect(() => {
    scroll.current.scrollTop = 0;
    if (onNavigate) scroll.current.parentElement.scrollTop = 0;
  }, [firstLineId]);

  const lines = items.map((item) => <CartItem key={item.id} item={item} onNavigate={onNavigate} />);
  if (removed) {
    lines.splice(removed.index, 0, (
      <li className="cart-removed" key="removed">
        <span role="status">Đã xóa {removed.item.name}</span>
        <button className="store-text-link" type="button" onClick={undoRemove}>Hoàn tác</button>
      </li>
    ));
  }

  return (
    <div className="cart-shell">
      <CartHeader count={count} total={total} onNavigate={onNavigate} />
      {notice?.items === items && <p className="cart-notice" role="status">{notice.message}</p>}
      <div ref={scroll} className="cart-scroll">
        <ul className="cart-lines" aria-label="Sản phẩm trong giỏ">
          {lines}
        </ul>
        <CartSuggestion items={items} onNavigate={onNavigate} />
      </div>
      <footer className="cart-summary">
        <div className="cart-subtotal" aria-live="polite">
          <span>Tạm tính {onNavigate && <Link to="/gio-hang" onClick={onNavigate}>Xem giỏ hàng ↗</Link>}</span>
          <strong key={total} className="cart-tick">{vnd(total)}</strong>
        </div>
        <p>Phí vận chuyển và ưu đãi được tính khi thanh toán.</p>
        {count > 0 && <GiftBag />}
        <Button className="cart-checkout" to={count ? '/thanh-toan' : '/san-pham'} onClick={onNavigate}>
          {count ? 'Thanh toán' : 'Tiếp tục mua sắm'}
        </Button>
      </footer>
    </div>
  );
}
