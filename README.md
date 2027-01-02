# GlowLab: Đồ án TMĐT đề A5

Website TMĐT Mỹ phẩm & Chăm sóc da tích hợp Skin Quiz.

[Thiết kế, công nghệ và phân công](docs/final/THIET_KE_HE_THONG.md)

[Quy ước tạo nhánh, commit và mở PR](CONTRIBUTING.md)

[Cấu hình bản Sandbox công khai, VNPAY và chatbot agy](deploy/README.md)

## Yêu cầu

* Node.js 22 trở lên, npm 11
* Docker Desktop

## Chạy lần đầu

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Khi các container đã chạy, cập nhật cấu trúc bảng và nạp dữ liệu mẫu.

```powershell
npm run db:setup
```

**Lưu ý** Chỉ dùng với database phát triển. Bước seed xóa dữ liệu hiện có trong các bảng ứng dụng trước khi nạp dữ liệu mẫu.

* Web: http://localhost:5173
* API: http://localhost:8080/api/health
* Tài khoản thử: xem đầu file `server/prisma/seed/index.js`

Phần gửi email (xác nhận đơn, nhắc giỏ hàng, nhắc mua lại) **chưa triển khai**: thiết kế ở mục 6.4 của tài liệu thiết kế.

## Kiểm tra SEO

Chạy `npm run build -w client`, sau đó khởi động lại API (`docker compose restart api` nếu dùng Docker). Mở [trang Serum trên Express](http://localhost:8080/danh-muc/serum) và xem mã nguồn HTML để kiểm tra tiêu đề, mô tả, canonical, ảnh chia sẻ và JSON-LD trước khi React chạy. Cổng 5173 dùng Vite để phát triển giao diện, chỉ cập nhật các thẻ sau khi chạy JavaScript.

Khi triển khai, đặt `APP_URL` trong môi trường máy chủ thành địa chỉ HTTPS công khai của cửa hàng. Giữ thư mục `shared/` cùng cấp với `client/` và `server/`. Chuyển các yêu cầu trang HTML, `/robots.txt` và `/sitemap.xml` tới Express để phục vụ đúng nội dung và mã HTTP. Kiểm tra một đường dẫn sai trả 404 và đối chiếu tên miền trong sitemap trước khi gửi sitemap lên Google Search Console.

## Kiểm tra đơn COD

MySQL 8.4 chạy trong Docker. Không cần cài MySQL Server hoặc Workbench trên Windows. Với database đã có dữ liệu, khi khởi động lại container API, Prisma chạy `migrate deploy` để cập nhật bảng. Không chạy lại `db:setup` nếu cần giữ dữ liệu.

1. Thêm sản phẩm vào giỏ, đăng nhập bằng tài khoản khách rồi mở thanh toán. Giỏ khách được gộp vào giỏ của tài khoản. Dùng thông tin nhận hàng mẫu vì đơn COD được lưu trên máy chủ.
2. Chọn COD và xác nhận. Giá, tồn kho, phí vận chuyển và voucher được kiểm tra lại trên máy chủ.
3. Tra mã đơn tại `/don-hang` và `/admin/don-hang` bằng hai tài khoản tương ứng. Hủy khi đơn còn chờ xử lý sẽ hoàn kho và lượt mã.
4. Để thử giao hàng, chuyển đơn sang đang giao rồi hoàn thành ở trang quản trị. Doanh thu tính từ khi đang giao. Hoàn thành COD ghi nhận thu tiền và sự kiện `purchase`. Chọn khoảng ngày có ngày đặt đơn trên dashboard.

## VNPay Sandbox

Điền `VNPAY_URL`, `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` do [VNPay Sandbox](https://pay.vnpaytest.vn/dev-registration) cấp vào `.env`. Khi thiếu cấu hình, trang thanh toán chỉ cho chọn COD. Dùng thẻ thử nghiệm trên cổng Sandbox. Không nhập thông tin ngân hàng thật. Sau khi thay đổi cấu hình, chạy `docker compose up -d --force-recreate api web`.

* `APP_URL` trỏ đến giao diện, mặc định là `http://localhost:5173`. Đặt `VNPAY_RETURN_URL` trỏ đến API, mặc định là `http://localhost:8080/api/payments/vnpay/return`. Nếu có địa chỉ HTTPS công khai cho máy chủ, khai báo đường dẫn `/api/payments/vnpay/ipn` với VNPay.
* `POST /api/payments/vnpay/create` nhận thông tin checkout với `method=VNPAY` hoặc `orderCode` của đơn đang chờ. Liên kết dùng trong 15 phút. Kho và voucher được giữ ngay lúc đặt. Hệ thống trả lại khi cổng báo thất bại hoặc khi không có xác nhận sau 30 phút, kiểm tra mỗi 5 phút.
* Trong bản Sandbox chạy localhost, cả Return và IPN đều kiểm tra chữ ký, mã merchant, mã giao dịch, số tiền và kết quả trước khi ghi nhận. Hai đường dẫn dùng chung giao dịch MySQL để ghi doanh thu và sự kiện mua hàng một lần. Nếu cổng báo thành công sau khi hết thời gian giữ hàng, cần đối soát thủ công. Đây là cấu hình dùng cho đồ án.

## Hóa đơn PDF và xác thực QR

Mở đơn đã thanh toán trong `/don-hang` rồi chọn **Tải hóa đơn PDF + QR**. Chủ đơn có thể tải PDF qua `GET /api/orders/:code/invoice.pdf`. QR dẫn tới trang đối chiếu công khai, chỉ hiển thị mã đơn, ngày thu tiền, trạng thái và tổng tiền. Quét bằng điện thoại cần đặt `APP_URL` thành địa chỉ web mà điện thoại truy cập được trước khi tạo PDF. Khi chạy localhost có thể bấm trực tiếp vào QR trong trình đọc PDF.

Đặt `INVOICE_SECRET` thành chuỗi ngẫu nhiên riêng và giữ ổn định. Nếu để trống, hệ thống dùng khóa JWT access. Đổi khóa làm mất hiệu lực QR đã tạo. Đây là chứng từ mô phỏng cho đồ án.

## Skin Quiz và Gemini

Tại `/skin-quiz`, máy chủ lọc theo loại da, tồn kho, vấn đề da và thành phần có thể kích ứng. Mỗi kết quả lưu mã sản phẩm chính và các lựa chọn thay thế cho 5 bước trong `quiz_results.routine`. Thay đổi thủ công sau khi nhận gợi ý chỉ áp dụng cho lần mua hiện tại.

Đặt `GEMINI_API_KEY` trong môi trường máy chủ hoặc `.env`. Model mặc định là `gemini-flash-lite-latest`, có thể đổi qua `GEMINI_MODEL`. Tại `/tu-van`, Gemini phân tích nhu cầu và ngân sách trước khi tư vấn. Nếu còn thiếu thông tin, trợ lý hỏi lại. Khi có đủ tiêu chí, máy chủ lọc giá sau giảm và tồn kho, sau đó gửi tối đa 20 ứng viên để Gemini chọn tối đa 5 sản phẩm kèm lý do. Câu hỏi, tối đa 6 tin nhắn gần nhất, tiêu chí và hồ sơ da từ quiz có thể được gửi tới Gemini. Lịch sử nằm trong bộ nhớ trang. Nút **Xóa trò chuyện** đặt lại cả lịch sử lẫn tiêu chí. Không gửi tên, email hoặc mã tài khoản từ hồ sơ. Tránh nhập thông tin cá nhân vào câu hỏi. Nếu thiếu khóa hoặc dịch vụ gặp lỗi, giao diện ghi rõ gợi ý đến từ danh mục.

## Hướng dẫn kết nối MySQL Workbench với MySQL trong Docker

Sau khi chạy `npm run dev`, mở MySQL Workbench, nhấn dấu **+** cạnh **MySQL Connections** và điền các thông số của môi trường phát triển.

| Trường | Giá trị |
|---|---|
| Connection Name | `GlowLab Docker` |
| Connection Method | `Standard (TCP/IP)` |
| Hostname | `127.0.0.1` |
| Port | `3307` |
| Username | `root` |
| Password | `glowlab` |
| Default Schema | `glowlab` |

1. Nhấn **Test Connection**, nhập mật khẩu và chọn **Store in Vault...**.
2. Khi kết nối thành công, nhấn **OK** rồi mở **GlowLab Docker**.

Docker chuyển tiếp cổng **3307** trên máy sang cổng **3306** trong container. Dùng cổng **3307** trong Workbench để tránh kết nối nhầm MySQL cài sẵn trên máy.

## Cập nhật dữ liệu Dashboard

Sau khi nạp dữ liệu mẫu, ETL tính lại 6 bảng `agg_*`. Khi API đang chạy, tác vụ này lặp lại mỗi 15 phút. Tài khoản ADMIN hoặc STAFF có thể gọi `POST /api/analytics/refresh` với Bearer token để cập nhật ngay. API trả về số dòng của từng bảng. Nếu ETL lỗi, MySQL giữ nguyên kết quả trước đó.

Khi truy vấn các bảng có `category_id`, dùng `category_id = 0` để xem toàn cửa hàng hoặc chọn một mã danh mục cụ thể. Cộng cả hai nhóm sẽ làm trùng số liệu.

* Doanh thu tính theo ngày tạo đơn ở Việt Nam, gồm các trạng thái `PAID`, `SHIPPING`, `COMPLETED`. Báo cáo KOL chỉ lấy đơn có mã của KOL và có `paid_at`.
* ETL phân bổ tổng tiền đơn theo giá trị từng dòng sản phẩm, rồi chia đều doanh thu dòng đó cho các vấn đề da. Số lượng sản phẩm được ghi nhận ở từng vấn đề, nên dùng `agg_daily_sales` để tính tổng số lượng bán.
* Phễu tính theo phiên, lấy ngày bắt đầu phiên và nhóm theo việc hoàn thành quiz. Khi lọc danh mục, phễu phản ánh các phiên có tương tác với danh mục đó.

### API Analytics

Ba API dưới đây mặc định đọc bảng tổng hợp ETL. Giao diện Dashboard hiện gửi `view=dashboard` để đọc dữ liệu trực tiếp và giữ định dạng biểu đồ đang dùng.

Gửi `Authorization: Bearer <access_token>` của ADMIN hoặc STAFF. Cả ba API nhận `from`, `to` (ngày `YYYY-MM-DD`, tính cả hai đầu theo giờ Việt Nam), `category` (slug hoặc ID), `channel` và `skin`. Mặc định lấy 90 ngày đến hết hôm nay. Danh mục cha bao gồm các danh mục con, mỗi đơn hoặc phiên được tính một lần trong danh mục cha.

| GET | Kết quả |
|---|---|
| `/api/analytics/kpi` | Doanh thu, số đơn, giá trị trung bình đơn, khách hàng, lượt truy cập, tỷ lệ chuyển đổi và mua lại. `previous` chứa cùng các chỉ số cho kỳ liền trước có số ngày bằng nhau. |
| `/api/analytics/sales-trend` | Mảng gồm `date`, `revenue`, `orders` cho các kỳ có đơn. Dùng `interval=day` (mặc định) hoặc `interval=week` (ngày thứ Hai đầu tuần, chỉ cộng dữ liệu trong khoảng lọc). |
| `/api/analytics/funnel` | Số phiên ở từng bước và tỷ lệ mua của toàn bộ phiên (`total`), phiên hoàn thành quiz (`withQuiz`) và các phiên còn lại (`withoutQuiz`). |

Các tỷ lệ là số thập phân. `conversionRate` lấy số đơn hợp lệ chia cho số phiên xem trang. `repeatPurchaseRate` là tỷ lệ khách có ít nhất hai đơn trong kỳ trên số khách đã mua trong kỳ. `purchaseRate` chỉ tính phiên có sự kiện mua thành công trên số phiên xem trang.

Ví dụ xem doanh thu serum theo tuần trong kỳ dữ liệu mẫu.

```http
GET /api/analytics/sales-trend?from=2026-06-21&to=2026-12-20&category=serum&interval=week
Authorization: Bearer <access_token>
```

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy `docker compose up -d`: MySQL, API (8080) và web (5173). Code được gắn vào container, sửa file là tự cập nhật |
| `docker compose down` | Tắt toàn bộ (dữ liệu vẫn giữ) |
| `npm run db:setup` | Chạy migration rồi nạp dữ liệu mẫu một lần nếu migration thành công |
| `npm run db:seed-moc` | Thêm 3 sản phẩm mộc. vào database demo đã có danh mục, giữ giá và tồn kho nếu đã nạp trước đó |
| `npm run db:reset` | Xóa sạch DB, chạy lại migration + seed |
| `npm test` | Chạy test server (Vitest) |

## Ai sửa ở đâu

| Vai | Thư mục |
|---|---|
| SV1 Backend & Bảo mật | `server/src` (trừ `modules/analytics`), `server/prisma/schema.prisma` |
| SV2 Frontend & Marketing | `client/src` (trừ `pages/admin/dashboard`), nội dung SEO trong `server/src/middlewares/seo.js` |
| SV3 Data & Dashboard | `server/prisma/seed`, `server/src/modules/analytics`, `client/src/pages/admin/dashboard |
