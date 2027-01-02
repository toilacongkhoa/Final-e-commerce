# GlowLab Sandbox

Cửa hàng chạy tại [final-e-commerce.kthinkerlab.com](https://final-e-commerce.kthinkerlab.com/). Bản triển khai dùng Node 22, Docker Compose, MySQL 8.4, Cloudflare Tunnel và phiên đăng nhập Antigravity CLI của máy chủ. Thư mục ứng dụng trên máy chủ là `~/services/final-e-commerce/app`. Tài khoản chạy dịch vụ và người dùng Node trong container cùng có UID 1000.

## Kiểm tra thanh toán

- Website dùng `APP_URL=https://final-e-commerce.kthinkerlab.com`.
- Dùng URL thanh toán đi cùng bộ khóa trong email đăng ký. Mặc định là `VNPAY_URL=https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html`. Merchant cũ có thể dùng `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html` nếu được cấp URL đó.
- URL nhận trình duyệt quay lại là `https://final-e-commerce.kthinkerlab.com/api/payments/vnpay/return`.
- Đăng ký IPN với VNPAY tại `https://final-e-commerce.kthinkerlab.com/api/payments/vnpay/ipn` (GET).
- Giữ `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` trong `.env`. Không đưa khóa vào biến VITE hoặc Git.

Chạy `node --env-file=.env deploy/check-vnpay.mjs` tại gốc dự án để kiểm tra bước chuyển hướng. Lệnh tạo liên kết thử 10.000 đồng, không tạo đơn trong cơ sở dữ liệu, không nhập thẻ và không ghi URL đã ký ra màn hình. Mã 71 có nghĩa website chưa được phê duyệt. Đối chiếu mã website và URL với email cấp khóa của cùng merchant. Bản công khai đặt `VNPAY_SANDBOX_CHECK=true`. API kiểm tra một lần lúc khởi động. Khi VNPAY trả mã 71, `/api/payments/vnpay/status` trả `enabled: false` và `status: pending_approval`. Checkout giữ nguyên giỏ và vẫn cho chọn COD. API không tạo đơn VNPAY hoặc giữ tồn kho trong trạng thái này.

Sau khi được duyệt, đăng nhập, mở trang thanh toán và chọn **Kiểm tra lại**. Máy chủ kiểm tra lại khi có yêu cầu từ người đã đăng nhập, tối đa một lần mỗi phút khi đang lỗi. Sau lần chuyển hướng hợp lệ, API bật lựa chọn VNPAY cho đến lần khởi động tiếp theo. Không chạy kiểm tra nền định kỳ. Khi tắt `VNPAY_SANDBOX_CHECK`, trạng thái chỉ phản ánh việc đã điền hai biến merchant.

Sau khi website được duyệt, đặt đơn mới bằng thẻ thử nghiệm. Kiểm tra trạng thái đơn và dữ liệu thanh toán trong MySQL. Kiểm tra nhật ký nhận IPN từ VNPAY ngay cả khi khách không quay lại trang. Một lần tải lại trang kết quả không được ghi thêm doanh thu. Khi gọi IPN thiếu chữ ký, kết quả mong đợi là `97`.

## Tự động triển khai từ main

[Deploy GlowLab](https://github.com/toilacongkhoa/Final-e-commerce/actions/workflows/deploy.yml) chạy khi push hoặc merge vào `main`. Có thể chạy lại bằng **Run workflow** trên `main`. Job `verify` cài theo lockfile, tạo Prisma Client, chạy test và build. Job `deploy` đợi [API công khai](https://glowlab.kthinkerlab.com/api/health) trả đúng SHA và kiểm tra trang chủ. Push mới sẽ hủy lượt chạy cũ.

Máy chủ kiểm tra `main` mỗi phút bằng Git và chỉ gọi API GitHub khi SHA thay đổi. Sau lượt đã kết thúc mà chưa triển khai, máy chủ đợi tối đa bốn phút trước khi kiểm tra lại cùng SHA. Repo cần duy trì quyền đọc công khai cho máy chủ. Giữ nguyên tên file workflow và hai job vì máy chủ đối chiếu cả ba.

Script cài sẵn trên máy chủ lấy đúng SHA, build trong container riêng rồi chạy `prisma migrate deploy` và thay container API. Web có thể gián đoạn vài giây. Nếu API mới không qua kiểm tra, script khởi động lại phiên bản ứng dụng trước. Migration database không tự đảo ngược, nên cần dùng migration tương thích ngược. Không tự seed dữ liệu.

Máy chủ giữ nguyên `.env`, `.env.seed`, Compose, cấu hình tunnel và dịch vụ agy. Không lưu khóa triển khai trong GitHub. Thay đổi hạ tầng hoặc script trong `deploy/` cần được kiểm tra và cài riêng trên máy chủ. Để cài timer trên máy chủ đã có bản Sandbox đang chạy, chạy từ thư mục gốc bản mã nguồn đã kiểm tra với tài khoản vận hành.

```sh
base="$HOME/services/final-e-commerce"
mkdir -p "$base/auto-deploy" "$HOME/.config/systemd/user"
install -m 700 deploy/deploy.sh "$base/auto-deploy/deploy.sh"
install -m 644 deploy/glowlab-deploy.{service,timer} "$HOME/.config/systemd/user/"
systemctl --user daemon-reload
systemctl --user enable --now glowlab-deploy.timer
systemctl --user list-timers glowlab-deploy.timer
journalctl --user -u glowlab-deploy.service -n 60
```

Khi cần bảo trì thủ công, tạm dừng timer bằng `systemctl --user stop glowlab-deploy.timer` và kiểm tra service đã chạy xong. Bật lại bằng `systemctl --user start glowlab-deploy.timer`.

## Vận hành

Trên máy chủ, chạy các lệnh dưới đây để kiểm tra dịch vụ.

```sh
cd ~/services/final-e-commerce/app
docker compose -f compose.sandbox.yml ps
systemctl --user is-active cloudflared-glowlab glowlab-agy
curl -fsS https://final-e-commerce.kthinkerlab.com/api/health
```

API phục vụ bản build `client/dist` và chỉ công bố cổng `127.0.0.1:8517`. MySQL chỉ có mạng nội bộ. Cấu hình riêng của tunnel nằm ở `../cloudflared.yml`. Không thay đổi tunnel khác. Tệp `.env` đặt `NODE_ENV=production`, `PORT=8517`, `AI_PROVIDER=agy`, `MYSQL_PASSWORD` và `DATABASE_URL=mysql://glowlab:<mật khẩu>@db:3306/glowlab`. Khóa JWT và khóa hóa đơn phải được giữ ổn định. Tệp riêng `.env.seed` lưu mật khẩu ngẫu nhiên cho admin, staff, khach tại glowlab.local theo các biến `SEED_ADMIN`, `SEED_STAFF`, `SEED_CUSTOMER`. Cả hai tệp có quyền 600 và được Git bỏ qua.

Sau khi đồng bộ mã nguồn và bản build, chạy migration rồi khởi động lại API. Chỉ chạy seed khi khởi tạo cơ sở dữ liệu trống. Không chạy db:reset trên máy chủ.

```sh
docker compose -f compose.sandbox.yml build api
docker compose -f compose.sandbox.yml run --rm api node ../node_modules/prisma/build/index.js migrate deploy
docker compose -f compose.sandbox.yml up -d --force-recreate api
```

## Chatbot

Dịch vụ `glowlab-agy.service` nhận yêu cầu qua Unix socket `../socket/agy.sock` với quyền riêng tư. Model nằm trong `../agy.env` ở biến `AGY_MODEL`. Khi đổi model, chạy `systemctl --user restart glowlab-agy`. Không cần Gemini API key cho cấu hình này. CLI chạy trong thư mục trống `../agy` và không nhận biến môi trường chứa khóa thanh toán. Không nhập thông tin cá nhân vào khung chat vì câu hỏi, lịch sử gần nhất và hồ sơ da có thể được CLI lưu hoặc gửi tới mô hình.

Trường `source` trong phản hồi `POST /api/chat` cho biết nguồn trả lời. Giá trị `agy` xác nhận phản hồi từ CLI. Khi hết hạn phiên, lỗi định dạng, quá tải hoặc quá thời gian chờ, ứng dụng dùng danh mục và trả `catalog`. Kiểm tra `agy models` và `journalctl --user -u glowlab-agy` nếu cần.

## Kiểm thử tách biệt

Chạy `npm test` ở thư mục gốc để kiểm tra các dịch vụ và API. Kịch bản `server/scripts/sandbox-e2e.mjs` dành riêng cho MySQL thử nghiệm đã nạp dữ liệu mẫu tại `127.0.0.1`, tên cơ sở dữ liệu `glowlab_qa`. Kịch bản tạo đơn thử, thay đổi tồn kho và ghi nhận doanh thu mô phỏng.

Dùng tệp môi trường QA riêng có các biến `SEED_CUSTOMER` và `SEED_ADMIN` khớp dữ liệu đã nạp. Đặt `VNPAY_TMN_CODE=TESTCODE`, khóa thử ngẫu nhiên, `VNPAY_SANDBOX_CHECK=false`, `APP_URL=http://127.0.0.1:18517` và Return URL tương ứng. Chạy `node --env-file=.env.qa server/scripts/sandbox-e2e.mjs`. Kịch bản không gọi cổng VNPAY và không xác nhận trạng thái phê duyệt merchant.

## Tra cứu các bước xử lý AI

Tại [Tư vấn](https://final-e-commerce.kthinkerlab.com/tu-van), mở **Các bước xử lý** dưới câu trả lời. Mốc thời gian tính từ lúc API nhận yêu cầu. Mỗi lượt có một mã UUID riêng. API trả mã này trong `traceId` và header `X-Chat-Trace-Id`. Khi dịch vụ phản hồi lỗi, dùng mã trong header để tra cứu.

Để xem trực tiếp các bước trên máy chủ, chạy lệnh sau trong thư mục ứng dụng.

```sh
docker compose -f compose.sandbox.yml logs --since 5m -f api | grep --line-buffered -F 'chat.step'
```

Để tra một lượt cụ thể, thay giá trị của `trace` bằng mã trong giao diện.

```sh
trace='eff5492f-eac4-435d-b02b-24d800bde8d8'
docker compose -f compose.sandbox.yml logs --since 24h api | grep -F -- "$trace"
journalctl --user -u glowlab-agy --since '24 hours ago' -o cat --no-pager | grep -F -- "$trace"
```

Nhật ký API ghi thời gian cộng dồn theo mili giây, số sản phẩm đã lọc và số gợi ý đã đối chiếu. Nhật ký dịch vụ agy ghi riêng thời lượng từng lần chạy `analysis` và `answer`. Khi không đủ tiêu chí, chatbot có thể trả lời ngay ở bước `direct_reply`. Sự kiện `fallback` kèm mã lỗi trên máy chủ giúp phân biệt hết thời gian, lỗi định dạng, dịch vụ bận và sản phẩm không hợp lệ. Nhật ký bước của ứng dụng không chứa câu hỏi, câu trả lời, hồ sơ da, khóa hoặc token. Nhật ký do bản thân Antigravity CLI quản lý tách biệt với các sự kiện này.
