import Modal from '../ui/Modal';
import '../ui/Drawer.css';
import CartContents from './CartContents';

export default function CartDrawer({ dialogRef }) {
  return (
    <Modal dialogRef={dialogRef} className="store-drawer cart-drawer" aria-label="Giỏ hàng"
      onClose={(event) => {
        const dialog = event.currentTarget;
        dialog.querySelector('.cart-scroll').scrollTop = 0;
        dialog.querySelector('.cart-shell').scrollTop = 0;
      }}>
      <CartContents onNavigate={() => dialogRef.current.close()} />
    </Modal>
  );
}
