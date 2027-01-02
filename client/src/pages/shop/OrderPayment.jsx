import { useMutation } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import Button from '../../components/ui/Button';

async function download(ref) {
  const { data } = await api.get('/orders/' + encodeURIComponent(ref) + '/invoice.pdf', { responseType: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = ref + '.pdf';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export default function OrderPayment({ order }) {
  const invoice = useMutation({ mutationFn: () => download(order.ref) });
  const resume = useMutation({
    mutationFn: () => api.post('/payments/vnpay/create', { orderCode: order.ref }),
    onSuccess: ({ data }) => window.location.assign(data.url),
  });
  if (order.cancelled || order.status === 'REFUNDED') return null;
  if (order.paidAt) return <div>
    <Button primary disabled={invoice.isPending} onClick={() => invoice.mutate()}>
      {invoice.isPending ? 'Đang tải…' : 'Tải hóa đơn PDF + QR ↓'}
    </Button>
    {invoice.isError && <p role="alert">Không tải được hóa đơn. Hãy thử lại.</p>}
  </div>;
  if (order.paymentMethod !== 'VNPAY') return <p className="gl-note">Hóa đơn PDF sẽ có sau khi thu tiền.</p>;
  return <div>
    <p className="gl-note">Liên kết có hiệu lực 15 phút từ lúc tạo đơn. Nếu bạn vừa thanh toán, hãy chờ cập nhật.</p>
    <Button primary disabled={resume.isPending} onClick={() => resume.mutate()}>Tiếp tục với VNPay</Button>
    {resume.isError && <p role="alert">{errorMessage(resume.error)}</p>}
  </div>;
}
