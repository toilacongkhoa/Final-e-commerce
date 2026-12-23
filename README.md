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

Khi container đã chạy, mở cửa sổ terminal khác và nạp dữ liệu mẫu (chỉ cần làm một lần):

```powershell
npm run db:seed
```

* Web: http://localhost:5173
* API: http://localhost:8080/api/health
* Tài khoản thử: xem đầu file `server/prisma/seed/index.js`

Phần gửi email (xác nhận đơn, nhắc giỏ hàng, nhắc mua lại) **chưa triển khai**: thiết kế ở mục 6.4 của tài liệu thiết kế.

MySQL trong Docker mở ở cổng **3307** (không phải 3306) để không đụng MySQL cài sẵn trên máy.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy `docker compose up`: MySQL, API (8080) và web (5173). Code được gắn vào container, sửa file là tự cập nhật |
| `docker compose down` | Tắt toàn bộ (dữ liệu vẫn giữ) |
| `npm run db:migrate` | Tạo migration sau khi sửa `server/prisma/schema.prisma` |
| `npm run db:seed` | Xóa và sinh lại dữ liệu mẫu |
| `npm run db:reset` | Xóa sạch DB, chạy lại migration + seed |
| `npm test` | Chạy test server (Vitest) |

## Ai sửa ở đâu

| Vai | Thư mục |
|---|---|
| SV1 Backend & Bảo mật | `server/src` (trừ `modules/analytics`), `server/prisma/schema.prisma` |
| SV2 Frontend & Marketing | `client/src` (trừ `pages/admin/dashboard`), nội dung SEO trong `server/src/middlewares/seo.js` |
| SV3 Data & Dashboard | `server/prisma/seed`, `server/src/modules/analytics`, `client/src/pages/admin/dashboard |
