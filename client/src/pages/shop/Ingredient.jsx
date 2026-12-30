import { useState } from 'react';
import { ingredientIndex } from '../../lib/ingredientIndex';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useProduct } from '../../hooks/useProducts';
import { productImage } from '../../lib/catalog';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import NotFound from './NotFound';

export default function Ingredient() {
  const { slug } = useParams();
  const [query] = useSearchParams();
  if (!slug) return <Dictionary />;
  const product = query.get('san-pham') ?? ingredientIndex.find((entry) => entry[1] === slug)?.[2];
  if (!product || !/^[a-z0-9-]+$/.test(product)) return <NotFound />;
  return <IngredientInfo slug={slug} productSlug={product} />;
}

function Dictionary() {
  const [query, setQuery] = useState('');
  const matches = ingredientIndex.filter(([name]) => name.toLowerCase().includes(query.toLowerCase().trim()));
  return (
    <section className="gl-flow gl-columns gl-dictionary">
      <Seo title="Từ điển thành phần" />
      <div className="gl-form">
        <div className="gl-visual"><img src="/storefront/texture-cream.webp" alt="" /></div>
        <h1 className="store-heading">Từ điển thành phần</h1>
        <input className="store-field" aria-label="Tìm thành phần" type="search" placeholder="Tìm tên thành phần…"
          value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="gl-box">
        {matches.map(([name, key]) => (
          <Link key={key} to={'/thanh-phan/' + key} className="gl-row">{name}<span>↗</span></Link>
        ))}
        {!matches.length && <p>Chưa tìm thấy thành phần này.</p>}
      </div>
    </section>
  );
}

function IngredientInfo({ slug, productSlug }) {
  const { data, isPending, isError, refetch } = useProduct(productSlug);
  if (isPending) return <p className="store-status">Đang tải thành phần…</p>;
  if (isError) return <button className="store-text-link" onClick={() => refetch()}>Tải lại thông tin</button>;
  const info = data.ingredients.find(({ ingredient }) => ingredient.slug === slug)?.ingredient;
  if (!info) return <NotFound />;
  return (
    <section className="gl-split">
      <Seo title={info.name} description={info.description} />
      <div className="gl-visual"><img className="store-zoom" src="/storefront/texture-gel.webp" alt="" /></div>
      <div className="gl-pane">
        <div className="gl-form">
          <Link className="gl-label" to="/thanh-phan">← Từ điển thành phần</Link>
          <h1 className="store-heading">{info.name}</h1>
          <strong>{info.function}</strong>
          <p>{info.description}</p>
          <Link to={'/san-pham/' + productSlug} className="gl-line">
            <img src={productImage(data).url} alt="" /><span><small>Có trong</small>{data.name}</span>↗
          </Link>
          <div className="flex flex-wrap gap-2">
            {data.ingredients.map(({ ingredient }) => ingredient.slug !== slug && (
              <Button key={ingredient.id} to={`/thanh-phan/${ingredient.slug}?san-pham=${productSlug}`}>{ingredient.name}</Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
