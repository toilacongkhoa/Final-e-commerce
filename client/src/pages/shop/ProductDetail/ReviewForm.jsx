import { useRef, useState } from 'react';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import { useAuth } from '../../../store/auth';
import { notify } from '../../../store/feedback';

export default function ReviewForm({ product, onSave }) {
  const user = useAuth((s) => s.user);
  const ref = useRef(null);
  const [rating, setRating] = useState(0);
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const content = event.currentTarget.elements.content.value.trim();
    if (!rating) return setError('Chọn từ 1 đến 5 sao.');
    if (!content) return setError('Nhập nhận xét của bạn.');
    onSave({
      id: crypto.randomUUID(), rating, content, createdAt: new Date().toISOString(),
      user: { fullName: user?.fullName ?? 'Khách ghé thăm' }, demo: true,
    });
    event.currentTarget.reset();
    setRating(0);
    setError('');
    ref.current.close();
    notify('Đã lưu đánh giá thử trong tab này.');
  }

  return <>
    <Button className="mt-5" onClick={() => ref.current.showModal()}>Viết đánh giá</Button>
    <Modal dialogRef={ref} className="gl-modal review-editor" aria-label="Viết đánh giá">
      <form className="gl-form" onSubmit={submit}>
        <div className="gl-row">
          <h2>Viết đánh giá</h2>
          <button type="button" className="store-circle" aria-label="Đóng" onClick={() => ref.current.close()}>×</button>
        </div>
        <p>{product.name}</p>
        <fieldset>
          <legend>Đánh giá của bạn</legend>
          <div className="review-stars">
            {[1,2,3,4,5].map((value) => (
              <label key={value} data-on={value <= rating}>
                <input type="radio" name="rating" value={value} checked={rating === value}
                  onChange={() => { setRating(value); setError(''); }} aria-label={value + ' sao'} />
                <span aria-hidden="true">★</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>Nhận xét
          <textarea name="content" required maxLength={1000} rows={4} className="store-field"
            placeholder="Bạn thích điều gì ở sản phẩm này?" onChange={() => setError('')} />
        </label>
        <p className="gl-note">Đánh giá thử chỉ hiển thị trong tab này.</p>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" primary>Lưu đánh giá</Button>
      </form>
    </Modal>
  </>;
}
