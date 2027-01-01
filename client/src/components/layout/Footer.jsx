import { Link } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import Button from '../ui/Button';
import './Footer.css';

function InfoLinks() {
  return <nav className="store-info-links" aria-label="Hỗ trợ">
    <Link to="/gioi-thieu">Về GlowLab</Link>
    <Link to="/faq">Câu hỏi thường gặp</Link>
    <Link to="/chinh-sach">Chính sách</Link>
    <Link to="/yeu-thich">Yêu thích</Link>
  </nav>;
}

function CollectionFooter({ user }) {
  return (
    <footer className="store-wrap collection-footer">
      <div className="store-footer-wordmark">
        <Link to="/" className="store-logo store-zoom" aria-label="GlowLab, trang chủ">glowlab<span>.</span></Link>
      </div>
      <div className="collection-footer-links">
        <section>
          <h2>Khám phá làn da</h2>
          <p>Tìm sản phẩm phù hợp với thói quen chăm sóc da của bạn.</p>
          <Button to="/skin-quiz">Làm Skin Quiz ↗</Button>
        </section>
        <nav aria-label="Cửa hàng">
          <h2>Cửa hàng</h2>
          <Link to="/san-pham">Tất cả sản phẩm</Link>
          <Link to="/danh-muc/cham-soc-da-mat">Chăm sóc da</Link>
          <Link to="/danh-muc/trang-diem">Trang điểm</Link>
          <Link to="/tra-cuu">Quét mã vạch</Link>
        </nav>
        <nav aria-label="Chăm sóc da">
          <h2>Chăm sóc da</h2>
          <Link to="/danh-muc/sua-rua-mat">Sữa rửa mặt</Link>
          <Link to="/danh-muc/serum">Serum</Link>
          <Link to="/danh-muc/kem-duong">Kem dưỡng</Link>
          <Link to="/danh-muc/chong-nang">Chống nắng</Link>
          <Link to="/thanh-phan">Từ điển thành phần</Link>
          <Link to="/tu-van">Tư vấn sản phẩm</Link>
        </nav>
        <nav aria-label="Tài khoản">
          <h2>Tài khoản</h2>
          <Link to={user ? '/tai-khoan' : '/dang-nhap'}>{user ? 'Hồ sơ của tôi' : 'Đăng nhập'}</Link>
          {!user && <Link to="/dang-ky">Đăng ký</Link>}
          <Link to="/gio-hang">Giỏ hàng</Link>
          <Link to="/don-hang">Đơn hàng của tôi</Link>
        </nav>
      </div>
      <InfoLinks />
      <p>© 2026 GlowLab · Việt Nam (VND)</p>
    </footer>
  );
}

export default function Footer({ isCollection }) {
  const user = useAuth((state) => state.user);
  if (isCollection) return <CollectionFooter user={user} />;

  return (
    <footer className="store-footer">
      <div className="store-wrap store-footer-content">
        <Link to="/" className="store-logo" aria-label="GlowLab, trang chủ">glowlab<span>.</span></Link>
        <nav aria-label="Liên kết cuối trang">
          <Link to="/san-pham">Cửa hàng</Link>
          <Link to="/skin-quiz">Skin Quiz</Link>
          <Link to={user ? '/tai-khoan' : '/dang-nhap'}>Tài khoản</Link>
        </nav>
        <InfoLinks />
        <p>© 2026 GlowLab · Đồ án Thương mại điện tử</p>
      </div>
    </footer>
  );
}
