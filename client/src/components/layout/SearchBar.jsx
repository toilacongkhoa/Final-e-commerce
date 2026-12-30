import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productImage } from '../../lib/catalog';
import { vnd } from '../../lib/format';
import { useProducts } from '../../hooks/useProducts';
import Drawer from '../ui/Drawer';
import Button from '../ui/Button';

export default function SearchBar({ dialogRef }) {
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const navigate = useNavigate();
  const results = useProducts({ q: term, limit: 8 }, Boolean(term));

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  function submitSearch(event) {
    event.preventDefault();
    dialogRef.current.close();
    navigate(query.trim() ? `/san-pham?${new URLSearchParams({ q: query.trim() })}` : '/san-pham');
  }

  return (
    <Drawer dialogRef={dialogRef} title="Tìm kiếm" closeLabel="Đóng tìm kiếm">
      <form className="store-search-form flex gap-3" role="search" onSubmit={submitSearch}>
        <input className="store-field flex-1" type="search" maxLength={100} value={query}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              dialogRef.current.close();
            }
          }}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tên sản phẩm…" aria-label="Từ khóa tìm kiếm" />
        <Button type="submit" primary>Tìm kiếm</Button>
      </form>
      {!query.trim() ? (
        <div className="mt-7">
          <Link className="store-text-link mb-6" to="/tra-cuu" onClick={() => dialogRef.current.close()}>Tra cứu bằng mã vạch ↗</Link>
          <p className="mb-3">Gợi ý tìm kiếm</p>
          <div className="flex flex-wrap gap-2">
            {['Serum', 'Kem dưỡng', 'Son', 'Chống nắng', 'Mặt nạ'].map((label) => (
              <Button key={label} onClick={() => setQuery(label)}>{label}</Button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6" aria-live="polite">
          {term !== query.trim() || results.isPending ? <p>Đang tìm…</p> : results.isError ? (
            <button className="store-text-link" onClick={() => results.refetch()}>Tìm lại</button>
          ) : (
            <>
              <p>{results.data.total ? `${results.data.total} kết quả cho “${term}”` : 'Không tìm thấy sản phẩm phù hợp.'}</p>
              {results.data.items.map((product) => (
                <Link className="store-search-item" key={product.id} to={`/san-pham/${product.slug}`}
                  onClick={() => dialogRef.current.close()}>
                  <img src={productImage(product).url} width="66" height="66" alt="" />
                  <span>{product.name}</span>
                  <span>{vnd(product.salePrice ?? product.price)}</span>
                </Link>
              ))}
              {results.data.pages > 1 && (
                <Button className="mt-4" to={`/san-pham?${new URLSearchParams({ q: term })}`}
                  onClick={() => dialogRef.current.close()}>Xem tất cả kết quả</Button>
              )}
            </>
          )}
        </div>
      )}
    </Drawer>
  );
}
