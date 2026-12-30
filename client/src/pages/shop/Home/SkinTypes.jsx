import { useEffect, useRef, useState } from 'react';
import { SKIN_LABEL } from '../../../lib/format';
import Button from '../../../components/ui/Button';

const routines = [
  { skin: 'DRY', image: 'moisturizer', text: 'Giữ ẩm với serum cấp nước và kem dưỡng có kết cấu mềm mịn.' },
  { skin: 'OILY', image: 'cleanser', text: 'Làm sạch nhẹ nhàng, kết hợp dưỡng ẩm mỏng nhẹ để da thoáng mịn.' },
  { skin: 'COMBINATION', image: 'toner', text: 'Chăm sóc từng vùng, cân bằng vùng chữ T và cấp ẩm cho hai má.' },
  { skin: 'SENSITIVE', image: 'serum', text: 'Ưu tiên các bước dưỡng dịu nhẹ và công thức tối giản cho da nhạy cảm.' },
  { skin: 'NORMAL', image: 'glow', text: 'Duy trì độ ẩm mỗi ngày và bảo vệ da với kem chống nắng.' },
];

export default function SkinTypes() {
  const [active, setActive] = useState(0);
  const preview = useRef(null);
  useEffect(() => () => clearTimeout(preview.current), []);

  // Cho phép rê chuột qua các dòng khác để tới nút xem sản phẩm.
  function previewSkin(event, index) {
    clearTimeout(preview.current);
    if (event.pointerType === 'mouse') {
      preview.current = setTimeout(() => setActive(index), 150);
    }
  }

  return (
    <section className="store-wrap store-section store-skin-section" aria-labelledby="store-skin-title">
      <div className="store-skin-copy">
        <h2 id="store-skin-title" className="store-heading">Mua theo loại da</h2>
        <div className="store-skin-description" aria-live="polite">
          {routines.map(({ skin, text }, index) => (
            <div key={skin} aria-hidden={index !== active} inert={index === active ? undefined : ''}>
              <p>{text}</p>
              <Button to={`/san-pham?skin=${skin}`}>Xem sản phẩm cho {SKIN_LABEL[skin].toLowerCase()} ↗</Button>
            </div>
          ))}
        </div>
        <div className="store-skin-links">
          {routines.map(({ skin }, index) => (
            <button type="button" key={skin} aria-pressed={index === active}
              onPointerEnter={(event) => previewSkin(event, index)}
              onPointerLeave={() => clearTimeout(preview.current)}
              onClick={() => setActive(index)} onFocus={() => setActive(index)}>
              {SKIN_LABEL[skin]} <span aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </div>
      <div className="store-skin-images">
        <div style={{ transform: `translateY(-${active * 100}%)` }}>
          {routines.map(({ image }) => (
            <img key={image} alt="" loading="lazy" src={`/storefront/edit-${image}.webp`} />
          ))}
        </div>
      </div>
    </section>
  );
}
