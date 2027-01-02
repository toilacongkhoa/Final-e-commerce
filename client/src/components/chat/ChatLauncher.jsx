import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import AdviceChat from './AdviceChat';

export default function ChatLauncher() {
  const { pathname, key } = useLocation();
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const inline = ['/gio-hang', '/thanh-toan', '/skin-quiz'].includes(pathname);

  useEffect(() => {
    dialog.current?.close();
    setOpen(false);
  }, [key]);

  useLayoutEffect(() => {
    if (!open || !dialog.current) return;
    dialog.current.showModal();
    dialog.current.querySelector('textarea').focus({ preventScroll: true });
  }, [open]);

  if (pathname === '/tu-van') return null;
  return (
    <>
      <Button primary className="advice-launcher" data-inline={inline} aria-haspopup="dialog"
        aria-expanded={open} aria-controls="advice-dialog" onClick={() => setOpen(true)}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M21 11.5a9 8.5 0 0 1-9 8.5c-1.3 0-2.6-.25-3.7-.73L3 21l1.48-4.85A8 8 0 0 1 3 11.5a9 8.5 0 0 1 18 0Z"
            stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8 11.5h.01m3.99 0h.01m3.99 0h.01" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
        Tư vấn mỹ phẩm
      </Button>
      <Modal dialogRef={dialog} id="advice-dialog" className="gl-modal advice-dialog"
        aria-labelledby="advice-title" onClose={() => setOpen(false)}>
        {open && <AdviceChat onClose={() => dialog.current.close()} />}
      </Modal>
    </>
  );
}
