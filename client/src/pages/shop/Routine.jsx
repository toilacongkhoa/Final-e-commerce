import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getProducts, getProduct } from '../../services/product.service';
import { SKIN_LABEL, CONCERN_LABEL, vnd } from '../../lib/format';
import { productImage } from '../../lib/catalog';
import Button from '../../components/ui/Button';
import Seo from '../../components/Seo';

const steps = [
  ['sua-rua-mat', 'Làm sạch'], ['toner', 'Toner'], ['serum', 'Serum'],
  ['kem-duong', 'Dưỡng ẩm'], ['chong-nang', 'Chống nắng'],
];

async function matchStep(category, { skinType, sensitive, concerns }) {
  const { items } = await getProducts({ category, skin: skinType, sort: 'rating', limit: 24 });
  const score = (item) => item.concerns.filter((value) => concerns.includes(value)).length;
  const options = items.filter((item) => item.stock > 0).sort((a, b) => score(b) - score(a));
  if (!sensitive && skinType !== 'SENSITIVE') return options[0];
  for (const option of options) {
    const details = await getProduct(option.slug);
    if (!details.ingredients.some(({ ingredient }) => ingredient.irritant)) return details;
  }
}

export default function Routine({ result, reset }) {
  const { addExtras } = useOutletContext();
  const [day, setDay] = useState(true);
  const routine = useQuery({
    queryKey: ['routine', result.id],
    queryFn: () => Promise.all(steps.map(([category]) => matchStep(category, result))),
  });
  const products = (routine.data ?? []).slice(0, day ? 5 : 4).filter(Boolean);
  const total = products.reduce((sum, p) => sum + (p.salePrice ?? p.price), 0);

  return (
    <section className="gl-flow gl-columns gl-routine">
      <Seo title="Kết quả Skin Quiz" />
      <div className="gl-form">
        <img src="/storefront/routine.webp" alt="" />
        <p className="gl-label">Kết quả Skin Quiz</p>
        <h1 className="store-heading">{SKIN_LABEL[result.skinType]}</h1>
        {!!result.concerns.length && <p>{result.concerns.map((c) => CONCERN_LABEL[c]).join(' · ')}</p>}
        <div className="gl-row">
          <Link className="store-text-link" to={'/san-pham?skin=' + result.skinType}>Xem thêm sản phẩm ↗</Link>
          <button className="store-text-link" onClick={reset}>Làm lại</button>
        </div>
      </div>
      <div className="gl-box">
        <h2>Routine gợi ý</h2>
        <div className="quiz-switch">
          <button aria-pressed={day} onClick={() => setDay(true)}>Buổi sáng</button>
          <button aria-pressed={!day} onClick={() => setDay(false)}>Buổi tối</button>
        </div>
        {routine.isPending && <p role="status">Đang tìm sản phẩm…</p>}
        {routine.isError && <button className="store-text-link" onClick={() => routine.refetch()}>Tải lại gợi ý</button>}
        {routine.isSuccess && products.length === 0 && <p>Chưa có sản phẩm phù hợp.</p>}
        {products.map((product) => (
          <Link className="gl-line" key={product.id} to={'/san-pham/' + product.slug}>
            <img src={productImage(product).url} alt="" />
            <span><small>{steps.find(([slug]) => slug === product.category.slug)?.[1]}</small>
              <strong>{product.name}</strong></span>
            {vnd(product.salePrice ?? product.price)}
          </Link>
        ))}
        {products.length > 0 && <Button primary className="w-full mt-5" onClick={() => addExtras(products, 'quiz')}>
          Thêm cả bộ · {vnd(total)}
        </Button>}
      </div>
    </section>
  );
}
