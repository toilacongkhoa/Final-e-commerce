import { CONCERN_LABEL, SKIN_LABEL } from '../../lib/format';
import { SORT_LABELS } from '../../lib/catalog';
import './ProductFilter.css';

export default function ProductFilter({ filters, updateFilter, clearFilters, total, compact, setCompact }) {
  return (
    <div tabIndex={-1} role="group" aria-label="Bộ lọc sản phẩm" className="store-catalog-toolbar flex items-center justify-between">
      <div className="store-catalog-filters flex items-center">
        <label>Sắp xếp
          <select className="store-field" value={filters.sort} onChange={(event) => updateFilter('sort', event.target.value)} aria-label="Sắp xếp">
            {Object.entries(SORT_LABELS).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
          </select>
        </label>
        <select className="store-field" value={filters.skin ?? ''} onChange={(event) => updateFilter('skin', event.target.value)} aria-label="Loại da">
          <option value="">Mọi loại da</option>
          {Object.entries(SKIN_LABEL).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
        </select>
        <select className="store-field" value={filters.concern ?? ''} onChange={(event) => updateFilter('concern', event.target.value)} aria-label="Vấn đề da">
          <option value="">Mọi vấn đề</option>
          {Object.entries(CONCERN_LABEL).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
        </select>
      </div>
      {(filters.skin || filters.concern) && (
        <button type="button" className="store-text-link" onClick={clearFilters}>Xóa bộ lọc</button>
      )}
      <div className="collection-view">
        <p aria-live="polite">{total != null && `${total} sản phẩm`}</p>
        <button type="button" aria-label="Lưới sản phẩm lớn" aria-pressed={!compact} onClick={() => setCompact(false)} />
        <button type="button" aria-label="Lưới sản phẩm nhỏ" aria-pressed={compact} onClick={() => setCompact(true)} />
      </div>
    </div>
  );
}
