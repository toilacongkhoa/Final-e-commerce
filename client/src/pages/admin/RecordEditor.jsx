import { vnd } from '../../lib/format';
import { giftLabel } from '../../components/cart/GiftBag';
import { orderStatus, transitions } from './sections';

const numeric = ['money', 'number', 'percent', 'brands', 'categories', 'kols'];
const dateInput = (value) => new Date(+new Date(value) + 7 * 3600000).toISOString().slice(0, 19);

function EditorField({ field, row, options }) {
  const [key, label, type = 'text', settings = {}] = field;
  const { optional, labels, ...props } = settings;
  const value = row[key];
  if (type === 'tags') return (
    <fieldset className="admin-tags">
      <legend>{label}</legend>
      {Object.entries(labels).map(([id, text]) => <label key={id}>
        <input type="checkbox" name={key} value={id} defaultChecked={value?.includes(id)} />{text}
      </label>)}
    </fieldset>
  );
  const choices = typeof type === 'object' ? Object.entries(type) : options[type]?.map((item) => [item.id, item.name]);
  const isNumber = numeric.includes(type);
  const initial = type === 'datetime-local' && value ? dateInput(value)
    : type === 'percent' && value != null ? Number((value * 100).toFixed(4)) : value;
  return (
    <label>{label}{optional && ' (tùy chọn)'}
      {choices ? (
        <select name={key} defaultValue={initial ?? ''} required={!optional}>
          {optional && <option value="">Không chọn</option>}
          {choices.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
      ) : type === 'textarea' ? <textarea name={key} defaultValue={initial} rows={4} maxLength={5000} /> :
        <input name={key} required={!optional} defaultValue={initial ?? ''} type={isNumber ? 'number' : type}
          min={isNumber ? 0 : undefined} max={type === 'percent' ? 100 : isNumber ? 2147483647 : undefined}
          step={type === 'percent' ? .0001 : type === 'datetime-local' ? 1 : undefined}
          maxLength={120} pattern={type === 'text' ? '.*\\S.*' : undefined} {...props} />}
    </label>
  );
}

function payload(form, fields) {
  const data = new FormData(form);
  const values = {};
  for (const [key, , type] of fields) {
    const raw = data.get(key);
    if (type === 'tags') values[key] = data.getAll(key);
    else if (!raw) values[key] = type === 'textarea' ? '' : null;
    else if (type === 'percent') values[key] = Number(raw) / 100;
    else if (numeric.includes(type)) values[key] = Number(raw);
    else if (type === 'datetime-local') values[key] = raw + '+07:00';
    else values[key] = type === 'password' ? raw : raw.trim();
  }
  return values;
}

export function RecordEditor({ config, staff, row, options = {}, save, close, pending, error }) {
  const fields = config.editor(row, staff);
  function submit(event) {
    event.preventDefault();
    const values = payload(event.currentTarget, fields);
    if (config.path === 'products' && !row.id) {
      const { sku, barcode, ...product } = values;
      save({ sku, barcode, product });
    } else save(values);
  }
  return (
    <form onSubmit={submit}>
      <h2>{row.id ? 'Chỉnh sửa' : 'Thêm mới'} · {config.title}</h2>
      {row.sku && <p>{row.sku} · {row.barcode}</p>}
      {fields.map((field) => <EditorField key={field[0]} {...{ field, row, options }} />)}
      {error && <p role="alert">{error}</p>}
      <footer><button type="button" disabled={pending} onClick={close}>Hủy</button>
        <button className="admin-primary" disabled={pending} type="submit">{pending ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
      </footer>
    </form>
  );
}

export function OrderEditor({ row, save, close, pending, error }) {
  const allowed = transitions(row);
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      save({ status: new FormData(event.currentTarget).get('status') });
    }}>
      <h2>{row.code}</h2>
      <p>{row.receiverName} · {row.phone}</p>
      <p>{row.addressLine}, {row.province}</p>
      {row.giftBag && <p>{giftLabel(row.giftBag)}</p>}
      <p>{row.paymentMethod} · {orderStatus[row.status]} · {row.utmSource || 'Trực tiếp'}</p>
      <div className="admin-lines">
        {row.items.map((item, i) => <div key={i}><span>{item.qty} × {item.productName ?? item.product.name}</span>
          <strong>{vnd(item.unitPrice * item.qty)}</strong></div>)}
        <div>Tạm tính<strong>{vnd(row.subtotal)}</strong></div>
        <div>Giảm giá {row.voucher?.code}<strong>−{vnd(row.discount)}</strong></div>
        <div>Phí vận chuyển<strong>{vnd(row.shippingFee)}</strong></div>
        <div>Tổng cộng<strong>{vnd(row.total)}</strong></div>
      </div>
      {allowed.length > 0 && <label>Chuyển trạng thái
        <select name="status" required defaultValue="">
          <option value="" disabled>Chọn trạng thái mới</option>
          {allowed.map((s) => <option key={s} value={s}>{orderStatus[s]}</option>)}
        </select>
      </label>}
      {row.paymentMethod === 'COD' && allowed.includes('COMPLETED') && <p>Hoàn thành đơn COD sẽ ghi nhận đã thu tiền.</p>}
      {error && <p role="alert">{error}</p>}
      <footer><button type="button" disabled={pending} onClick={close}>Đóng</button>
        {allowed.length > 0 && <button type="submit" disabled={pending} className="admin-primary">Cập nhật đơn</button>}
      </footer>
    </form>
  );
}
