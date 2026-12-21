import { Link } from 'react-router-dom';
import Seo from '../../components/Seo';

export default function NotFound() {
  return <div className="py-16 text-center"><Seo title="Không tìm thấy trang" /><h1 className="mb-4 text-2xl font-semibold">Không tìm thấy trang</h1><Link to="/" className="btn-primary">Về trang chủ</Link></div>;
}
