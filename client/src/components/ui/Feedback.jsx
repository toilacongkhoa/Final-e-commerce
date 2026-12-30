import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useFeedback } from '../../store/feedback';
import Modal from './Modal';
import './Feedback.css';

export default function Feedback() {
  const { notice, prompt } = useFeedback();
  const dialog = useRef(null);
  const { key } = useLocation();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => useFeedback.setState({ notice: null }), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (prompt) dialog.current.showModal();
  }, [prompt]);
  useEffect(() => { dialog.current.close(); }, [key]);
  return <>
    <div className="gl-notices" role="status" aria-live="polite">
      {notice && <div>{notice.message}
        <button aria-label="Đóng thông báo" onClick={() => useFeedback.setState({ notice: null })}>×</button>
      </div>}
    </div>
    <Modal dialogRef={dialog} className="gl-confirm" aria-labelledby="confirm-heading"
      onClose={() => useFeedback.setState({ prompt: null })}>
      {prompt && <form onSubmit={(event) => {
        event.preventDefault();
        dialog.current.close();
        prompt.accept();
      }}>
        <h2 id="confirm-heading">{prompt.title}</h2>
        <p>{prompt.detail}</p>
        <div>
          <button type="button" onClick={() => dialog.current.close()}>Quay lại</button>
          <button type="submit">{prompt.action}</button>
        </div>
      </form>}
    </Modal>
  </>;
}
