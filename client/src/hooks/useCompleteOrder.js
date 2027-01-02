import { useNavigate, useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useCart } from '../store/cart';

export default function useCompleteOrder() {
  const { drafts } = useOutletContext();
  const navigate = useNavigate();
  const cache = useQueryClient();
  return ({ code, url }) => {
    for (const key of ['shipping', 'voucher', 'method']) delete drafts[key];
    useCart.setState({ items: [], giftBag: null, removed: null, revision: null });
    for (const key of ['orders', 'products', 'product', 'admin']) cache.invalidateQueries({ queryKey: [key] });
    if (url) window.location.assign(url);
    else navigate('/thanh-toan/ket-qua?ma=' + encodeURIComponent(code), { replace: true });
  };
}
