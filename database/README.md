# BoardSpaceFUN · MySQL 8.4 và Render

Dùng một máy chủ MySQL với ba database riêng. Chạy lần lượt ba file bằng tài khoản có quyền tạo database, tạo bảng và tham chiếu khóa ngoại giữa các database. Có thể mở từng file trong MySQL Workbench hoặc chạy từ thư mục gốc của repo.

```sh
mysql -h HOST -u ADMIN -p < database/001_platform.sql
mysql -h HOST -u ADMIN -p < database/002_city_fortune.sql
mysql -h HOST -u ADMIN -p < database/003_sam_loc.sql
```

| Database | Dữ liệu |
|---|---|
| boardspace | Tài khoản, phiên, danh mục game, phiên bản luật, phòng, ván và ghế |
| city_fortune | 12 bàn, 500 ô, nhóm độc quyền, giá, lối rẽ, kết quả tài sản |
| sam_loc | Ván, các lượt chia bài, báo sâm và điểm từng ghế. Game ở trạng thái sắp ra mắt |

Các script tạo bảng còn thiếu và giữ dữ liệu đã có. Nếu trước đây đã chạy bản 001 trong một database tên khác, hãy chuyển các bảng cũ vào boardspace trước khi dùng. Khi cập nhật luật, thêm phiên bản mới và giữ phiên bản cũ cho lịch sử trận. Bảng tiles dùng số ô từ 0 theo engine. Số cạnh, đường ngang và nhóm màu bắt đầu từ 1. Cột resorts_to_win để NULL trên Magic.

## Render Web Service

1. Kết nối repo, chọn Node.js, Build Command `npm ci`, Start Command `npm start`, Health Check Path `/healthz`. Dùng một instance. MySQL chạy ở dịch vụ có endpoint mà Render truy cập được.
2. Thêm biến bí mật `MYSQL_URL` theo mẫu `mysql://USER:PASSWORD@HOST:3306/boardspace`. Mã hóa URL cho ký tự đặc biệt trong tên và mật khẩu. Tài khoản chạy ứng dụng cần SELECT, INSERT, UPDATE, DELETE trong boardspace. Máy chủ dùng TLS cho MySQL ngoài localhost. Nếu nhà cung cấp yêu cầu CA riêng, thêm nội dung PEM vào `MYSQL_CA`.
3. Deploy, mở trang qua HTTPS và chọn Đăng nhập → Đăng ký nhanh. Khi thiếu MYSQL_URL, chế độ khách vẫn hoạt động. Để chạy cục bộ có thể đặt biến trong .env rồi dùng `node --env-file=.env server.cjs`.

## API tài khoản

Các POST dùng JSON với Content-Type application/json. Username dài 3–16 ký tự ASCII gồm chữ, số và dấu gạch dưới, không phân biệt hoa thường. Mật khẩu dài 8–128 ký tự. Máy chủ dùng scrypt, salt riêng và cookie HttpOnly có hạn 7 ngày.

| Endpoint | Dữ liệu và kết quả |
|---|---|
| POST /api/register | `{"username":"player01","password":"example-only"}` → 201 và đăng nhập. Tên đã có trả 409 |
| POST /api/login | Cùng định dạng → 200 hoặc 401 |
| GET /api/session | Trả id, username, name, avatar hoặc null |
| POST /api/profile | `{"name":"Minh","avatar":7}` → tên hiển thị và avatar. Chỉ số từ -1 tới 15 |
| POST /api/logout | `{}` → xóa phiên hiện tại |

Máy chủ ghi tài khoản và hồ sơ vào MySQL. Phòng và ván đang chơi dùng RAM. Các bảng kết quả và Sâm lốc chuẩn bị cho bước tích hợp sau. Tên trong phòng do người chơi tự chọn.
