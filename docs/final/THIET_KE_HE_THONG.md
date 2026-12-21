# Đồ án cuối kỳ TMĐT (ECOM430984): Đề A5

**Website TMĐT Mỹ phẩm & Chăm sóc da tích hợp trắc nghiệm loại da (Skin Quiz)**

Tài liệu chốt thiết kế hệ thống, công nghệ và phân công cho nhóm 3 người, thời gian còn khoảng 3 đến 4 tuần. Tên dự án tạm đặt là **GlowLab** (đổi tùy nhóm).

Các quyết định đã chốt với nhóm:

| Hạng mục | Lựa chọn |
|---|---|
| Ngôn ngữ | JavaScript (ESM) toàn bộ, Node.js 22 LTS |
| Frontend | React 18 + Vite (SPA) |
| Backend | Node.js + Express |
| CSDL | MySQL 8.4 + Prisma ORM |
| Thanh toán | VNPay Sandbox |
| Skin Quiz | Quiz chấm điểm theo luật + Chatbot AI (Gemini API, free tier) |
| Demo | Localhost bằng Docker Compose (có video dự phòng) |
| Đầu ra tài liệu | File Markdown trong dự án |

---

## 1. Định nghĩa hệ thống (dùng cho mục I.1 của báo cáo)

| Thành phần | Nội dung |
|---|---|
| Mô hình TMĐT | B2C Smart Retail: cửa hàng mỹ phẩm trực tuyến cá nhân hóa theo loại da |
| Đối tượng người dùng | Khách vãng lai, Khách hàng thành viên, Nhân viên kho/CSKH (Staff), Quản trị viên (Admin), KOL (chỉ là đối tượng dữ liệu, không đăng nhập) |
| Dịch vụ TMĐT tích hợp | (1) Thanh toán VNPay Sandbox có kiểm tra chữ ký HMAC-SHA512; (2) Quét Barcode EAN-13 bằng camera để tra cứu sản phẩm; (3) Hóa đơn PDF có mã QR xác thực; (4) Skin Quiz + Chatbot AI Gemini gợi ý routine; (5) Email tự động (chưa triển khai) |
| Kênh tiếp thị số | SEO nội dung review thành phần, voucher KOL/Influencer theo mã (tracking theo mã), Landing page gắn UTM, Email nhắc mua lại khi sắp hết chu kỳ dùng (chưa triển khai), Email nhắc giỏ hàng bỏ quên (chưa triển khai) |
| Bài toán trực quan hóa | Sunburst/Treemap doanh thu theo loại da và vấn đề da, ROI các mã KOL, Repeat Purchase Rate, phễu chuyển đổi có bước Skin Quiz, giám sát an toàn vận hành |

### Chuỗi giá trị và quy trình giao dịch cốt lõi

```mermaid
flowchart LR
  A[Thu hút<br/>SEO thành phần, link KOL/UTM] --> B[Tư vấn<br/>Skin Quiz, Chatbot, quét Barcode]
  B --> C[Đặt hàng<br/>Giỏ hàng, voucher KOL]
  C --> D[Thanh toán<br/>VNPay Sandbox / COD]
  D --> E[Giao nhận<br/>Trạng thái đơn, hóa đơn PDF + QR]
  E --> F[Hậu mãi<br/>Tích điểm, đánh giá, Email nhắc mua lại]
  F --> A
```

---

## 2. Kiến trúc hệ thống

```mermaid
flowchart TB
  subgraph Client["Trình duyệt"]
    SPA["React SPA (Vite)<br/>Shop + Admin + Dashboard"]
    TRK["tracker.js<br/>(event tracking + UTM)"]
    SCAN["html5-qrcode<br/>(quét Barcode)"]
  end

  subgraph Docker["Docker Compose (localhost)"]
    API["Express API :8080<br/>REST /api/*<br/>+ phục vụ bản build SPA<br/>+ SEO middleware (chèn meta/OG/JSON-LD)"]
    JOB["node-cron jobs<br/>ETL tổng hợp cho Dashboard<br/>+ email nhắc giỏ, nhắc mua lại (chưa triển khai)"]
    MAIL["Dịch vụ email<br/>(chưa triển khai)"]
    DB[("MySQL 8.4<br/>dữ liệu nghiệp vụ + events<br/>+ bảng tổng hợp agg_*")]
  end

  VNP["VNPay Sandbox"]
  GEM["Gemini API"]

  SPA -- "JSON / JWT" --> API
  TRK -- "POST /api/events (sendBeacon)" --> API
  API --> DB
  JOB --> DB
  JOB -. "chưa triển khai" .-> MAIL
  API -. "chưa triển khai" .-> MAIL
  API -- "tạo URL thanh toán (ký HMAC)" --> VNP
  VNP -- "Return URL / IPN" --> API
  API -- "prompt + catalog rút gọn" --> GEM
```

Ghi chú kiến trúc:

* **Một container `api`** vừa chạy REST API vừa phục vụ file tĩnh của SPA đã build. Khi demo chỉ cần `docker compose up`.
* **SEO cho SPA:** vì chọn React + Vite (không SSR), backend có một **SEO middleware**: khi trình duyệt/bot gọi `/san-pham/:slug`, `/danh-muc/:slug`, `/thanh-phan/:slug`, Express đọc `index.html`, truy vấn DB rồi chèn sẵn `<title>`, meta description, Open Graph, canonical và JSON-LD (Product, Review, BreadcrumbList, Article) trước khi trả về. Phía client dùng `react-helmet-async` để cập nhật khi điều hướng nội bộ. `robots.txt` và `sitemap.xml` sinh động từ DB.
* **ETL nhẹ:** job `node-cron` chạy mỗi 15 phút (và có nút "Làm mới" trong Admin) tính lại và ghi đè các bảng tổng hợp `agg_*` phục vụ Dashboard.
* **VNPay trên localhost:** Return URL hoạt động bình thường với `http://localhost`. IPN cần URL công khai, nên lúc demo dùng `ngrok` (tùy chọn); nếu không có thì xác nhận giao dịch bằng Return URL có kiểm tra chữ ký + đối chiếu số tiền, và trình bày IPN trong báo cáo.

### Cấu trúc thư mục mã nguồn

```
E-commerce/                    # gốc repo Git
├─ docker-compose.yml          # mysql (cổng 3307), api (8080), web (5173); code bind mount
├─ .env.example                # VNPAY_TMN_CODE, VNPAY_HASH_SECRET, GEMINI_API_KEY, JWT_SECRET...
├─ client/                     # SV2 (Shop) + SV3 (Admin Dashboard)
│  ├─ src/pages/shop/          # Home, Category, Product, Cart, Checkout, Quiz, Account, Ingredient
│  ├─ src/pages/admin/         # Products, Orders, Vouchers, KOL, Users, Dashboard
│  ├─ src/components/
│  ├─ src/lib/api.js           # axios + interceptor refresh token
│  ├─ src/lib/tracker.js       # event tracking
│  └─ src/store/               # Zustand (cart, auth)
├─ server/                     # SV1 (+ SV3 phần analytics, seed)
│  ├─ prisma/schema.prisma
│  ├─ prisma/seed/             # SV3: sinh dữ liệu mô phỏng 6 tháng
│  ├─ src/modules/             # auth, products, cart, orders, payments, quiz, chat, vouchers, events, analytics, admin
│  ├─ src/middlewares/         # auth (gồm requireRole), rateLimit, validate, csrf, audit, seo
│  ├─ src/jobs/index.js        # lịch ETL; email nhắc giỏ, nhắc mua lại (chưa triển khai)
│  └─ src/services/            # vnpay.js, gemini.js, pdfInvoice.js, mailer.js (chưa triển khai)
├─ docs/final/                 # đề bài, tài liệu này, api.md, ảnh Lighthouse, báo cáo
└─ home-work/                  # bài tập tuần (không thuộc mã nguồn)
```

---

## 3. Công nghệ chốt

| Lớp | Công nghệ | Lý do |
|---|---|---|
| UI | React 18, Vite, React Router 7, Tailwind CSS, shadcn/ui (bản JS) | Nhóm quen React; Tailwind làm responsive nhanh |
| State / gọi API | TanStack Query, Zustand, axios | Cache dữ liệu server, giỏ hàng lưu local |
| Form | react-hook-form + zod | Dùng chung schema zod với backend |
| SEO client | react-helmet-async | Cập nhật meta khi điều hướng SPA |
| Barcode | html5-qrcode | Quét EAN-13/QR bằng camera điện thoại/laptop |
| Dashboard | Apache ECharts (echarts-for-react) | Có sẵn Sunburst, Treemap, Funnel, Heatmap, bản đồ; hỗ trợ sự kiện click để cross-filter |
| Backend | Express 4, zod, helmet, cors, express-rate-limit, cookie-parser, morgan/pino | Gọn, nhóm quen |
| ORM / DB | Prisma + MySQL 8.4 | Truy vấn tham số hóa (chống SQL Injection), migration, ERD rõ ràng |
| Xác thực | bcrypt (cost 12), JWT access 15 phút + refresh token trong cookie httpOnly | Đáp ứng yêu cầu bảo mật của đề |
| 2FA (tùy chọn) | otplib (TOTP) cho tài khoản Admin | Điểm cộng bảo mật |
| Thanh toán | VNPay Sandbox (`vnp_SecureHash` HMAC-SHA512) | Có quy trình kiểm tra chữ ký để viết mục thuật toán |
| AI | `@google/generative-ai` (Gemini) | Free tier đủ cho demo; có fallback trả lời theo luật khi hết quota |
| PDF / QR | pdfkit + qrcode | Hóa đơn PDF có QR dẫn tới `/verify/:code` |
| Email (chưa triển khai) | Nodemailer + SMTP thử nghiệm (chọn dịch vụ khi triển khai) | Gửi email xác nhận đơn, nhắc giỏ hàng, nhắc mua lại |
| Lập lịch | node-cron | ETL tổng hợp cho Dashboard; email nhắc giỏ hàng, nhắc mua lại (chưa triển khai) |
| Dữ liệu mô phỏng | @faker-js/faker (locale vi) | Sinh 6 tháng giao dịch + log hành vi |
| Kiểm thử | Vitest + Supertest (API), Lighthouse, OWASP ZAP baseline (tùy chọn) | Số liệu cho chương 7 |
| Hạ tầng | Docker Compose, Git + GitHub | Một lệnh chạy demo, làm việc nhóm |

---

## 4. Thiết kế CSDL (ERD)

```mermaid
erDiagram
  users ||--o{ addresses : has
  users ||--o{ orders : places
  users ||--o{ quiz_results : takes
  users ||--o{ reviews : writes
  users ||--o{ point_ledger : earns
  users ||--o{ carts : owns
  brands ||--o{ products : makes
  categories ||--o{ products : groups
  categories ||--o{ categories : parent
  products ||--o{ product_images : has
  products ||--o{ product_ingredients : contains
  ingredients ||--o{ product_ingredients : in
  products ||--o{ order_items : sold_in
  products ||--o{ reviews : rated
  carts ||--o{ cart_items : has
  orders ||--o{ order_items : has
  orders ||--o{ payments : paid_by
  vouchers ||--o{ orders : applied_to
  kols ||--o{ vouchers : owns
  users ||--o{ events : generates
  users ||--o{ audit_logs : acts
```

Các bảng chính (kiểu dữ liệu chi tiết nằm trong `server/prisma/schema.prisma`):

| Bảng | Cột quan trọng | Ghi chú |
|---|---|---|
| `users` | id, email (unique), password_hash, full_name, phone, role (`CUSTOMER`/`STAFF`/`ADMIN`), skin_type, totp_secret, created_at | Phân quyền RBAC |
| `addresses` | user_id, province, district, ward, line, is_default | province dùng cho bản đồ đơn hàng |
| `brands`, `categories` | slug, parent_id | Danh mục 2 cấp: Làm sạch, Toner, Serum, Kem dưỡng, Chống nắng, Mặt nạ, Trang điểm |
| `products` | sku, **barcode (EAN-13, unique)**, name, slug, brand_id, category_id, price, sale_price, cost_price, stock, **usage_days**, **skin_types[]**, **concerns[]**, rating_avg, status | `usage_days` dùng cho email nhắc mua lại (chưa triển khai); `skin_types`, `concerns` dùng cho quiz và Sunburst |
| `ingredients`, `product_ingredients` | name, slug, function, description | Trang SEO "review thành phần" |
| `quiz_results` | user_id/session_id, answers (jsonb), skin_type, concerns[], routine (jsonb), created_at | Bước "Quiz" trong phễu |
| `carts`, `cart_items` | user_id, status (`ACTIVE`/`CONVERTED`/`ABANDONED`), updated_at | Phát hiện giỏ bỏ quên |
| `orders` | code, user_id, status, subtotal, discount, shipping_fee, total, voucher_id, payment_method, province, **utm_source/medium/campaign**, created_at, paid_at, completed_at | UTM lưu theo last-touch |
| `order_items` | order_id, product_id, qty, unit_price, unit_cost | Lưu giá tại thời điểm mua để tính biên lợi nhuận |
| `payments` | order_id, provider, txn_ref (unique), amount, bank_code, response_code, status, signature_valid, raw (jsonb) | Kiểm tra toàn vẹn thanh toán, giám sát tỷ lệ lỗi |
| `vouchers` | code (unique), type (`PERCENT`/`FIXED`), value, min_order, max_uses, used_count, starts_at, ends_at, **kol_id** | Mã KOL = voucher gắn kol_id |
| `kols` | name, platform, followers, campaign_cost, commission_rate | Tính ROI = (doanh thu ròng từ mã − chi phí) / chi phí |
| `reviews` | product_id, user_id, rating, content (đã sanitize) | JSON-LD Review |
| `point_ledger` | user_id, delta, reason, order_id | Tích điểm thành viên |
| `events` | id, session_id, user_id, event_name, product_id, page_path, referrer, utm_source/medium/campaign, device_type, ip_hash, props (jsonb), created_at | Log hành vi; index theo (event_name, created_at) |
| `email_logs` (chưa triển khai) | user_id, type (`ORDER_CONFIRM`/`ABANDONED_CART`/`REPURCHASE`), ref_id, sent_at | Đo hiệu quả email; bảng đã gỡ khỏi schema, tạo lại khi làm email |
| `audit_logs` | user_id, action, entity, entity_id, ip, user_agent, created_at | Ghi thao tác nhạy cảm |
| `login_attempts` | email, ip, success, created_at | Giám sát đăng nhập bất thường |

Bảng tổng hợp cho Dashboard (SV3, job ETL ghi lại định kỳ vì MySQL không có materialized view): `agg_daily_sales`, `agg_sales_by_skin_concern`, `agg_funnel_daily`, `agg_kol_performance`, `agg_customer_orders` (repeat/cohort), `agg_security_daily`. Cột `skin_types` và `concerns` của sản phẩm lưu dạng JSON, lọc bằng `JSON_CONTAINS` / `JSON_TABLE`.

### Bộ sự kiện tracking (hợp đồng chung SV2 ↔ SV3)

| event_name | Khi nào | props |
|---|---|---|
| `page_view` | Mỗi lần đổi route | path, title |
| `product_view` | Mở trang chi tiết | product_id, price |
| `quiz_start` / `quiz_complete` | Bắt đầu / xong Skin Quiz | skin_type, concerns |
| `chat_message` | Gửi tin nhắn chatbot | (không lưu nội dung) |
| `barcode_scan` | Quét thành công | barcode, found |
| `add_to_cart` | Thêm giỏ | product_id, qty, source (`quiz`/`product`/`chat`) |
| `begin_checkout` | Vào trang thanh toán | cart_value |
| `apply_voucher` | Áp mã | code, success |
| `purchase` | Thanh toán thành công (ghi ở server) | order_id, total |

Mọi event tự kèm `session_id`, `utm_*` (lưu localStorage 30 ngày khi vào từ link có UTM), `device_type`, `referrer`.

---

## 5. Danh sách API chính

| Nhóm | Endpoint | Quyền |
|---|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `POST /api/auth/2fa/verify` | Public / User |
| Sản phẩm | `GET /api/products?q=&category=&brand=&skin=&concern=&min=&max=&sort=&page=`, `GET /api/products/:slug`, `GET /api/products/barcode/:code` | Public |
| Thành phần | `GET /api/ingredients/:slug` | Public |
| Quiz | `GET /api/quiz/questions`, `POST /api/quiz/submit` → skin_type + routine | Public |
| Chatbot | `POST /api/chat` (rate limit 10/phút) | Public |
| Giỏ hàng | `GET/POST/PATCH/DELETE /api/cart` | User / session |
| Voucher | `POST /api/vouchers/validate` | User |
| Đơn hàng | `POST /api/orders`, `GET /api/orders/me`, `GET /api/orders/:code/invoice.pdf`, `GET /api/verify/:code` | User / Public (verify) |
| Thanh toán | `POST /api/payments/vnpay/create`, `GET /api/payments/vnpay/return`, `GET /api/payments/vnpay/ipn` | User / VNPay |
| Tracking | `POST /api/events` (batch, rate limit) | Public |
| Admin | `/api/admin/products`, `/orders` (đổi trạng thái), `/vouchers`, `/kols`, `/users`, `/audit-logs` | Staff / Admin |
| Analytics | `GET /api/analytics/{kpi,sales-trend,sunburst,funnel,kol-roi,repeat-cohort,traffic,security}?from=&to=&category=&channel=&skin=` | Admin |
| SEO | `GET /robots.txt`, `GET /sitemap.xml` | Public |

---

## 6. Luồng xử lý cốt lõi (cho chương 3, 4 của báo cáo)

### 6.1 Skin Quiz (chấm điểm theo luật)

* 8 câu hỏi, mỗi đáp án cộng điểm vào 5 thang: `dry`, `oily`, `combination`, `sensitive`, `normal`; thêm câu chọn nhiều cho vấn đề da: mụn, thâm, lão hóa, lỗ chân lông, xỉn màu.
* Loại da = thang điểm cao nhất (nếu `oily` và `dry` chênh nhau ít hơn 2 điểm thì là `combination`; `sensitive` ≥ 3 điểm thì gắn thêm cờ nhạy cảm).
* Routine = 4 bước (Làm sạch → Toner → Serum/Đặc trị → Dưỡng ẩm, ban ngày thêm Chống nắng). Mỗi bước chọn sản phẩm có `skin_type` khớp, `concerns` giao nhiều nhất với vấn đề da, ưu tiên rating cao, còn hàng; loại sản phẩm chứa thành phần kích ứng nếu da nhạy cảm.
* Lưu `quiz_results`, cho phép "Thêm cả routine vào giỏ" (event `add_to_cart` với `source=quiz`).

### 6.2 Chatbot tư vấn (Gemini)

1. Nhận câu hỏi, giới hạn 500 ký tự, rate limit theo IP.
2. Lấy ngữ cảnh: kết quả quiz gần nhất của người dùng + tối đa 20 sản phẩm liên quan (lọc theo từ khóa/loại da) dạng JSON rút gọn.
3. System prompt: chỉ tư vấn chăm sóc da và chỉ gợi ý sản phẩm có trong danh sách, không chẩn đoán bệnh, trả về JSON `{ answer, product_ids[] }`.
4. Backend kiểm tra `product_ids` có thật trong DB rồi trả về thẻ sản phẩm. Lỗi/hết quota thì fallback về gợi ý theo luật quiz.

### 6.3 Thanh toán VNPay và kiểm tra toàn vẹn

```mermaid
sequenceDiagram
  participant U as Khách
  participant FE as SPA
  participant BE as Express API
  participant V as VNPay Sandbox
  U->>FE: Bấm "Thanh toán VNPay"
  FE->>BE: POST /orders (giỏ, voucher)
  BE->>BE: Tính lại giá từ DB (không tin giá client), giữ tồn kho, status=PENDING
  FE->>BE: POST /payments/vnpay/create
  BE->>BE: Sắp xếp tham số, ký HMAC-SHA512 bằng HASH_SECRET
  BE-->>FE: paymentUrl
  FE->>V: Chuyển hướng
  V-->>BE: Return URL / IPN kèm vnp_SecureHash
  BE->>BE: Ký lại & so sánh hash, kiểm tra txn_ref tồn tại, amount khớp, chưa xử lý (idempotent)
  BE->>BE: PAID: trừ kho, cộng điểm, tăng used_count voucher, ghi event purchase, tạo hóa đơn PDF, gửi email (chưa triển khai)
  BE-->>FE: Trang kết quả
```

### 6.4 Email tự động (chưa triển khai)

Code hiện chưa có phần gửi email (không có dịch vụ SMTP trong Docker, không có `mailer.js`, bảng `email_logs` đã gỡ). Thiết kế giữ lại để làm sau:

* **Nhắc giỏ hàng bỏ quên:** job mỗi 30 phút tìm `carts` ACTIVE của user đăng nhập, không cập nhật quá 2 giờ, chưa gửi email loại này → gửi email kèm link `?utm_source=email&utm_campaign=abandoned_cart`.
* **Nhắc mua lại:** job hằng ngày tìm `order_items` của đơn COMPLETED có `completed_at + usage_days − 5 ngày = hôm nay` → gửi email gợi ý mua lại (UTM `repurchase`). Đây là cơ chế đặc thù của đề.

### 6.5 Voucher KOL và ROI

* Link KOL dạng `/?utm_source=tiktok&utm_medium=kol&utm_campaign=<kol_code>` + mã voucher riêng.
* Doanh thu KOL = tổng đơn PAID dùng mã của KOL đó; ROI = (Doanh thu − giá vốn − chi phí chiến dịch − hoa hồng) / chi phí chiến dịch.

---

## 7. Bảo mật (mục bắt buộc)

| Rủi ro | Cơ chế cài đặt |
|---|---|
| Lộ mật khẩu | bcrypt cost 12, yêu cầu mật khẩu ≥ 8 ký tự |
| Chiếm phiên | Access token JWT 15 phút trong bộ nhớ; refresh token xoay vòng trong cookie `httpOnly`, `SameSite=Strict`; logout thu hồi token |
| Phân quyền | Middleware `requireRole('ADMIN')`; kiểm tra quyền sở hữu tài nguyên (đơn hàng của chính mình) |
| SQL Injection | Prisma truy vấn tham số hóa; `$queryRaw` chỉ dùng tagged template |
| XSS | React tự escape; nội dung review sanitize bằng DOMPurify/`sanitize-html`; header CSP qua helmet |
| CSRF | Cookie `SameSite=Strict` + header `X-CSRF-Token` (double submit) cho `/auth/refresh` |
| Brute force / spam | `express-rate-limit` cho login, chat, events; khóa tạm 15 phút sau 5 lần sai |
| Giả mạo thanh toán | Xác minh `vnp_SecureHash`, đối chiếu số tiền, idempotency theo `txn_ref`, giá tính lại ở server |
| Dữ liệu đầu vào | zod validate mọi body/query |
| Truy vết | `audit_logs` cho: đăng nhập admin, đổi giá, đổi trạng thái đơn, tạo voucher, xóa sản phẩm; `login_attempts` cho mọi lần đăng nhập |
| Bí mật | Khóa trong `.env`, không commit; `.env.example` cho nhóm |

---

## 8. Dashboard tương tác (Admin)

Bộ lọc chung ở đầu trang: khoảng ngày, danh mục, kênh (utm_source), loại da. Mọi biểu đồ đọc chung một state bộ lọc (Zustand), nên click vào một phần tử sẽ cập nhật bộ lọc và các biểu đồ khác vẽ lại (cross-filter).

| # | Biểu đồ | Loại ECharts | Tương tác |
|---|---|---|---|
| 1 | KPI: Doanh thu, Số đơn, AOV, Tỷ lệ chuyển đổi, Repeat Purchase Rate (so kỳ trước) | Thẻ số + sparkline | Theo bộ lọc |
| 2 | Xu hướng doanh thu và số đơn theo ngày/tuần | Line + bar 2 trục, dataZoom | Kéo chọn khoảng ngày → lọc toàn trang |
| 3 | Doanh thu theo Loại da → Vấn đề da → Danh mục | **Sunburst** (đổi sang Treemap bằng nút) | Click lát → lọc toàn trang; drill-down xuống danh sách sản phẩm |
| 4 | Phễu: Xem trang → Xem SP / Làm quiz → Thêm giỏ → Bắt đầu thanh toán → Mua | Funnel | Tooltip tỷ lệ rơi rụng từng bước; so sánh người làm quiz và không làm quiz |
| 5 | So sánh ROI các mã KOL | Scatter (x: chi phí, y: doanh thu, kích thước: số đơn) + bảng | Click KOL → lọc theo mã |
| 6 | Repeat Purchase theo cohort tháng | Heatmap cohort | Tooltip % khách quay lại |
| 7 | Nguồn traffic tạo ra đơn hàng | Stacked bar theo utm_source | Click kênh → lọc |
| 8 | Giám sát an toàn: tỷ lệ thanh toán lỗi, đăng nhập thất bại theo giờ, IP có nhiều lần sai, đơn hủy bất thường, voucher bị thử nhiều lần | Line + bảng cảnh báo có ngưỡng màu | Click cảnh báo → xem audit log chi tiết |

---

## 9. Dữ liệu mô phỏng (seed)

Script `server/prisma/seed` (SV3 viết, chạy lại được, có `seed` cố định để số liệu ổn định):

| Dữ liệu | Số lượng |
|---|---|
| Thương hiệu / danh mục | 15 / 12 |
| Sản phẩm (có barcode EAN-13 hợp lệ, ảnh, thành phần) | 80 |
| Thành phần (trang SEO) | 30 |
| Khách hàng (63 tỉnh, tập trung TP.HCM, Hà Nội) | 400 |
| KOL + voucher | 8 KOL, 15 voucher |
| Đơn hàng trải đều 21/06/2026 đến 20/12/2026, có mùa vụ (7/7, 9/9, 10/10, 11/11, 12/12) | ~800 |
| Thanh toán (có ~4% lỗi, vài giao dịch sai chữ ký giả lập) | ~850 |
| Kết quả quiz | ~1.500 |
| Events (sinh theo phễu có tỷ lệ hợp lý, nhiều kênh, thiết bị) | ~60.000 |
| Login attempts (có vài IP brute force giả lập) | ~5.000 |

Thêm vào đó là dữ liệu thật phát sinh khi nhóm thao tác trên web trong lúc demo. Báo cáo ghi rõ nguồn: tự sinh theo kịch bản, có thống kê mô tả (số bản ghi, khoảng thời gian, phân bố theo danh mục/trạng thái).

---

## 10. Phân công công việc

### Vai trò

| Vai | Phụ trách chính | Sở hữu thư mục |
|---|---|---|
| **SV1: Backend, Dịch vụ & Bảo mật** (kiêm trưởng kỹ thuật, quản lý repo) | Prisma schema, toàn bộ API nghiệp vụ, VNPay, hóa đơn PDF + QR, chatbot Gemini, logic quiz, email (chưa triển khai), bảo mật, Docker | `server/` (trừ `seed`, `modules/analytics`) |
| **SV2: Frontend & Tiếp thị số** | Giao diện shop responsive, trang quiz/chatbot/quét barcode, Admin CRUD, tracker.js + UTM, SEO (meta, JSON-LD, sitemap, Lighthouse), voucher/landing KOL, nội dung trang thành phần, mẫu email (chưa triển khai) | `client/` (trừ `pages/admin/dashboard`) |
| **SV3: Dữ liệu & Dashboard** (kiêm trưởng báo cáo) | Seed dữ liệu 6 tháng, bảng tổng hợp + ETL job, API analytics, trang Dashboard ECharts, khu giám sát an toàn, kịch bản test, tổng hợp báo cáo, video demo | `server/prisma/seed`, `server/src/modules/analytics`, `server/src/jobs/etl.js`, `client/src/pages/admin/dashboard` |

### Hợp đồng chung phải chốt

1. `schema.prisma` bản đầu (SV1 viết, SV3 duyệt vì cần cho seed và analytics).
2. Danh sách API + định dạng JSON (`docs/final/api.md`), SV1 viết, SV2 duyệt.
3. Bộ event tracking ở mục 4 (SV2 và SV3 cùng chốt).
4. Bộ khung UI: layout, màu, component dùng chung (SV2).

### Kế hoạch

| Task | SV1 (Backend) | SV2 (Frontend & Marketing) | SV3 (Data & Dashboard) |
|---|---|---|---|
| **1**  | Repo, Docker Compose, Prisma schema + migration, Auth (register/login/refresh/RBAC), API sản phẩm có tìm kiếm & lọc | Khung Vite + Tailwind + router, layout, trang chủ, danh mục, chi tiết sản phẩm, đăng ký/đăng nhập (dùng mock nếu API chưa xong) | Seed: brands, categories, 80 sản phẩm, users, thành phần; viết kịch bản sinh đơn hàng và events |
| **2** | Giỏ hàng, đơn hàng, VNPay (create/return/IPN), voucher validate, quiz API, email xác nhận đơn (chưa triển khai) | Giỏ hàng, checkout, trang kết quả thanh toán, trang Skin Quiz + routine, tracker.js + lưu UTM, trang tài khoản/đơn của tôi | Seed đơn hàng/payments/events/quiz 6 tháng; bảng tổng hợp agg_*; API analytics KPI, xu hướng, funnel |
| **3**  | Chatbot Gemini, barcode lookup, hóa đơn PDF + QR verify, job nhắc giỏ & nhắc mua lại (chưa triển khai), audit log, rate limit, CSRF, 2FA admin | Chatbot UI, quét barcode, Admin CRUD (sản phẩm, đơn, voucher, KOL), trang thành phần, landing page KOL, react-helmet, mẫu email (chưa triển khai) | Dashboard ECharts đủ 8 biểu đồ, bộ lọc chung, cross-filter, drill-down, khu giám sát an toàn; API sunburst, KOL ROI, cohort, security |
| **4**  | SEO middleware, robots/sitemap, test API (Vitest + Supertest), test bảo mật cơ bản (SQLi, XSS, CSRF, sai chữ ký VNPay), sửa lỗi | Tối ưu Lighthouse (ảnh WebP, lazy load, code split), chụp kết quả, responsive trên điện thoại, đo độ trễ | Chạy kịch bản demo end-to-end, quay video HD có thuyết minh, ghép báo cáo, kiểm tra trích dẫn IEEE |


### Phân công viết báo cáo (≥ 40 trang)

| Chương | Người viết | Người góp |
|---|---|---|
| 1. Giới thiệu đề tài | SV2 | |
| 2. Tổng quan lý thuyết (mô hình B2C, thanh toán điện tử, SEO, phân tích dữ liệu) | Mỗi người viết phần lý thuyết thuộc mảng mình | SV3 ghép |
| 3. Phân tích & Thiết kế (use case, kiến trúc, ERD, luồng dữ liệu) | SV1 | SV3 (mô tả dữ liệu, thống kê) |
| 4. Xây dựng hệ thống & Tích hợp dịch vụ, Bảo mật | SV1 | SV2 (ảnh giao diện) |
| 5. Tiếp thị số & Phát triển traffic | SV2 | |
| 6. Dashboard tương tác | SV3 | |
| 7. Kiểm thử, đánh giá & Demo | SV3 | SV1 (bảo mật, độ trễ), SV2 (Lighthouse) |
| 8. Tài liệu tham khảo (IEEE) | Mỗi người tự thêm, SV3 chuẩn hóa | |


---

## 11. Kịch bản demo (bắt buộc theo đề)

1. Mở link KOL `http://localhost:8080/?utm_source=tiktok&utm_medium=kol&utm_campaign=linh_beauty`.
2. Làm Skin Quiz → nhận "Da dầu, mụn" → xem routine; hỏi chatbot "serum nào trị thâm cho da dầu?".
3. Quét barcode một hộp sản phẩm (in sẵn mã) → mở trang chi tiết.
4. Thêm routine vào giỏ → áp mã `LINH10` → thanh toán VNPay Sandbox bằng thẻ test NCB.
5. Vào "Đơn của tôi" tải hóa đơn PDF, quét QR trên hóa đơn → trang xác thực. Khi đã làm email: mở email xác nhận đơn kèm hóa đơn.
6. Vào Admin Dashboard → bấm "Làm mới dữ liệu" → thấy đơn mới; lọc kênh `tiktok`, click lát "Da dầu" trên Sunburst, xem ROI của KOL `linh_beauty`, xem khu giám sát an toàn.

---

## 12. Rủi ro và phương án dự phòng

| Rủi ro | Phương án |
|---|---|
| SPA bị chấm điểm SEO thấp | SEO middleware chèn meta/JSON-LD phía server + react-helmet; chụp Lighthouse trên bản build production, không phải dev server |
| IPN VNPay không gọi được localhost | Dùng ngrok lúc demo, hoặc xác nhận qua Return URL có kiểm tra chữ ký; giải thích trong báo cáo |
| Gemini hết quota / mất mạng | Fallback trả lời theo luật quiz; có video demo dự phòng |
| Trễ tiến độ do phụ thuộc API | SV2 dùng dữ liệu mock (MSW hoặc JSON tĩnh) theo `docs/final/api.md`, ghép API thật sau |
| Dashboard thiếu xu hướng | Seed 6 tháng có mùa vụ, kiểm tra biểu đồ ngay cuối tuần 2 |
| Thiếu thời gian | Thứ tự cắt bỏ nếu trễ: 2FA → Treemap → bản đồ tỉnh → nhắc giỏ hàng (giữ nhắc mua lại vì là yêu cầu đặc thù của đề) |
