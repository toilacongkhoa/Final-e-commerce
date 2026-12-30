import { useEffect, useRef, useState } from 'react';
import useShopDraft from '../../hooks/useShopDraft';
import { Link } from 'react-router-dom';
import { productImage, SHOP_CATEGORIES } from '../../lib/catalog';
import { SKIN_LABEL, vnd } from '../../lib/format';
import { getProducts } from '../../services/product.service';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import './Advice.css';

const examples = ['Serum cho da dầu', 'Kem dưỡng cho da khô', 'Son môi'];
const concerns = { acne: 'mụn', dark_spot: 'thâm', aging: 'lão hóa', pores: 'lỗ chân lông', dullness: 'xỉn', dehydration: 'thiếu nước' };
const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

async function suggest(text) {
  const phrase = normalize(text);
  const match = (labels) => Object.keys(labels).find((key) => phrase.includes(normalize(labels[key])));
  const skin = match(SKIN_LABEL);
  const concern = match(concerns);
  const category = SHOP_CATEGORIES.find((c) => phrase.includes(normalize(c.name)))?.slug;
  const q = !category && !skin && !concern ? text.slice(0, 100) : undefined;
  const result = await getProducts({ category, concern, skin, q, limit: 8, sort: 'rating' });
  return result.items.filter((p) => p.stock).slice(0, 3);
}

export default function Advice() {
  const [question, setQuestion] = useShopDraft('question', '');
  const [messages, setMessages] = useShopDraft('messages', []);
  const [pending, setPending] = useState(false);
  const history = useRef(null);

  useEffect(() => {
    history.current.scrollTop = history.current.scrollHeight;
  }, [messages]);

  async function ask(text) {
    if (!text.trim() || pending) return;
    setQuestion('');
    setMessages((list) => [...list, { text, customer: true }]);
    setPending(true);
    try {
      const products = await suggest(text.trim());
      const answer = products.length ? 'Bạn có thể xem các sản phẩm sau.' : 'Chưa tìm thấy sản phẩm khớp. Thử tên danh mục hoặc loại da nhé.';
      setMessages((list) => [...list, { text: answer, products }]);
    } catch {
      setMessages((list) => [...list, { text: 'Chưa kết nối được với cửa hàng. Vui lòng thử lại.' }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="gl-split gl-advice">
      <Seo title="Tư vấn sản phẩm" />
      <div className="gl-visual"><img src="/storefront/edit-glow.webp" alt="" /></div>
      <div className="gl-pane">
        <div className="gl-form">
          <div className="gl-row">
            <p className="gl-label">GlowLab · Tìm theo từ khóa</p>
            {messages.length > 0 && <button className="store-text-link" disabled={pending}
              onClick={() => { setMessages([]); setQuestion(''); }}>Xóa trò chuyện</button>}
          </div>
          <h1 className="store-heading">Bạn cần tìm gì?</h1>
          <div className="gl-chat" role="log" ref={history}>
            <p>Nhập tên sản phẩm, loại da hoặc điều bạn quan tâm. Nếu chưa biết loại da, bạn có thể <Link to="/skin-quiz" className="store-text-link">làm Skin Quiz</Link>.</p>
            {messages.map((message, index) => (
              <div key={index} data-customer={message.customer}>
                <p>{message.text}</p>
                {message.products?.map((p) => (
                  <Link key={p.id} className="gl-line" to={'/san-pham/' + p.slug}>
                    <img src={productImage(p).url} alt="" /><span>{p.name}<small>{vnd(p.salePrice ?? p.price)}</small></span>↗
                  </Link>
                ))}
              </div>
            ))}
            {pending && <p>Đang tìm…</p>}
          </div>
          <div className="gl-prompts">
            {examples.map((item) => <Button key={item} disabled={pending} onClick={() => ask(item)}>{item}</Button>)}
          </div>
          <form className="gl-row" onSubmit={(e) => { e.preventDefault(); ask(question); }}>
            <input className="store-field flex-1" aria-label="Câu hỏi" placeholder="Nhập câu hỏi…" maxLength={100}
              value={question} onChange={(e) => setQuestion(e.target.value)} />
            <Button primary type="submit" disabled={pending || !question.trim()}>Gửi ↑</Button>
          </form>
        </div>
      </div>
    </section>
  );
}
