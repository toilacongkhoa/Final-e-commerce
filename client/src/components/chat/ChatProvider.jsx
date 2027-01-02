import { createContext, useState } from 'react';
import { api, errorMessage } from '../../lib/api';
import { getSessionId, track } from '../../lib/tracker';

export const ChatContext = createContext(null);

// Giữ cả lượt đang chờ khi khách đóng hộp thoại hoặc chuyển trang trong cửa hàng.
export default function ChatProvider({ children }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [criteria, setCriteria] = useState();
  const [pending, setPending] = useState(false);

  async function ask(text) {
    if (!text.trim() || pending) return;
    const message = text.trim();
    setQuestion('');
    setMessages((list) => [...list, { text: message, customer: true }]);
    setPending(true);
    try {
      const history = messages.filter(m => !m.failed).slice(-6).map(m => ({
        role: m.customer ? 'user' : 'assistant', text: m.text, productIds: m.products?.map(p => p.id),
      }));
      const { data } = await api.post('/chat', {
        question: message, sessionId: getSessionId(), history, previousCriteria: criteria,
      });
      setCriteria(data.criteria);
      setMessages(list => [...list, {
        text: data.answer, products: data.products, source: data.source, traceId: data.traceId, steps: data.steps,
      }].slice(-20));
      track('chat_message', { source: data.source, suggestions: data.products.length });
    } catch (err) {
      setMessages(list => [...list, { text: errorMessage(err), failed: true, traceId: err.response?.headers?.['x-chat-trace-id'] }]);
      setQuestion(current => current || message);
    } finally {
      setPending(false);
    }
  }

  function clear() {
    setMessages([]);
    setCriteria(undefined);
    setQuestion('');
  }

  return (
    <ChatContext.Provider value={{ question, setQuestion, messages, criteria, pending, ask, clear }}>
      {children}
    </ChatContext.Provider>
  );
}
