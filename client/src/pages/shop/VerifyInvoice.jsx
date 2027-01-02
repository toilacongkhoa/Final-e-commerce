import { useQuery } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { vnd } from '../../lib/format';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';

export default function VerifyInvoice() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const key = params.get('key');
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['verify', code, key], retry: false, staleTime: 0,
    queryFn: async () => (await api.get('/verify/' + encodeURIComponent(code), { params: { key } })).data,
  });
  const invalid = error?.response?.status === 404;
  return <section className="gl-flow gl-columns">
    <Seo title="Xác thực hóa đơn" />
    <div className="gl-form">
      <p className="gl-label">GlowLab · Xác thực hóa đơn</p>
      <h1 className="store-heading">{isPending ? 'Đang đối chiếu…' : isError ? 'Chưa xác thực được' : 'Hóa đơn hợp lệ'}</h1>
      {isError && <p role="alert">{invalid ? 'Kiểm tra lại đường dẫn hoặc quét mã QR trên bản gốc.' :
        'Chưa kết nối được với cửa hàng.'}</p>}
      {isError && !invalid && <Button onClick={() => refetch()}>Thử lại</Button>}
      {data && <p>Đối chiếu mã đơn, thời gian và số tiền với bản PDF. Chứng từ mô phỏng của đồ án GlowLab không có giá trị thuế.</p>}
      <Button to="/san-pham">Về cửa hàng ↗</Button>
    </div>
    {data && <div className="gl-box gl-summary">
      <h2>Đã thanh toán</h2>
      <dl>
        <div className="gl-row"><dt>Mã đơn</dt><dd>{data.code}</dd></div>
        <div className="gl-row"><dt>Ngày thu tiền</dt><dd>{new Date(data.paidAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</dd></div>
        <div className="gl-row"><dt>Trạng thái</dt><dd>{{ PAID: 'Đang chuẩn bị', SHIPPING: 'Đang giao', COMPLETED: 'Đã giao' }[data.status]}</dd></div>
        <div className="gl-row gl-total"><dt>Tổng cộng</dt><dd>{vnd(data.total)}</dd></div>
      </dl>
    </div>}
  </section>;
}
