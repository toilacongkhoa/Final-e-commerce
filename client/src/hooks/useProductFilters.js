import { useParams, useSearchParams } from 'react-router-dom';
import { CONCERN_LABEL, SKIN_LABEL } from '../lib/format';
import { SORT_LABELS } from '../lib/catalog';

export default function useProductFilters() {
  const { category } = useParams();
  const [params, setParams] = useSearchParams();
  const query = params.get('q')?.trim().slice(0, 100) || undefined;
  const skin = params.get('skin');
  const concern = params.get('concern');
  const sort = params.get('sort');
  const page = Number(params.get('page'));
  const filters = {
    category,
    q: query,
    skin: Object.hasOwn(SKIN_LABEL, skin) ? skin : undefined,
    concern: Object.hasOwn(CONCERN_LABEL, concern) ? concern : undefined,
    sort: Object.hasOwn(SORT_LABELS, sort) ? sort : 'newest',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    limit: 27,
  };

  function updateFilter(key, value) {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { state: { showResults: key } });
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    for (const key of ['page', 'skin', 'concern']) next.delete(key);
    setParams(next, { state: { showResults: 'clear' } });
  }

  return { filters, updateFilter, clearFilters };
}
