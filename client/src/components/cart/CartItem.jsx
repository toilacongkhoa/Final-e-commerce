import { useState } from 'react';
import { Link } from 'react-router-dom';
import { vnd } from '../../lib/format';
import { shadeGroupFor } from '../../lib/catalog';
import { useCart } from '../../store/cart';

export default function CartItem({ item, onNavigate }) {
  const setQty = useCart((state) => state.setQty);
  const remove = useCart((state) => state.remove);
  const [editing, setEditing] = useState(false);
  const shade = shadeGroupFor(item.slug)?.find((option) => option.slug === item.slug);
  const atLimit = item.qty >= item.stock;
  const href = `/san-pham/${item.slug}`;

  return (
    <li className="store-cart-item">
      <Link to={href} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
        <img src={item.image} alt="" width="78" height="78" />
      </Link>
      <div className="cart-line-info">
        <Link to={href} onClick={onNavigate}>{item.name}</Link>
        <p>{[item.brand, shade?.name].filter(Boolean).join(' · ')}</p>
        <div className="store-quantity">
          <button type="button" aria-label={item.qty === 1 ? `Bỏ ${item.name} khỏi giỏ` : `Giảm số lượng ${item.name}`}
            onClick={() => item.qty === 1 ? remove(item.id) : setQty(item.id, item.qty - 1)}>−</button>
          <input type="number" min="1" max={item.stock} inputMode="numeric" aria-label={`Số lượng ${item.name}`}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
            value={editing ? '' : item.qty} onBlur={() => setEditing(false)}
            onChange={(event) => {
              setEditing(event.target.value === '');
              if (event.target.value) setQty(item.id, event.target.valueAsNumber);
            }} />
          <button type="button" disabled={atLimit} aria-label={`Tăng số lượng ${item.name}`}
            onClick={() => setQty(item.id, item.qty + 1)}>+</button>
        </div>
        {atLimit && <small role="status">Tối đa {item.stock} sản phẩm</small>}
      </div>
      <div className="store-cart-cost">
        <strong className="cart-tick" key={item.qty}>{vnd(item.price * item.qty)}</strong>
        <button type="button" aria-label={`Xóa ${item.name}`} onClick={() => remove(item.id)}>Xóa</button>
      </div>
    </li>
  );
}
