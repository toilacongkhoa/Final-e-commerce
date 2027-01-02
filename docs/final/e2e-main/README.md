# GlowLab | Kiểm thử toàn trình ngày 02/01/2027

**Luồng COD đạt từ trình duyệt đến MySQL, hóa đơn và Dashboard.** Đã mô phỏng thành công phản hồi VNPay ở máy chủ. Chưa nghiệm thu thanh toán qua cổng Sandbox bên ngoài và tư vấn trực tiếp bằng Gemini vì thiếu cấu hình. Phễu có thể bỏ sót đơn đặt thẳng từ kết quả trắc nghiệm.

## Phạm vi

- Nhánh test/e2e-full-system dựa trên main tại c9ae855, đã bao gồm PR #9. [Kết quả ngày 01/01](../e2e-task4/README.md) thuộc bản cũ.
- Chrome chạy ẩn ở 1440 × 1000, kiểm tra thêm chiều rộng 390 và 360 px. Bản dựng Vite và API tại 127.0.0.1 cổng 8098. Node.js 24.21.0, MySQL 8.4 tạm tại cổng 3318, cơ sở dữ liệu glowlab_qa. Thời gian theo UTC+7.
- Áp dụng 4 migration trên cơ sở dữ liệu trống. Bộ mẫu có 83 sản phẩm, 400 khách, 800 đơn, 850 giao dịch và 60.000 sự kiện. Hai đơn đầu do kịch bản API tạo, ba đơn COD tiếp theo tạo qua Chrome và một đơn API riêng dùng để kiểm tra hủy.
- Không gửi tiền, không gọi ngân hàng hoặc dùng thông tin khách thật. Đã dừng API và MySQL tạm sau khi đối chiếu. Không chạy lại seed trên cơ sở dữ liệu làm việc.

## Kiểm thử theo chức năng

| Ca | Cách thử và bằng chứng | Kết quả |
|---|---|---|
| 01 | Đăng ký qua API nhận 201. Trùng email nhận 409. Đăng nhập khách và quản trị qua biểu mẫu Chrome. | Đạt |
| 02 | KPI trả 401 khi thiếu phiên, 403 với khách, 200 với quản trị. Tài khoản khác đọc đơn của khách nhận 404. | Đạt |
| 03 | API tìm serum cho da dầu, giá tối đa 500.000 đồng trả 4 kết quả đúng điều kiện giá và da. | Đạt |
| 04 | Mở trang chủ với utm_source=tiktok, utm_medium=kol, utm_campaign=linh_beauty. Cả 30 sự kiện của phiên đơn GL-D8885090C5B64026 giữ đúng chiến dịch. | Đạt |
| 05 | [Quét ảnh EAN-13](13-barcode.jpg) từ [mã 8930000000019](../e2e-task4/barcode.png) mở đúng sữa rửa mặt La Roche-Posay. | Đạt với ảnh, chưa dùng camera thật |
| 06 | [Skin Quiz](detail-01-quiz.jpg) với b, b, c, b, c, c, a và Mụn. API trả OILY và đủ 5 bước. | Đạt |
| 07 | [Tư vấn serum cho da dầu dưới 500.000 đồng](14-chat.jpg) trả ba gợi ý từ danh mục, giá 238.000, 332.000 và 420.000 đồng. | Đạt dự phòng, chưa thử Gemini |
| 08 | [Giỏ](02-cart.jpg) còn năm sản phẩm sau tải lại và khi đăng nhập lại ở phiên khác. | Đạt |
| 09 | INVALID trả 400, gỡ mã rồi dùng [LINH10](detail-03-checkout.jpg). Tiền hàng 2.283.000, miễn vận chuyển, giảm 100.000, còn 2.183.000 đồng. | Đạt |
| 10 | [Đặt COD](04-order.jpg) rồi chuyển SHIPPING và COMPLETED qua API quản trị. [Phiên mới](05-reopen.jpg) đọc được GL-326B716D316F4B30 đã giao và nút tải PDF. | Đạt |
| 11 | Tải hóa đơn trước khi thu tiền trả 409, sau khi hoàn tất trả 200. Giải mã QR trực tiếp từ PDF một trang bằng OpenCV. API xác thực trả 200 và đúng 2.183.000 đồng. Khóa sai trong kịch bản API trả 404. | Đạt |
| 12 | Hủy đơn COD chờ xử lý GL-A273B6352D2A4F26 trả 200. Tồn năm mặt hàng trở lại 52, 20, 57, 173, 55. Hủy lại hoặc hủy đơn đã giao trả 409. | Đạt |
| 13 | Kịch bản API tạo URL VNPay, kiểm tra số tiền sai, hai thông báo đồng thời, chuyển hướng trả về và ghi mua đúng một lần. | Đạt giả lập, chưa qua cổng thật |
| 14 | Làm mới trả 200. Kiểm tra [toàn ngày](17-final.jpg), [TikTok](18-final-tiktok.jpg) và [KOL](19-final-kol.jpg) với dữ liệu nguồn. | Đạt |
| 15 | [Kỳ mẫu](07-sales.jpg) từ 21/06 đến 20/12/2026 giữ 739 đơn, 361.596.600 đồng. [TikTok](08-traffic.jpg), [Da dầu](09-skin.jpg), [Linh Beauty](10-kol.jpg) cho 8 đơn, 4.256.200 đồng và ROI −92,16% khi kết hợp ba bộ lọc. | Đạt qua danh sách lọc |
| 16 | [Giám sát](11-security.jpg) và [mở cảnh báo IP](20-ip.jpg) 192.0.2.5. Giao diện quản trị không tràn chiều ngang tại [360](12-mobile-360.jpg) và [390](12-mobile-390.jpg) px. | Đạt trong phạm vi trên |

## Đối chiếu doanh thu ngày 02/01/2027

| Mốc | Đơn hợp lệ | Doanh thu | Đơn TikTok | Doanh thu TikTok |
|---|---:|---:|---:|---:|
| [Sau lần đặt COD đầu trên Chrome](15-today.jpg) | 3 | 6.549.000 | [1](16-tiktok-today.jpg) | 2.183.000 |
| [Sau ba lần đặt COD trên Chrome](17-final.jpg) | 5 | 10.915.000 | [3](18-final-tiktok.jpg) | 6.549.000 |

MySQL có thêm một đơn PAID, bốn COMPLETED và một CANCELLED. Có đúng năm sự kiện purchase. Tổng ở agg_daily_sales với category_id = 0 sau khi hủy vẫn là 5 đơn và 10.915.000 đồng. Hai chế độ aggregate và dashboard khớp sau khi làm mới. Phiên truy cập phát sinh sau ETL có thể làm tỷ lệ chuyển đổi tạm lệch trước lần làm mới tiếp theo.

## Phát hiện về phễu

1. [Đơn GL-7873DAD7499E4D16](flow-04-order.jpg) đi từ quiz đến giỏ, không mở chi tiết sản phẩm. Có một begin_checkout và một purchase trong cùng phiên. Phễu có quiz tại thời điểm này là 2 → 0 → 0 → 0 → 0.
2. [Đơn GL-D8885090C5B64026](detail-04-order.jpg) mở chi tiết bằng mã vạch rồi làm quiz và đặt hàng. Phễu có quiz chuyển thành 3 → 1 → 1 → 1 → 1. Phiên này có đúng một begin_checkout và một purchase.
3. Hàm funnel trong [reports.js](../../../server/src/modules/analytics/reports.js) yêu cầu đủ thứ tự page_view, product_view, add_to_cart, begin_checkout, purchase. Cần chú thích phạm vi hoặc bổ sung phễu riêng cho đường mua từ quiz. Chưa thay đổi cách tính. Lượt mua đầu tiên được tiếp tục ở một phiên khác nên không dùng để kết luận về chuỗi sự kiện trong cùng phiên.

## Kiểm tra tự động và cách chạy lại

- npm test đạt 67/67 ca thuộc 14 bộ. Ban đầu ca agy lỗi EACCES trên Windows. [Test agy](../../../server/test/agy.test.js) đã dùng named pipe riêng trên Windows và giữ socket kiểu Unix cho hệ khác. Không bỏ qua assertion.
- npm run build -w client thành công. Vite cảnh báo gói Dashboard và gói chính vượt 500 kB.
- [Kịch bản API](../../../server/scripts/sandbox-e2e.mjs) chạy bằng node server/scripts/sandbox-e2e.mjs với MySQL riêng đã nạp dữ liệu, máy chủ và APP_URL trên 127.0.0.1, tên cơ sở dữ liệu glowlab_qa, VNPAY_TMN_CODE bằng TESTCODE, khóa giả lập, VNPAY_SANDBOX_CHECK bằng false và thông tin SEED_CUSTOMER, SEED_ADMIN khớp tài khoản mẫu. Kịch bản tạo đơn thật trong cơ sở dữ liệu thử.
- Khi chạy lại bằng Chrome, chọn đúng ngày tạo đơn theo giờ Việt Nam. So sánh phần tăng so với trước khi đặt. Không sử dụng tổng của lần chạy này làm giá trị cố định cho các lần sau.
