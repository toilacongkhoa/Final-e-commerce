import { useContext, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { productImage } from '../../lib/catalog';
import { vnd } from '../../lib/format';
import Button from '../ui/Button';
import { ChatContext } from './ChatProvider';
import './AdviceChat.css';

const examples = ['Serum cho da dầu', 'Kem dưỡng cho da khô', 'Son môi'];
const budgets = ['Dưới 300k', 'Tối đa 500k', 'Không giới hạn'];

export default function AdviceChat({ onClose }) {
  const { question, setQuestion, messages, criteria, pending, ask, clear } = useContext(ChatContext);
  const history = useRef(null);
  const input = useRef(null);
  const prompts = criteria && !criteria.budgetKnown ? budgets : examples;

  useEffect(() => {
    const log = history.current;
    const last = log.lastElementChild;
    if (last) log.scrollTop = last.offsetTop;
  }, [messages, pending]);

  function submit(event) {
    event.preventDefault();
    ask(question);
    input.current.focus({ preventScroll: true });
  }

  function sendOnEnter(event) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!pending && !event.repeat) event.currentTarget.form.requestSubmit();
  }

  return (
    <div className="gl-form advice-chat">
      <div className="gl-row advice-heading">
        {onClose ? <h2 id="advice-title">Tư vấn mỹ phẩm</h2> : <h1 className="store-heading">Tư vấn mỹ phẩm</h1>}
        <div className="gl-row advice-actions">
          {messages.length > 0 && <button type="button" className="store-text-link" disabled={pending}
            onClick={() => { clear(); input.current.focus(); }}>Xóa trò chuyện</button>}
          {onClose && <button type="button" className="store-circle" aria-label="Đóng tư vấn" onClick={onClose}>×</button>}
        </div>
      </div>
      <div className="gl-chat" role="log" aria-label="Hội thoại tư vấn" aria-busy={pending} ref={history}>
        <div className="advice-welcome">
          <p>Bạn cần tìm gì và muốn chi khoảng bao nhiêu?</p>
          <p>Chưa rõ loại da? <Link to="/skin-quiz" className="store-text-link">Làm Skin Quiz ↗</Link></p>
        </div>
        {messages.map((message, index) => (
          <div key={index} data-customer={message.customer}>
            <p>{message.text}</p>
            {message.products?.map(p => (
              <Link key={p.id} className="gl-line" to={'/san-pham/' + p.slug}>
                <img src={productImage(p).url} alt="" />
                <span>{p.name}<small>{p.brand.name} · {vnd(p.salePrice ?? p.price)}</small>
                  {p.reason && <small>{p.reason}</small>}</span>↗
              </Link>
            ))}
          </div>
        ))}
        {pending && <p role="status">Đang tư vấn…</p>}
      </div>
      <div className="gl-prompts">
        {prompts.map(item => <Button key={item} disabled={pending} onClick={() => ask(item)}>{item}</Button>)}
      </div>
      <form className="advice-compose" onSubmit={submit}>
        <textarea ref={input} className="store-field" aria-label="Câu hỏi của bạn" rows={2}
          enterKeyHint="send" placeholder="Ví dụ: Serum da dầu dưới 500k" maxLength={500}
          value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={sendOnEnter} />
        <Button primary type="submit" disabled={pending || !question.trim()}>Gửi ↑</Button>
      </form>
    </div>
  );
}
