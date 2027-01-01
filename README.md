# GlowLab: Đồ án TMĐT đề A5

Website TMĐT Mỹ phẩm & Chăm sóc da tích hợp Skin Quiz.

[Thiết kế, công nghệ và phân công](docs/final/THIET_KE_HE_THONG.md).

[Quy ước tạo nhánh, commit và mở PR](CONTRIBUTING.md)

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
| `npm run db:reset` | Xóa sạch DB, chạy lại migration + seed |
| `npm test` | Chạy test server (Vitest) |

## Ai sửa ở đâu

| Vai | Thư mục |
|---|---|
| SV1 Backend & Bảo mật | `server/src` (trừ `modules/analytics`), `server/prisma/schema.prisma` |
| SV2 Frontend & Marketing | `client/src` (trừ `pages/admin/dashboard`), nội dung SEO trong `server/src/middlewares/seo.js` |
| SV3 Data & Dashboard | `server/prisma/seed`, `server/src/modules/analytics`, `client/src/pages/admin/dashboard |
