// TODO(SV2, tuần 3): các trang CRUD quản trị. Tách mỗi section thành file riêng khi bắt đầu làm.
import { useParams } from 'react-router-dom';

export default function AdminPlaceholder() {
  const { section } = useParams();
  return <div className="card p-6"><h1 className="text-xl font-semibold capitalize">{section.replace('-', ' ')}</h1><p className="mt-2 text-gray-500">Đang xây dựng (SV2, tuần 3).</p></div>;
}
