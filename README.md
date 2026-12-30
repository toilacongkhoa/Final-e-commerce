# GlowLab: Đồ án TMĐT đề A5

Website TMĐT Mỹ phẩm & Chăm sóc da tích hợp Skin Quiz. Thiết kế, công nghệ và phân công: [docs/final/THIET_KE_HE_THONG.md](docs/final/THIET_KE_HE_THONG.md).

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

Khi các container đã chạy, mở terminal khác tại thư mục gốc để cập nhật cấu trúc bảng và nạp dữ liệu mẫu lần đầu.

```powershell
npm run db:setup
```

**Lưu ý** Chỉ dùng với database phát triển. Bước seed xóa dữ liệu hiện có trong các bảng ứng dụng trước khi nạp dữ liệu mẫu.

* Web: http://localhost:5173
* API: http://localhost:8080/api/health
* Tài khoản thử: xem đầu file `server/prisma/seed/index.js`

Phần gửi email (xác nhận đơn, nhắc giỏ hàng, nhắc mua lại) **chưa triển khai**: thiết kế ở mục 6.4 của tài liệu thiết kế.

## Kết nối MySQL Workbench với MySQL trong Docker

Nếu đã chạy `npm run dev`, bạn có thể mở Workbench ngay. Nếu chỉ cần chạy MySQL, mở Docker Desktop rồi chạy lệnh sau tại thư mục gốc của dự án.

```powershell
docker compose up -d --wait mysql
```

Trong MySQL Workbench, nhấn dấu **+** cạnh **MySQL Connections** và điền các thông số mặc định của môi trường phát triển.

| Trường | Giá trị |
|---|---|
| Connection Name | `GlowLab Docker` |
| Connection Method | `Standard (TCP/IP)` |
| Hostname | `127.0.0.1` |
| Port | `3307` |
| Username | `root` |
| Password | `glowlab` |
| Default Schema | `glowlab` |

Docker chuyển tiếp cổng **3307** trên máy sang cổng **3306** trong container. Dùng cổng **3307** trong Workbench để tránh kết nối nhầm MySQL cài sẵn trên máy.

1. Nhấn **Test Connection** và nhập mật khẩu khi được hỏi. Nếu muốn lưu mật khẩu trên Windows, chọn **Store in Vault...**.
2. Khi kết nối thành công, nhấn **OK** để lưu rồi mở **GlowLab Docker**.
3. Trong tab **Schemas**, mở **glowlab → Tables**. Chạy truy vấn sau để kiểm tra database đang chọn và danh sách bảng.

```sql
SELECT DATABASE();
SHOW TABLES;
```

Kết quả đầu tiên phải là `glowlab`. Nếu kết nối thất bại, chạy `docker compose ps mysql` để kiểm tra trạng thái `healthy` và cổng `3307->3306`. Nếu chưa có bảng, xem mục [Chạy lần đầu](#chạy-lần-đầu). **Không cần chạy lại `npm run db:setup` khi kết nối lại**, vì lệnh này xóa dữ liệu cũ trước khi nạp dữ liệu mẫu.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy `docker compose up`: MySQL, API (8080) và web (5173). Code được gắn vào container, sửa file là tự cập nhật |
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
