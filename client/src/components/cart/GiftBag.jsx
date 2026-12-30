import { useRef, useState } from 'react';
import { useCart } from '../../store/cart';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

const sizes = [
  { name: 'Túi nhỏ', hint: 'Cho son và các món trang điểm nhỏ gọn.' },
  { name: 'Túi lớn', hint: 'Cho bộ sản phẩm hoặc nhiều món chăm sóc da.' },
];
const colors = [
  { name: 'Xanh ô liu', value: '#758367' },
  { name: 'Kem', value: '#e8dcc6' },
];

function BagIcon({ size, color }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" className="cart-bag-icon"
      style={{ color: colors[color].value }}>
      <g transform={size ? undefined : 'translate(9 14) scale(.78)'}>
        <path d="M12 20h48l10 5v49l-10-5H12Z" fill="currentColor" />
        <path d="M60 20l10 5v49l-10-5Z" fill="#0002" />
        <path d="M12 20l10 5h48L60 20Z" fill="#fff4" />
        <path d="M25 27C25 -2 48 -2 48 27" stroke="#484735" strokeWidth="1.7" fill="none" />
        <text x="36" y="53" textAnchor="middle" fontSize="10" fontWeight="bold" fill="white">glowlab.</text>
      </g>
    </svg>
  );
}

export function giftLabel(bag) {
  return bag ? `${sizes[bag.size].name} · ${colors[bag.color].name}` : 'Túi quà GlowLab';
}

export default function GiftBag() {
  const giftBag = useCart((state) => state.giftBag);
  const setGiftBag = useCart((state) => state.setGiftBag);
  const dialog = useRef(null);
  const [draft, setDraft] = useState({ size: 0, color: 0 });

  function open() {
    setDraft(giftBag ?? { size: 0, color: 0 });
    dialog.current.showModal();
  }
  function save(bag) {
    setGiftBag(bag);
    dialog.current.close();
  }

  return (
    <div className="cart-wrap-option">
      <BagIcon size={giftBag?.size ?? 0} color={giftBag?.color ?? 0} />
      <strong>{giftLabel(giftBag)}</strong>
      <Button primary aria-haspopup="dialog" onClick={open}>{giftBag ? 'Thay đổi' : 'Chọn túi quà'}</Button>
      <Modal dialogRef={dialog} className="store-drawer cart-drawer cart-gift" aria-label="Chọn túi quà">
        <div className="cart-gift-content">
          <button type="button" className="cart-close" aria-label="Đóng chọn túi quà" onClick={() => dialog.current.close()}>×</button>
          <h2>Chọn túi quà</h2>
          <p>Chọn kích thước và màu túi cho đơn hàng.</p>
          <div className="cart-bags">
            {sizes.map(({ name, hint }, size) => (
              <div className="cart-bag" key={name} data-selected={size === draft.size}>
                <BagIcon size={size} color={draft.color} />
                <div>
                  <button type="button" className="cart-bag-size" aria-pressed={size === draft.size}
                    onClick={() => setDraft({ ...draft, size })}>{name}</button>
                  <p>{hint}</p>
                  <div className="cart-bag-colors">
                    {colors.map(({ value, name: label }, color) => (
                      <button key={label} type="button" aria-label={name + ' · ' + label} title={label}
                        aria-pressed={size === draft.size && color === draft.color}
                        style={{ background: value }} onClick={() => setDraft({ size, color })} />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="cart-gift-actions">
            {giftBag && <button type="button" className="store-text-link" onClick={() => save(null)}>Bỏ túi quà</button>}
            <Button className="cart-checkout" onClick={() => save(draft)}>
              Chọn {sizes[draft.size].name.toLowerCase()} · {colors[draft.color].name}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
