import { Link, NavLink } from 'react-router-dom';
import { useState } from 'react';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import { normalize } from '../../lib/format';
import './Information.css';

const faqs = [
  ['Mình nên bắt đầu từ đâu?', 'Làm Skin Quiz để xem gợi ý cho buổi sáng và buổi tối. Bạn có thể mở từng món, xem thành phần rồi mới thêm vào giỏ.', '/skin-quiz', 'Làm Skin Quiz'],
  ['Làm sao tìm lại món đã lưu?', 'Nhấn biểu tượng trái tim trên sản phẩm. Mở mục Yêu thích trên cùng trình duyệt và cùng tài khoản để xem lại.', '/yeu-thich', 'Xem yêu thích'],
  ['Tra cứu mã vạch bằng cách nào?', 'Chọn ảnh chụp rõ toàn bộ mã hoặc nhập dãy số trên bao bì. GlowLab tra trong danh mục mẫu của cửa hàng.', '/tra-cuu', 'Tra mã vạch'],
  ['Dùng mã giảm giá ở đâu?', 'Nhập mã ở bước thanh toán rồi chọn Áp dụng. Bạn có thể thử LINH10 cho đơn từ 300.000 ₫, giảm 10% và tối đa 100.000 ₫.', '/gio-hang', 'Xem giỏ hàng'],
  ['Thanh toán thử có trừ tiền không?', 'Không. Bạn chọn COD hoặc thanh toán thử qua VNPay Sandbox. GlowLab không yêu cầu số thẻ, mã OTP hay chuyển khoản.', '/chinh-sach', 'Xem chính sách'],
  ['Mình có thể hủy đơn hoặc mua lại không?', 'Mở đơn COD trong lịch sử để hủy khi còn chờ xử lý. Khi mua lại, bạn có thể xem giá và số lượng hiện có trước khi thêm vào giỏ.', '/don-hang', 'Xem đơn hàng'],
  ['Quên mật khẩu thì làm sao?', 'Bản thử có quy trình đặt lại bằng liên kết mẫu. Tính năng này chưa gửi email và không thay đổi mật khẩu đăng nhập.', '/quen-mat-khau', 'Xem quy trình'],
];

const policies = [
  ['Phạm vi bản thử', 'GlowLab là đồ án thương mại điện tử. Danh mục, hình ảnh minh họa và các bước mua hàng dùng để trải nghiệm giao diện. Không có giao dịch hay giao hàng thật.'],
  ['Thanh toán và giao hàng', 'Bạn có thể thử trả tiền khi nhận hàng hoặc VNPay. Phí giao hàng mô phỏng là 30.000 ₫, miễn phí khi tạm tính từ 500.000 ₫ trước ưu đãi. Vui lòng dùng thông tin nhận hàng mẫu.'],
  ['Hủy đơn và đổi trả', 'Bạn có thể hủy đơn COD khi đang chờ xử lý. Sau khi chuyển sang bước giao hàng, nút hủy sẽ ẩn. Không có hàng hóa để đổi trả hay khoản tiền cần hoàn.'],
  ['Thông tin tài khoản', 'Đăng ký và đăng nhập có kết nối máy chủ. Skin Quiz gửi câu trả lời để tạo gợi ý. Bản nháp giao hàng chỉ giữ trong bộ nhớ cho đến khi đặt đơn, tải lại trang hoặc đổi tài khoản.'],
  ['Dữ liệu trên thiết bị', 'Giỏ khách lưu trên trình duyệt và được gộp vào tài khoản khi đăng nhập. Đơn hàng và thông tin nhận hàng được lưu trên máy chủ. Đánh giá thử lưu trong tab. Nếu dùng máy chung, hãy xóa dữ liệu trang sau khi trải nghiệm.'],
  ['Thống kê truy cập', 'GlowLab ghi nhận lượt xem, thao tác mua sắm và mã phiên để thống kê. Nếu bạn đến từ một liên kết chiến dịch, nguồn giới thiệu được dùng để thống kê trong tối đa 30 ngày.'],
];

function Questions() {
  const [query, setQuery] = useState('');
  const rows = faqs.filter(([q, a]) => normalize(q + ' ' + a).includes(normalize(query.trim())));
  return <>
    <input className="store-field" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
      placeholder="Tìm câu hỏi…" aria-label="Tìm câu hỏi" />
    {rows.map(([q, a, path, label]) => (
      <details key={q}>
        <summary>{q}</summary><p>{a}</p>
        <Link className="store-text-link" to={path}>{label} ↗</Link>
      </details>
    ))}
    {!rows.length && <p role="status">Chưa có câu trả lời phù hợp. <button className="store-text-link" onClick={() => setQuery('')}>Xem tất cả</button></p>}
  </>;
}

const pages = {
  'gioi-thieu': ['Về GlowLab', 'editorial/shoulder-linen'],
  faq: ['Câu hỏi thường gặp', 'edit-moisturizer'],
  'chinh-sach': ['Chính sách', 'routine'],
};

export default function Information({ page }) {
  const [title, image] = pages[page];
  return (
    <section className="gl-flow gl-info">
      <Seo title={title} />
      <nav aria-label="Thông tin GlowLab">
        {Object.entries(pages).map(([path, [label]]) => <NavLink key={path} to={'/' + path}>{label}</NavLink>)}
      </nav>
      <div className="gl-columns">
        <div className="info-photo"><img src={'/storefront/' + image + '.webp'} alt="" /></div>
        <div className="info-content">
          <h1 className="store-heading">{title}</h1>
          {page === 'gioi-thieu' && <>
            <p>Đứng trước một kệ mỹ phẩm, bạn sẽ chọn theo thành phần, kết cấu hay loại da? GlowLab giúp bạn bắt đầu từ câu hỏi gần với mình nhất.</p>
            <h2>Từ làn da đến thói quen</h2>
            <p>Trả lời tám câu hỏi trong Skin Quiz để có gợi ý chăm sóc buổi sáng và buổi tối. Bạn có thể lưu từng món yêu thích rồi quay lại so sánh sau.</p>
            <Button to="/skin-quiz" primary>Làm Skin Quiz ↗</Button>
            <h2>Đọc kỹ trước khi chọn</h2>
            <p>Mỗi sản phẩm có thông tin về thương hiệu, loại da và thành phần. Khi gặp tên lạ, bạn có thể mở từ điển ngay từ trang sản phẩm.</p>
            <Link className="store-text-link" to="/thanh-phan">Tra cứu thành phần ↗</Link>
            <p className="gl-note">GlowLab là đồ án thương mại điện tử với danh mục và đơn hàng mô phỏng.</p>
          </>}
          {page === 'faq' && <Questions />}
          {page === 'chinh-sach' && policies.map(([heading, text]) => (
            <section key={heading}><h2>{heading}</h2><p>{text}</p></section>
          ))}
        </div>
      </div>
    </section>
  );
}
