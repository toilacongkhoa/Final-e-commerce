import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { productImage } from '../../lib/catalog';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import NotFound from './NotFound';

export default function Ingredient() {
  const { slug } = useParams();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['ingredients', slug],
    queryFn: async () => (await api.get(slug ? '/ingredients/' + encodeURIComponent(slug) : '/ingredients')).data,
  });
  if (isPending) return <p className="store-status">Đang tải thành phần…</p>;
  if (error?.response?.status === 404) return <NotFound />;
  if (error) return <button className="store-text-link" onClick={() => refetch()}>Tải lại thông tin</button>;
  return slug ? <IngredientInfo info={data} /> : <Dictionary entries={data} />;
}

function Dictionary({ entries }) {
  const [query, setQuery] = useState('');
  const matches = entries.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase().trim()));
  return (
    <section className="gl-flow gl-columns gl-dictionary">
      <Seo />
      <div className="gl-form">
        <div className="gl-visual"><img src="/storefront/texture-cream.webp" alt="" /></div>
        <h1 className="store-heading">Từ điển thành phần</h1>
        <input className="store-field" aria-label="Tìm thành phần" type="search" placeholder="Tìm tên thành phần…"
          value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="gl-box">
        {matches.map(({ name, slug }) => (
          <Link key={slug} to={'/thanh-phan/' + slug} className="gl-row">{name}<span>↗</span></Link>
        ))}
        {!matches.length && <p>Chưa tìm thấy thành phần này.</p>}
      </div>
    </section>
  );
}

function IngredientInfo({ info }) {
  const [query] = useSearchParams();
  const preferred = info.products.find((p) => p.slug === query.get('san-pham'));
  const products = preferred ? [preferred, ...info.products.filter((p) => p !== preferred)] : info.products;
  return (
    <section className="gl-split">
      <Seo ingredient={info} />
      <div className="gl-visual"><img className="store-zoom" src="/storefront/texture-gel.webp" alt="" /></div>
      <div className="gl-pane">
        <div className="gl-form">
          <Link className="gl-label" to="/thanh-phan">← Từ điển thành phần</Link>
          <h1 className="store-heading">{info.name}</h1>
          <strong>{info.function}</strong>
          <p>{info.description}</p>
          {products.slice(0, 3).map((product) => (
            <Link key={product.slug} to={'/san-pham/' + product.slug} className="gl-line">
              <img src={productImage(product).url} alt="" /><span><small>Có trong</small>{product.name}</span>↗
            </Link>
          ))}
          <div className="flex flex-wrap gap-2">
            {products[0]?.ingredients.map(({ ingredient }) => ingredient.slug !== info.slug && (
              <Button key={ingredient.slug} to={`/thanh-phan/${ingredient.slug}?san-pham=${products[0].slug}`}>{ingredient.name}</Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
