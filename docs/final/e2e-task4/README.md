# GlowLab — Kiểm thử toàn trình Task 4

**Kết luận ngày 01/01/2027 (giờ Việt Nam) — Chưa đạt kịch bản bắt buộc.** Khách thấy thông báo thanh toán thử thành công và đơn `GL-2B800A67` trong tab hiện tại. MySQL không có đơn này. Sau khi chạy ETL, Dashboard của ngày kiểm thử vẫn ghi nhận 0 đơn và 0 đồng.

## Môi trường và cách đọc kết quả

- Kiểm thử theo [mục 11 của tài liệu thiết kế](../THIET_KE_HE_THONG.md). Mã nguồn trên nhánh `feat/dashboard-interactive` tại `15d34b9` khớp nội dung commit `3de4fe4` của `develop`.
- Chrome headless 1440 × 1000, API và bản build tại localhost:8080, giao diện phát triển tại localhost:5173, MySQL Docker tại localhost:3307/glowlab. Khách và quản trị viên đăng nhập bằng API thật với tài khoản mẫu, trình duyệt dùng cookie phiên. Không kiểm thử nhập mật khẩu qua form.
- Ảnh bên dưới thuộc lượt kiểm thử trên cổng 8080. Có lượt kiểm tra trước đó trên cổng 5173. Không reset database, không giao hàng, không gửi tiền hoặc dữ liệu thẻ. Các lượt chạy sinh thêm bản ghi quiz, tracking, đăng nhập và cập nhật bảng tổng hợp.
- **Đạt** nghĩa là hành vi đã được quan sát đúng ở phạm vi ghi trong bảng. **Một phần** nghĩa là giao diện chạy nhưng thiếu tích hợp. **Chưa đạt** nghĩa là kết quả bắt buộc không có. **Bị chặn** nghĩa là không thể chạy bước sau do thiếu điều kiện trước.

## Kịch bản và bằng chứng

| Mã | Thao tác và kết quả mong đợi | Quan sát thực tế | Đánh giá |
|---|---|---|---|
| 01 | Mở [link TikTok của Linh Beauty](http://localhost:8080/?utm_source=tiktok&utm_medium=kol&utm_campaign=linh_beauty) và giữ nguồn truy cập | [Trang chủ](00-kol.jpg) tải sau khi khởi động lại API. Trình duyệt lưu tiktok / kol / linh_beauty. Cả 23 sự kiện của phiên quiz 1502 đều có đúng chiến dịch. | Đạt sau xử lý |
| 02 | Đăng nhập và phân quyền | Đăng nhập khách và admin trả HTTP 200. Khách gọi GET /api/analytics/kpi nhận 403. Admin xem được Dashboard. | Đạt |
| 03 | Chọn lần lượt b, b, c, b, c, c, a và Mụn | [Quiz](01-quiz.jpg) số 1502 lưu MySQL với OILY và acne. | Đạt |
| 04 | Nhận routine từ API và xem sản phẩm | API trả mảng routine rỗng. Giao diện tự chọn được 5 sản phẩm. | Một phần |
| 05 | Hỏi “serum nào trị thâm cho da dầu?” | [Tư vấn](03-chat.jpg) gợi ý Serum Niacinamide 10% + Zinc bằng tìm kiếm từ khóa. API chatbot trả 501, không có phản hồi Gemini. | Một phần |
| 06 | Quét [ảnh EAN-13](barcode.png) có mã 8930000000019 | Mở đúng [sữa rửa mặt La Roche-Posay](04-barcode.jpg). Dùng ảnh mã tạo từ dữ liệu sản phẩm, chưa thử hộp thật. | Đạt với ảnh |
| 07 | Thêm 5 sản phẩm của routine vào giỏ | [Giỏ](02-cart.jpg) vẫn có đủ 5 món sau tải lại. Thao tác thêm được chạy trước tư vấn và quét mã. API giỏ hàng trả 501. | Một phần |
| 08 | Thử mã INVALID rồi LINH10 | Giao diện từ chối mã sai, [giảm 100.000 đồng](05-voucher.jpg) theo mức trần, từ 2.075.000 còn 1.975.000 đồng. API voucher trả 501. | Một phần |
| 09 | Thử từ chối, hủy rồi thử lại thanh toán | [Thất bại](06-failed.jpg), hủy và thử lại đều thao tác được trong trình mô phỏng. | Đạt ở chế độ mô phỏng |
| 10 | Tạo giao dịch VNPay Sandbox, nhận xác nhận thanh toán | [Thông báo thành công](07-success.jpg) chỉ xuất hiện sau khi bấm mô phỏng. Cả ba API VNPay trả 501. Không tới cổng NCB. | Chưa đạt |
| 11 | Lưu đơn và giao dịch trên server | [Đơn của tôi](08-orders.jpg) hiện GL-2B800A67 trong tab. Truy vấn mã đơn trên MySQL trả 0 bản ghi. Không có sự kiện purchase của phiên. | Chưa đạt |
| 12 | Tải hóa đơn PDF | [Chi tiết đơn](08b-detail.jpg) chỉ có In bản tóm tắt. Không có nút tải hóa đơn hoặc mã QR. | Chưa đạt |
| 13 | Quét QR để xác thực hóa đơn | Không có hóa đơn để quét. API xác thực với mã kiểm thử trả 501. | Bị chặn |
| 14 | Bấm Làm mới, kiểm tra đơn mới trong ngày | POST /api/analytics/refresh trả 200. [Dashboard ngày 01/01/2027](14-today.jpg) hiện 0 đơn, khớp MySQL nhưng không thể hiện đơn thử. | Bị chặn bởi bước 11 |
| 15 | Chọn kỳ mẫu 21/06–20/12/2026 | [Bán hàng](09-sales.jpg) có 739 đơn hợp lệ, doanh thu 361.596.600 đồng, AOV 489.305 đồng, 253 khách, chuyển đổi 4,49%, mua lại 69,17%. | Đạt |
| 16 | Chọn TikTok, sau đó bấm lát Da dầu trên Sunburst | [TikTok](10-customers.jpg) có 54 đơn, 24.466.200 đồng, khớp SQL. Bấm trực tiếp lát [Da dầu](11-oily.jpg) và chọn bằng danh sách đều ra 27 đơn, 11.664.100 đồng. | Đạt |
| 17 | Giữ hai bộ lọc trên, chọn Linh Beauty | [KOL](12-kol.jpg) có 8 đơn, doanh thu 4.256.200 đồng, giá vốn 2.739.000 đồng, hoa hồng 340.496 đồng, chi phí 15.000.000 đồng, ROI −92,16%. | Đạt |
| 18 | Đặt lại bộ lọc, chọn kỳ mẫu và mở cảnh báo IP | [Giám sát](13-security.jpg) hiện 494 lần đăng nhập sai, 34/850 giao dịch lỗi, 60 đơn hủy. IP mẫu 192.0.2.5 có 20 lần sai. Liên kết nhật ký mở đúng bộ lọc IP. | Đạt |

## Đối chiếu kỹ thuật

Kiểm tra trực tiếp các API local dưới đây đều nhận **HTTP 501**. Các đường dẫn có tiền tố `/api`.

| Nhóm | Phương thức và đường dẫn đã thử |
|---|---|
| Giỏ, đơn, voucher | GET /cart, GET /orders, POST /vouchers/validate |
| Tư vấn | POST /chat |
| VNPay | POST /payments/vnpay/create, GET /payments/vnpay/return, GET /payments/vnpay/ipn |
| Hóa đơn | GET /orders/GL-E2E/invoice, GET /verify/GL-E2E. Đây là đường dẫn thử với mã giả, chưa có hóa đơn hợp lệ. |

| Bảng | Trước | Sau các lượt chạy |
|---|---:|---:|
| orders | 800 | 800 |
| payments | 850 | 850 |
| quiz_results | 1.500 | 1.502 |
| events | 60.000 | 60.059 |
| login_attempts | 5.000 | 5.006 |

Một lần mở trang thanh toán trong phiên quiz 1502 ghi hai sự kiện begin_checkout lúc 14:59:55.031 và 14:59:55.111. Cần kiểm tra lại trước khi dùng số lần phát sinh sự kiện để báo cáo. Phễu đếm phiên nên không tự suy ra có hai khách.

## Thứ tự xử lý trước khi quay demo

1. **SV1 và SV2** hoàn thiện [API giỏ, voucher, đơn](../../../server/src/modules/stubs/index.js), nối checkout với MySQL thay cho [đơn lưu trong tab](../../../client/src/lib/demoOrders.js). Xác nhận tổng tiền phía server, lưu nguồn KOL và mã giảm giá.
2. **SV1 và SV2** nối [VNPay Sandbox](../../../server/src/modules/payments/payments.routes.js) với đơn thật trong database thử nghiệm. Cấu hình sandbox hiện thiếu mã merchant và secret. Sau khi xác nhận thanh toán, kiểm tra chỉ có một giao dịch thành công và một purchase cho đơn.
3. **SV1 và SV2** bổ sung hóa đơn PDF và trang xác thực QR, [routine phía server](../../../server/src/modules/quiz/quiz.routes.js) và chatbot. Môi trường kiểm thử chưa cấu hình khóa Gemini.
4. **SV2** kiểm tra sự kiện trùng ở [Checkout](../../../client/src/pages/shop/Checkout.jsx). **SV3** chạy lại luồng bằng đúng thứ tự mục 11, kiểm tra đơn ở một phiên khác, lọc ngày phát sinh đơn và đối chiếu doanh thu sau khi làm mới.

Nếu cổng 8080 hiện trang trắng sau khi build lại client, đối chiếu tên file JavaScript trong HTML trả về với client/dist/index.html. Lượt này HTML cũ gọi index-Bsl_UdUY.js và nhận text/html. Sau `docker compose restart api`, HTML gọi index-BL4EAiAh.js và nhận application/javascript. Không cần chạy lại seed.
