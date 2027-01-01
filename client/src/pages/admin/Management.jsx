import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sections } from './sections';
import { OrderEditor, RecordEditor } from './RecordEditor';
import { api, errorMessage } from '../../lib/api';
import { productImage } from '../../lib/catalog';
import { vnd } from '../../lib/format';
import { useAuth } from '../../store/auth';
import { confirmAction, notify } from '../../store/feedback';
import Modal from '../../components/ui/Modal';
import Seo from '../../components/Seo';
import NotFound from '../shop/NotFound';

const time = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

function Value({ row, field: [key, , type] }) {
  const value = key.split('.').reduce((item, field) => item?.[field], row);
  if (typeof type === 'function') return type(row) || '—';
  if (value == null) return '—';
  if (key === 'name' && row.sku) return <span className="admin-product"><img src={productImage(row).url} alt="" />
    <span>{value}<small>{row.sku}</small></span></span>;
  if (key === 'status' || key === 'role') {
    const tone = ['CANCELLED', 'REFUNDED', 'FAILED', 'HIDDEN'].includes(value) ? 'red' : value === 'PENDING' ? 'gold' : 'green';
    return <span className="admin-badge" data-tone={tone}>{type[value] ?? value}</span>;
  }
  if (key === 'stock' && !value) return <span className="admin-badge" data-tone="red">Hết hàng</span>;
  if (type === 'money') return <span>{vnd(value)}{key === 'price' && row.salePrice && <small>Ưu đãi {vnd(row.salePrice)}</small>}</span>;
  if (type === 'percent') return value.toLocaleString('vi-VN', { style: 'percent', maximumFractionDigits: 4 });
  if (type === 'time') return time.format(new Date(value));
  return (typeof type === 'object' && type?.[value]) || value;
}

function message(error) {
  const details = error.response?.data?.details;
  return details?.formErrors?.[0] ?? Object.values(details?.fieldErrors ?? {}).flat()[0] ?? errorMessage(error);
}

const initial = { q: '', filter: '', sort: '', page: 1 };

function Grid({ config }) {
  const { title, path, columns, filter: [filterLabel, choices] } = config;
  const user = useAuth((state) => state.user);
  const staff = user.role === 'STAFF';
  const editable = path !== 'audit-logs' && (!staff || ['products', 'orders'].includes(path));
  const { state } = useLocation();
  const auditQuery = path === 'audit-logs' && typeof state?.auditQuery === 'string' ? state.auditQuery : '';
  const [search, setSearch] = useState(auditQuery);
  const [criteria, setCriteria] = useState(() => ({ ...initial, q: auditQuery }));
  const { filter, sort, page } = criteria;
  const [active, setActive] = useState(null);
  const dialog = useRef(null);
  const client = useQueryClient();
  const url = '/admin/' + path;
  const source = useQuery({
    queryKey: ['admin', user.id, path, criteria],
    queryFn: ({ signal }) => {
      const [field, direction] = sort.split(':');
      return api.get(url, { params: { ...criteria, sort: field, direction }, signal }).then((r) => r.data);
    },
    staleTime: 0,
  });
  const { items = [], total = 0, pageSize = 10, options } = source.data ?? {};
  const pages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (search.trim() === criteria.q) return;
    const timer = setTimeout(() => setCriteria((prev) => ({ ...prev, page: 1, q: search.trim() })), 260);
    return () => clearTimeout(timer);
  }, [search, criteria.q]);

  useEffect(() => {
    if (source.data && page > pages) setCriteria((prev) => ({ ...prev, page: pages }));
  }, [source.data, page, pages]);

  useEffect(() => {
    if (active) dialog.current.showModal();
  }, [active]);

  const write = useMutation({
    mutationFn: ({ id, data, remove }) => api.request({
      url: id ? url + '/' + id : url, method: remove ? 'delete' : id ? 'patch' : 'post', data,
    }),
    onSuccess: (_, { id, remove }) => {
      if (!id) { setSearch(''); setCriteria(initial); }
      dialog.current?.close();
      const keys = ['admin', 'dashboard'];
      if (path === 'products') keys.push('products', 'product', 'routine', 'favorites');
      keys.forEach((key) => client.invalidateQueries({ queryKey: [key] }));
      notify(remove ? 'Đã xóa bản ghi.' : 'Đã lưu thay đổi.');
    },
    onError: (error, { remove }) => { if (remove) notify(message(error)); },
  });

  function remove(row) {
    const label = row.name ?? row.email ?? row.code;
    confirmAction('Xóa bản ghi này?', 'Thao tác này sẽ xóa ' + label + ' khỏi cơ sở dữ liệu.', 'Xóa',
      () => write.mutate({ id: row.id, remove: true }));
  }

  function changePage(next) {
    setCriteria({ ...criteria, page: next });
    document.querySelector('.admin-tools').scrollIntoView({ block: 'start' });
  }

  const Editor = path === 'orders' ? OrderEditor : RecordEditor;
  return (
    <section className="admin-grid">
      <Seo title={title + ' · Quản trị'} />
      <header><h1>{title}</h1>
        {editable && config.create && !staff && <button className="admin-primary" disabled={!source.data || write.isPending}
          onClick={() => { write.reset(); setActive({}); }}>＋ Thêm mới</button>}
      </header>
      {path === 'audit-logs' && <p>Đăng nhập, thao tác quản trị và thanh toán thất bại · Giờ Việt Nam</p>}
      {path === 'products' && <p>{staff ? 'Bạn có thể cập nhật số lượng tồn kho.' : 'Chọn trạng thái Đã ẩn để ngừng bán và giữ lịch sử đơn hàng.'}</p>}
      {path === 'kols' && <p>Gắn mã giảm giá cho đối tác tại trang Voucher.</p>}
      <div className="admin-tools">
        <input type="search" aria-label="Tìm trong bảng" maxLength={120} placeholder={config.search}
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={filter} aria-label={filterLabel} onChange={(e) => setCriteria({ ...criteria, filter: e.target.value, page: 1 })}>
          <option value="">Mọi {filterLabel.toLowerCase()}</option>
          {Object.entries(choices).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select value={sort} aria-label="Sắp xếp" onChange={(e) => setCriteria({ ...criteria, sort: e.target.value, page: 1 })}>
          <option value="">Sắp xếp</option>
          {columns.filter((field) => !field[3]?.noSort).map(([key, label]) => (
            <optgroup key={key} label={label}>
              <option value={key + ':asc'}>{label} ↑</option>
              <option value={key + ':desc'}>{label} ↓</option>
            </optgroup>
          ))}
        </select>
        <button disabled={source.isFetching} onClick={() => source.refetch()}>↻ Làm mới</button>
        <span role="status">{source.isFetching ? 'Đang tải…' : total.toLocaleString('vi-VN') + ' kết quả'}</span>
      </div>
      {source.isError ? <button onClick={() => source.refetch()}>Không tải được dữ liệu · Thử lại</button> :
        <div className="admin-table">
          <table>
            <thead><tr>{columns.map(([key, name]) => <th key={key}>{name}</th>)}{editable && <th>Thao tác</th>}</tr></thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  {columns.map((field) => <td data-label={field[1]} key={field[0]}><Value row={row} field={field} /></td>)}
                  {editable && <td className="admin-actions">
                    {path === 'users' && row.id === user.id ? 'Bạn' : <>
                      <button disabled={write.isPending} onClick={() => { write.reset(); setActive(row); }}>
                        {path === 'orders' ? 'Chi tiết' : 'Sửa'}
                      </button>
                      {config.remove && <button disabled={write.isPending} className="admin-delete" onClick={() => remove(row)}>Xóa</button>}
                    </>}
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <p>{source.isPending ? 'Đang tải…' : 'Không tìm thấy dữ liệu.'}</p>}
        </div>}
      <footer>
        <button disabled={page <= 1 || source.isFetching} onClick={() => changePage(page - 1)}>← Trước</button>
        <span>{source.data ? page + ' / ' + pages : '…'}</span>
        <button disabled={page >= pages || source.isFetching} onClick={() => changePage(page + 1)}>Sau →</button>
      </footer>
      <Modal dialogRef={dialog} className="admin-dialog" aria-label={title} onClose={() => setActive(null)}>
        {active && <Editor {...{ config, staff, options }} row={active} pending={write.isPending}
          save={(data) => write.mutate({ id: active.id, data })} close={() => dialog.current.close()}
          error={write.error && message(write.error)} />}
      </Modal>
    </section>
  );
}

export default function Management() {
  const { section } = useParams();
  return Object.hasOwn(sections, section) ? <Grid key={section} config={sections[section]} /> : <NotFound />;
}
