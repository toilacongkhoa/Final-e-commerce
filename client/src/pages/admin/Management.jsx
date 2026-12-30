import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { sections } from './sections';
import { vnd } from '../../lib/format';
import Modal from '../../components/ui/Modal';
import Seo from '../../components/Seo';
import NotFound from '../shop/NotFound';

function EditorField({ field, row }) {
  const [key, label, type] = field;
  const numeric = ['money', 'number', 'percent'].includes(type);
  return (
    <label>{label}
      {Array.isArray(type) ? (
        <select name={key} defaultValue={row[key]}>{type.map((value) => <option key={value}>{value}</option>)}</select>
      ) : (
        <input name={key} required defaultValue={row[key]} type={numeric ? 'number' : type ?? 'text'}
          min={numeric ? 0 : undefined} max={type === 'percent' ? 100 : undefined} maxLength={100} />
      )}
    </label>
  );
}

function Grid({ config, section }) {
  const { title, load, rows, fields, readOnly } = config;
  const source = useQuery({ queryKey: ['admin-preview', section], queryFn: load ?? (() => rows), initialData: rows });
  const storageKey = 'gl_preview_' + section;
  const [local, setLocal] = useState(() => JSON.parse(sessionStorage.getItem(storageKey) ?? 'null'));
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState(null);
  const dialog = useRef(null);
  const data = local ?? source.data ?? [];
  const filtered = data.filter((row) => fields.some(([key]) => String(row[key]).toLowerCase().includes(search.trim().toLowerCase())));
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);

  function open(row, remove = false) {
    setActive({ row, remove });
  }

  useEffect(() => {
    if (active) dialog.current.showModal();
  }, [active]);

  function save(event) {
    event.preventDefault();
    const { row, remove } = active;
    let next;
    if (remove) {
      next = data.filter((item) => item.id !== row.id);
    } else {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      for (const [key, , type] of fields) {
        values[key] = ['money', 'number', 'percent'].includes(type) ? Number(values[key]) : values[key].trim();
      }
      next = row.id == null
        ? [{ id: crypto.randomUUID(), ...values }, ...data]
        : data.map((item) => item.id === row.id ? { ...item, ...values } : item);
      if (row.id == null) { setPage(1); setSearch(''); }
    }
    sessionStorage.setItem(storageKey, JSON.stringify(next));
    setLocal(next);
    dialog.current.close();
  }

  return (
    <section className="admin-grid">
      <Seo title={title + ' · Quản trị'} />
      <header><h1>{title}</h1>
        {!readOnly && <button className="admin-primary" disabled={!source.data && !local} onClick={() => open({})}>＋ Thêm mới</button>}
      </header>
      <p>Bản demo · {readOnly ? 'Dữ liệu minh họa.' : 'Thay đổi chỉ lưu trong tab này, không cập nhật cửa hàng.'}</p>
      <div className="admin-tools">
        <input type="search" aria-label="Tìm trong bảng" placeholder="Tìm kiếm…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <span>{filtered.length} kết quả</span>
      </div>
      {source.isError && !local ? <button onClick={() => source.refetch()}>Tải lại dữ liệu</button> :
        <div className="admin-table">
          <table>
            <thead><tr>{fields.map(([key, name]) => <th key={key}>{name}</th>)}{!readOnly && <th>Thao tác</th>}</tr></thead>
            <tbody>
              {filtered.slice((current - 1) * 10, current * 10).map((row) => (
                <tr key={row.id}>
                  {fields.map(([key, label, type]) => <td data-label={label} key={key}>{type === 'money' ? vnd(row[key]) : row[key]}</td>)}
                  {!readOnly && <td className="admin-actions"><button onClick={() => open(row)}>Sửa</button><button onClick={() => open(row, true)}>Xóa</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && <p>{source.isPending ? 'Đang tải…' : 'Không tìm thấy dữ liệu.'}</p>}
        </div>}
      <footer>
        <button disabled={current === 1} onClick={() => setPage(current - 1)}>← Trước</button>
        <span>{current} / {pages}</span>
        <button disabled={current === pages} onClick={() => setPage(current + 1)}>Sau →</button>
      </footer>
      <Modal dialogRef={dialog} className="admin-dialog" aria-label={title} onClose={() => setActive(null)}>
        {active && <form key={String(active.row.id) + active.remove} onSubmit={save}>
          <h2>{active.remove ? 'Xóa khỏi bản demo?' : active.row.id == null ? 'Thêm mới' : 'Chỉnh sửa'}</h2>
          {active.remove ? <p>{active.row.name}</p> : fields.map((field) => <EditorField key={field[0]} field={field} row={active.row} />)}
          <footer><button type="button" onClick={() => dialog.current.close()}>Hủy</button>
            <button className="admin-primary" type="submit">{active.remove ? 'Xóa' : 'Lưu bản thử'}</button>
          </footer>
        </form>}
      </Modal>
    </section>
  );
}

export default function Management() {
  const { section } = useParams();
  return Object.hasOwn(sections, section) ? <Grid key={section} config={sections[section]} section={section} /> : <NotFound />;
}
