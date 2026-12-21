// TODO(SV2, tuần 2): danh sách đơn hàng của tôi (GET /api/orders/me), tải hóa đơn PDF, điểm thành viên.
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { SKIN_LABEL } from '../../lib/format';
import Seo from '../../components/Seo';

export default function Account() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/dang-nhap" replace />;
  return (
    <div className="card space-y-2 p-6">
      <Seo title="Tài khoản" />
      <h1 className="text-xl font-semibold">{user.fullName}</h1>
      <p className="text-sm text-gray-600">{user.email}</p>
      <p className="text-sm">Loại da: {user.skinType ? SKIN_LABEL[user.skinType] : 'chưa làm Skin Quiz'}</p>
    </div>
  );
}
