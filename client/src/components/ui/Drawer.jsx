import { useId } from 'react';
import Modal from './Modal';
import './Drawer.css';

export default function Drawer({ dialogRef, title, closeLabel, children, ...props }) {
  const titleId = useId();

  return (
    <Modal {...props} dialogRef={dialogRef} className="store-drawer" aria-labelledby={titleId}>
      <div className="flex min-h-full flex-col p-[26px] max-[601px]:px-[14px] max-[601px]:py-[18px]">
        <div className="store-section-heading">
          <h2 className="store-heading" id={titleId}>{title}</h2>
          <button type="button" className="store-circle" aria-label={closeLabel} onClick={() => dialogRef.current.close()}>
            ×
          </button>
        </div>
        {children}
      </div>
    </Modal>
  );
}
