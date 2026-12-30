import { useState } from 'react';
import ReviewForm from './ReviewForm';

export default function Reviews({ product, onSave }) {
  const { reviews, ratingCount, ratingAvg } = product;
  const [stars, setStars] = useState(0);
  const [sort, setSort] = useState('recent');
  const visible = reviews.filter((review) => !stars || review.rating === stars);
  if (sort !== 'recent') visible.sort((a, b) => sort === 'high' ? b.rating - a.rating : a.rating - b.rating);

  return (
    <section className="detail-reviews" id="product-reviews" tabIndex={-1}>
      <h2 className="store-heading">Đánh giá sản phẩm</h2>
      {ratingCount > 0 ? (
        <p>★ {Number(ratingAvg).toFixed(1)} / 5 · {ratingCount} đánh giá</p>
      ) : <p>Chưa có đánh giá cho sản phẩm này.</p>}
      <ReviewForm product={product} onSave={(review) => {
        setStars(0);
        setSort('recent');
        onSave(review);
      }} />
      {reviews.length > 0 && <>
        {ratingCount > reviews.length && <p>Hiển thị {reviews.length} đánh giá mới nhất.</p>}
        <div className="detail-filters">
          <select aria-label="Lọc theo số sao" value={stars} onChange={(e) => setStars(Number(e.target.value))}>
            <option value="0">Tất cả</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} sao</option>)}
          </select>
          <select aria-label="Sắp xếp đánh giá" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">Mới nhất</option>
            <option value="high">Sao cao nhất</option>
            <option value="low">Sao thấp nhất</option>
          </select>
        </div>
        {visible.map((review) => (
          <article key={review.id}>
            <div><strong>{review.user.fullName}</strong>{review.demo && <p>Đánh giá thử</p>}<p>{new Date(review.createdAt).toLocaleDateString('vi-VN')}</p></div>
            <div><span aria-label={review.rating + ' sao'}>{'★'.repeat(review.rating)}</span><p>{review.content}</p></div>
          </article>
        ))}
        {!visible.length && <p role="status">Không có đánh giá phù hợp.</p>}
      </>}
    </section>
  );
}
