import { useEffect } from 'react';
import { useAuth } from '../store/auth';
import { useCart } from '../store/cart';
import { api, errorMessage } from '../lib/api';
import { getSessionId } from '../lib/tracker';
import { cartLines, productLine } from '../services/order.service';

function mergeItems(guest, saved) {
  const result = [...guest];
  for (const line of saved) {
    const index = result.findIndex(item => item.id === line.id);
    if (index < 0) result.push(line);
    else result[index] = { ...line, qty: result[index].qty + line.qty };
  }
  return result;
}

export default function useCartSync() {
  const { ready, user } = useAuth();
  const id = user?.id;
  useEffect(() => {
    if (!ready) return;
    const { getState, setState } = useCart;
    if (getState().owner && getState().owner !== id) {
      setState({ owner: null, items: [], giftBag: null, revision: null, removed: null, syncError: '', syncing: false });
    }
    if (!id) return;

    const controller = new AbortController();
    const { signal } = controller;
    let unsubscribe;
    let saving = false;

    // Gộp thay đổi liên tiếp và luôn gửi kèm phiên bản server đã xác nhận.
    async function save() {
      if (saving || signal.aborted) return;
      saving = true;
      setState({ syncing: true, syncError: '' });
      try {
        while (!signal.aborted) {
          const { items, giftBag, revision } = getState();
          const { data } = await api.put('/cart', {
            sessionId: getSessionId(), revision, items: cartLines(items), giftBag,
          }, { signal });
          if (signal.aborted) return;
          setState({ revision: data.revision });
          if (items === getState().items && giftBag === getState().giftBag) break;
        }
      } catch (err) {
        if (!signal.aborted) setState({ syncError: errorMessage(err) });
      } finally {
        saving = false;
        if (!signal.aborted) setState({ syncing: false });
      }
    }

    setState({ syncing: true });
    api.get('/cart', { signal }).then(({ data }) => {
      if (signal.aborted) return;
      const guest = getState();
      const saved = data.items.map(({ product, qty }) => productLine(product, qty));
      const merge = !guest.owner && guest.items.length > 0;
      setState({ owner: id, revision: data.revision, items: merge ? mergeItems(guest.items, saved) : saved,
        giftBag: merge ? guest.giftBag ?? data.giftBag : data.giftBag, removed: null, syncing: merge, syncError: '' });
      unsubscribe = useCart.subscribe((state, prev) => {
        if (state.items === prev.items && state.giftBag === prev.giftBag) return;
        if (!state.items.length && !state.revision && !saving) return;
        save();
      });
      if (merge) save();
    }).catch(err => {
      if (!signal.aborted) setState({ syncing: false, syncError: errorMessage(err) });
    });
    return () => { controller.abort(); unsubscribe?.(); };
  }, [id, ready]);
}
