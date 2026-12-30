import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../../lib/api';
import { track } from '../../lib/tracker';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Seo from '../../components/Seo';

export default function Barcode() {
  const navigate = useNavigate();
  const file = useRef(null);
  const reader = useRef(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function lookup(code) {
    if (!/^[0-9]{8,14}$/.test(code)) {
      setError('Mã vạch cần có từ 8 đến 14 chữ số.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { data } = await api.get('/products/barcode/' + code);
      if (!reader.current) return;
      track('barcode_scan', { productId: data.id });
      navigate('/san-pham/' + data.slug);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function scan(event) {
    const image = event.target.files[0];
    if (!image) return;
    event.target.value = '';
    setError('');
    setBusy(true);
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats: formats } = await import('html5-qrcode');
      if (!reader.current) return;
      const scanner = new Html5Qrcode(reader.current.id, {
        formatsToSupport: [formats.EAN_13, formats.EAN_8, formats.CODE_128, formats.UPC_A, formats.ITF],
        verbose: false,
      });
      const code = await scanner.scanFile(image, false);
      if (!reader.current) return;
      setValue(code);
      await lookup(code);
    } catch {
      setError('Chưa đọc được mã. Hãy chọn ảnh rõ hơn hoặc nhập số dưới mã vạch.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gl-split">
      <Seo title="Tra cứu mã vạch" />
      <div className="gl-visual"><img className="store-zoom" src="/storefront/routine.webp" alt="" /></div>
      <div className="gl-pane">
        <form className="gl-form" onSubmit={(e) => { e.preventDefault(); lookup(value.trim()); }}>
          <p className="gl-label">GlowLab · Tra cứu</p>
          <h1 className="store-heading">Quét mã vạch</h1>
          <p>Chọn ảnh chụp rõ toàn bộ mã vạch trên bao bì. Ảnh được đọc ngay trên thiết bị của bạn.</p>
          <input hidden type="file" accept="image/*" ref={file} onChange={scan} />
          <div ref={reader} id="barcode-reader" className="h-0 overflow-hidden" aria-hidden="true" />
          <Button disabled={busy} onClick={() => file.current.click()}>Chọn ảnh mã vạch</Button>
          <Field label="Hoặc nhập mã vạch" placeholder="8–14 chữ số" inputMode="numeric" maxLength={14}
            value={value} onChange={(e) => setValue(e.target.value)} />
          {error && <p role="alert">{error}</p>}
          <Button primary type="submit" disabled={busy}>{busy ? 'Đang tìm…' : 'Tìm sản phẩm ↗'}</Button>
        </form>
      </div>
    </section>
  );
}
