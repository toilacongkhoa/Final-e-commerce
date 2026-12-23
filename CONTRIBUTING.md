# Quy ước Git cho GlowLab

## Luồng nhánh

| Nhánh | Dùng khi nào |
| --- | --- |
| `main` | Bản ổn định để demo hoặc nộp bài. Khi chốt bản, mở PR từ `develop` vào `main`. |
| `develop` | Nhánh phát triển chính của nhóm. Tạo nhánh công việc từ `develop` và mở PR về `develop`. |
| `<loại>/<tên-task>` | Nhánh xử lý một việc cụ thể. Ví dụ `feat/home-hero`, `fix/mobile-swipe`, `docs/setup-guide`. |

- Viết tên nhánh bằng chữ thường, dùng tiếng Anh, nối từ bằng dấu `-`. Nếu task có GitHub Issue, có thể thêm số issue ngay sau dấu `/`, ví dụ `feat/12-skin-quiz-results`.
- Mỗi nhánh làm một việc. Đưa thay đổi vào `develop` và `main` qua PR để nhóm xem diff và duyệt.
- Với nhánh công việc, chọn **Squash and merge** và đặt tiêu đề PR theo chuẩn commit bên dưới. Khi đưa `develop` vào `main`, dùng **Create a merge commit** để giữ quan hệ lịch sử giữa hai nhánh lâu dài.

### Tạo `develop` lần đầu

Chỉ một thành viên cần chạy các lệnh dưới đây nếu `origin/develop` chưa tồn tại.

```powershell
git fetch origin
git switch -c develop origin/main
git push -u origin develop
```

Nếu `develop` đã có trên remote và máy chưa có nhánh local, chạy `git fetch origin` rồi `git switch --track origin/develop`.

### Bắt đầu một task

```powershell
git switch develop
git pull --ff-only origin develop
git switch -c feat/home-hero

# Sau khi sửa code, chọn đúng các file thuộc task.
git add client/src/pages/shop/Home.jsx
git diff --cached
git commit -m "feat(home): add bestseller hero"
git push -u origin feat/home-hero
```

Mở PR với base là `develop`. Mô tả thay đổi và cách kiểm tra. Nếu sửa UI, kèm ảnh hoặc clip khi cần để người review thấy bố cục hay hiệu ứng. Nhờ một thành viên khác duyệt trước khi merge.

## Commit message

Dùng dạng `<loại>(<phạm-vi>): <mô-tả>`. Ví dụ `fix(quiz): preserve answers when going back`.

| Loại | Dùng cho |
| --- | --- |
| `feat` | Tính năng mới |
| `fix` | Sửa lỗi |
| `refactor` | Sắp xếp lại code, giữ hành vi hiện có |
| `perf` | Cải thiện hiệu năng |
| `docs` | Tài liệu |
| `test` | Thêm hoặc sửa kiểm thử |
| `chore` | Cấu hình, công cụ hoặc phụ thuộc |

- Chọn phạm vi theo phần thay đổi, ví dụ `home`, `quiz`, `cart`, `checkout`, `seo`, `api`, `db`, `admin` hoặc `repo`.
- Mô tả ngắn bằng tiếng Anh, bắt đầu bằng động từ như `add`, `fix`, `update`, `simplify`. Giữ trong khoảng 72 ký tự khi có thể và bỏ dấu chấm cuối dòng.
- Một commit nên có một mục đích rõ. Nếu thay đổi API, biến môi trường hoặc migration ảnh hưởng đồng đội, ghi cách cập nhật trong mô tả PR. Đưa biến mẫu vào `.env.example` và giữ bí mật trong `.env` cục bộ.

```text
feat(home): add swipeable bestseller hero
fix(quiz): preserve answers when going back
perf(home): reduce particle layers on mobile
feat(seo): add metadata for ingredient pages
docs(repo): document team git workflow
```
