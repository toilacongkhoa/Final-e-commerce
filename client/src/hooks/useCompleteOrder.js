import { useNavigate, useOutletContext } from 'react-router-dom';
import { useCart } from '../store/cart';
import { useAuth } from '../store/auth';
import { recordOrder } from '../lib/demoOrders';

export default function useCompleteOrder() {
  const { drafts } = useOutletContext();
  const navigate = useNavigate();
  const user = useAuth((state) => state.user);
  return (order) => {
    const cart = useCart.getState();
    if (!cart.items.length) return;
    const saved = recordOrder(user, order);
    for (const key of ['shipping', 'voucher', 'method', 'payment']) delete drafts[key];
    cart.clear();
    navigate('/thanh-toan/ket-qua?ma=' + saved.ref, { replace: true });
  };
}
