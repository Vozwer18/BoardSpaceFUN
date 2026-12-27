# Chốn xin chào Play! · MySQL 8.4 và Render

Dùng một máy chủ MySQL với năm database riêng. Chạy lần lượt tám file bằng tài khoản có quyền tạo database, tạo bảng và tham chiếu khóa ngoại giữa các database. Có thể mở từng file trong MySQL Workbench hoặc chạy từ thư mục gốc của repo.

```sh
mysql -h HOST -u ADMIN -p < database/001_platform.sql
mysql -h HOST -u ADMIN -p < database/002_city_fortune.sql
mysql -h HOST -u ADMIN -p < database/003_sam_loc.sql
mysql -h HOST -u ADMIN -p < database/004_phom.sql
mysql -h HOST -u ADMIN -p < database/005_daily_login.sql
mysql -h HOST -u ADMIN -p < database/006_magic_prices.sql
mysql -h HOST -u ADMIN -p < database/007_private_messages.sql
mysql -h HOST -u ADMIN -p < database/008_tien_len.sql
```

| Database | Dữ liệu |
|---|---|
| boardspace | Tài khoản, phiên, ví xu, giftcode, bạn bè, tin nhắn riêng, danh mục game, phòng, ván và ghế |
| city_fortune | 12 bàn, 500 ô, nhóm độc quyền, giá, lối rẽ, kết quả tài sản |
| phom | Phòng, biên nhận, bài và điểm của các ghế tham gia, các khoản chuyển xu của Phỏm |
| tien_len | Biên nhận ván Tiến lên miền Nam và các khoản chuyển xu |
| sam_loc | Biên nhận quyết toán từng ván trong settlements, kèm mức cược, người thắng và các khoản chuyển xu |

Các script tạo bảng còn thiếu và giữ dữ liệu đã có. Nếu trước đây đã chạy bản 001 trong một database tên khác, hãy chuyển các bảng cũ vào boardspace trước khi dùng. Khi cập nhật luật, thêm phiên bản mới và giữ phiên bản cũ cho lịch sử trận. Bảng tiles dùng số ô từ 0 theo engine. Số cạnh, đường ngang và nhóm màu bắt đầu từ 1. Cột resorts_to_win để NULL trên Magic.

## Render và Aiven MySQL

1. Tạo dịch vụ MySQL 8 trên Aiven. Lấy **Service URI** và chứng chỉ CA của dự án ở trang kết nối. Giữ nguyên host, cổng và mật khẩu đã mã hóa trong URI. Ứng dụng tự chọn database `boardspace` nếu URI dùng `/defaultdb`. Khi dùng bộ lọc IP của Aiven, cho phép các địa chỉ outbound của dịch vụ Render.
2. Trên Render chọn **New → Blueprint** và kết nối repo với nhánh `main`. [render.yaml](../render.yaml) khai báo một Web Service cho bản thử. Nhập hai giá trị bí mật trong Render, gồm `MYSQL_URL` chứa Service URI và `MYSQL_CA` chứa nguyên chứng chỉ PEM nhiều dòng. Không đưa mật khẩu hoặc chứng chỉ vào Git. Kết nối từ Render kiểm tra cả CA và tên máy chủ.
3. Khi `MYSQL_SETUP=true`, lệnh `npm run start:render` chạy tám script trên trước khi mở cổng. Tài khoản tạo dữ liệu cần quyền tạo năm database và các bảng liên quan. Có thể chạy riêng `npm run db:setup` ở máy quản trị có biến `MYSQL_URL` và `MYSQL_CA`. Nếu đã có dữ liệu, sao lưu trước khi nâng cấp.
4. Sau khi cài đặt, nên đổi `MYSQL_SETUP` thành `"false"` trong Blueprint và dùng tài khoản ứng dụng ít quyền hơn. Lúc đó máy chủ chỉ kiểm tra schema rồi khởi động. Cần quyền SELECT, INSERT, UPDATE, DELETE trong boardspace, SELECT, INSERT trên sam_loc.settlements và quyền Phỏm bên dưới.
5. Kiểm tra log có `MySQL schema ready`, mở `/healthz` và `/api/sam/tables` trên tên miền HTTPS của Render. Thử đăng ký, vào bàn từ hai trình duyệt và bật thoại. Dùng một instance. Free Web Service có thể ngủ khi không dùng, dữ liệu ván đang chơi chỉ nằm trong RAM.

**Lưu ý cho bản công khai.** Mã thử trong script 001 cho phép nhận xu không giới hạn. Xóa mã khi kết thúc thử nghiệm theo hướng dẫn cuối trang.

## Cấu hình Render thủ công

1. Kết nối repo, chọn Node.js, Build Command `npm ci`, Start Command `npm run start:render` sau khi đã nạp schema, Health Check Path `/healthz`. Dùng một instance. MySQL chạy ở dịch vụ có endpoint mà Render truy cập được.
2. Thêm biến bí mật `MYSQL_URL` theo mẫu `mysql://USER:PASSWORD@HOST:3306/boardspace`. Mã hóa URL cho ký tự đặc biệt trong tên và mật khẩu. Tài khoản chạy ứng dụng cần SELECT, INSERT, UPDATE, DELETE trong boardspace, SELECT, INSERT trên sam_loc.settlements và quyền Phỏm bên dưới. Máy chủ dùng TLS cho MySQL ngoài localhost. Nếu nhà cung cấp yêu cầu CA riêng, thêm nội dung PEM vào `MYSQL_CA`.
3. Deploy, mở trang qua HTTPS và chọn Đăng nhập → Đăng ký nhanh. Khi thiếu MYSQL_URL, chế độ khách vẫn hoạt động. Để chạy cục bộ có thể đặt biến trong .env rồi dùng `node --env-file=.env server.cjs`.

## Tiến lên miền Nam

Với bản Docker đã có dữ liệu, chạy [008_tien_len.sql](008_tien_len.sql) trước khi triển khai. Tài khoản ứng dụng cần quyền SELECT và INSERT trên `tien_len.settlements` cùng quyền ví hiện có. Không tạo ví phụ. Mã ván duy nhất bảo đảm mỗi lần quyết toán chỉ cập nhật ví một lần. Bàn chơi thử không ghi giao dịch.

Danh sách bàn công khai dùng `GET /api/tienlen/tables`. Khi tạo phòng qua WebSocket, chọn `game: "tienlen"`, số ghế 2–4, cược 10–50.000 xu/lá, cùng các tùy chọn `practice`, `listed`, `dutBa`. Bài trên tay chỉ gửi tới đúng người chơi cho đến khi kết thúc ván.

## Tin nhắn riêng

Với dịch vụ Docker đã có dữ liệu, chạy [007_private_messages.sql](007_private_messages.sql) một lần trước khi triển khai. Bảng mới thuộc `boardspace`. Chỉ hai người đã kết bạn được gửi và đọc tin. Khi hủy kết bạn, khóa ngoại xóa luôn lịch sử chung.

Từng tin hết hạn sau 72 giờ kể từ lúc gửi. Truy vấn lịch sử và bản xem trước loại bỏ ngay tin hết hạn. Máy chủ xóa bản ghi hết hạn lúc khởi động và mỗi phút khi đang chạy.

Trên Render Free, để dọn cả lúc ứng dụng ngủ, kiểm tra `SELECT @@event_scheduler` trong Workbench. Nếu kết quả là `ON` và tài khoản quản trị có quyền `EVENT`, chạy thêm [private_message_cleanup.sql](private_message_cleanup.sql) sau bản 007. Lệnh `npm run db:setup` cũng cài lịch này khi MySQL cho phép. Nếu dịch vụ không hỗ trợ lịch, ứng dụng dọn phần tồn đọng khi thức dậy.

## API tài khoản

Các POST dùng JSON với Content-Type application/json. Username dài 3–16 ký tự ASCII gồm chữ, số và dấu gạch dưới, không phân biệt hoa thường. Mật khẩu dài 8–128 ký tự. Máy chủ dùng scrypt, salt riêng và cookie HttpOnly. Phiên hết hạn sau 30 phút không thao tác. Thời hạn lưu ở `account_sessions.expires_at` và trên cookie, không cần đổi schema. Khi nâng cấp từ bản dùng phiên 7 ngày, người chơi cần đăng nhập lại một lần.

| Endpoint | Dữ liệu và kết quả |
|---|---|
| POST /api/register | `{"username":"player01","password":"example-only"}` → 201 và đăng nhập. Tên đã có trả 409 |
| POST /api/login | Cùng định dạng → 200 hoặc 401 |
| GET /api/session | Trả id, username, name, avatar hoặc null. Header `X-Session-Ms` cho biết thời gian còn lại. Nếu có ghế, `X-Resume-Room` hoặc `X-Active-Room` cho biết mã phòng đã ngắt kết nối hoặc vẫn đang mở |
| POST /api/activity | `{}` → gia hạn phiên còn hiệu lực khi có thao tác. Phiên hết hạn trả 401. Các yêu cầu GET không gia hạn phiên |
| POST /api/profile | `{"name":"Minh","avatar":7}` → tên hiển thị và avatar. Chỉ số từ -1 tới 15 |
| POST /api/logout | `{}` → xóa phiên hiện tại |
| GET /api/social | Số dư, danh sách bạn, yêu cầu và lời mời còn hiệu lực |
| POST /api/friend | `{"username":"player02","action":"add"}`. Các thao tác khác gồm accept và remove |
| POST /api/message | `{"username":"player02","text":"Xin chào!"}` gửi tin riêng tối đa 500 ký tự. Mỗi tài khoản được gửi tối đa 60 tin trong một phút |
| POST /api/messages | `{"username":"player02"}` trả tối đa 50 tin gần nhất theo thứ tự thời gian, đánh dấu đã đọc và không gia hạn phiên. Thêm `before` hoặc `after` là ID tin dạng chuỗi để phân trang |
| POST /api/invite | `{"username":"player02","code":"ABCD2345"}`. Người gửi phải ở phòng còn ghế và hai người đã kết bạn |
| POST /api/gift | `{"code":"..." }` → số xu được cộng, hoặc lỗi hết hạn, hết lượt tài khoản hoặc hết lượt toàn hệ thống |

## Thưởng đăng nhập

Để đồng bộ giá nguyên tố cho bản đồ Phép thuật đã có, chạy [006_magic_prices.sql](006_magic_prices.sql) trên Aiven. Script chỉ cập nhật giá cơ sở của 17 ô nguyên tố ở phiên bản bản đồ đầu tiên.

Để bật thưởng đăng nhập sau khi đã chạy 001–004, chạy [005_daily_login.sql](005_daily_login.sql) trên Aiven. Khóa chính của bảng `boardspace.daily_login_rewards` gồm tài khoản và ngày tại Việt Nam. Ghi nhận thưởng và cộng tiền vào ví dùng chung nằm trong cùng giao dịch đăng nhập.

## Cập nhật Phỏm

Với hệ thống đang chạy Sâm lốc, mở [004_phom.sql](004_phom.sql) trong MySQL Workbench trên cùng máy chủ Aiven và chạy toàn bộ file một lần trước khi triển khai. Kết quả cần có `phom_tables = 4` và `shared_wallet = 1`. Giữ nguyên `MYSQL_URL` và CA. Nếu tách tài khoản chạy ứng dụng, cấp SELECT và INSERT trên `phom.*` cùng quyền UPDATE trên `phom.rooms` để ghi nhận lại cùng phòng. Tài khoản này cũng cần các quyền ví chung ở trên.

Danh sách bàn công khai dùng `GET /api/phom/tables`. Các phòng đang mở, bài trên tay và nọc nằm trong bộ nhớ một máy chủ. Khi kết thúc ván tính xu, máy chủ ghi phòng lần đầu vào `phom.rooms`, kết quả vào `phom.settlements`, các ghế tham gia vào `phom.hand_players` và các khoản chuyển vào `phom.transfers`. Tất cả nằm trong cùng giao dịch với việc cập nhật `boardspace.wallets`. UUID của ván ngăn ghi tiền hai lần. Phòng thử không ghi vào cơ sở dữ liệu. Khởi động lại khi đang chơi sẽ hủy ván chưa lưu.

## Cập nhật Sâm lốc

Với máy chủ đã chạy bản trước, chạy lại **001** và **003** theo thứ tự trước khi khởi động bản mới. Tài khoản cũ chưa có ví được cấp 5.000 xu một lần. Tài khoản mới nhận xu lúc đăng ký và đăng nhập tự động. Dùng một instance Render. Phòng, ván chưa kết thúc, ghế đang giữ và lời mời tồn tại trong RAM. Khởi động lại giữa ván sẽ hủy ván đó. Bàn tính xu ghi biên nhận và cập nhật ví trong cùng giao dịch MySQL. Mã ván duy nhất ngăn quyết toán lặp. Bot có thể thắng hoặc thua xu với người thật và không có ví riêng. Xu chỉ dùng trong game.

Mã thử nghiệm cấp 1.000.000 xu mỗi lần nhập, không giới hạn. Có thể xóa khi kết thúc thử nghiệm bằng lệnh sau. Chạy lại 001 sẽ không tạo lại mã đã xóa.

```sql
DELETE FROM boardspace.gift_codes WHERE code='TESTCODEBYQUYNHDAYNAY8888';
```

Mỗi mã `1MFREEGIFT` và `2MFREEGIFT` tặng lần lượt 1.000.000 và 2.000.000 xu, tối đa hai lần mỗi tài khoản và 20 lượt toàn hệ thống cho từng mã. Hạn cuối là 23:59:59 ngày 28/12/2026 giờ Việt Nam. Cột expires_utc lưu mốc bắt đầu hết hạn theo UTC. Bảng gift_claims giữ lịch sử nhận quà.

Đặt `TEST_MYSQL_URL` trỏ vào MySQL thử nghiệm đã nạp schema để `npm test` chạy cả các kiểm thử tạo tài khoản, kết bạn, hạn mức quà và quyết toán. Kiểm thử tạo dữ liệu mẫu, nên dùng cơ sở dữ liệu riêng.


## Ví xu dùng chung

Mọi game bài dùng chung số dư trong `boardspace.wallets`. Mỗi game ghi biên nhận duy nhất cho ván và gọi `settlePlayers(db, players)` trong cùng giao dịch với biên nhận. Mỗi phần tử của `players` gồm `id` tài khoản và `delta` xu nguyên do máy chủ tính. Khi gặp biên nhận cũ, bỏ qua toàn bộ lượt quyết toán. Tiền trong ván Cờ tỷ phú vẫn tính riêng.

Mã `chonxinchao` tặng 5.000.000 xu, tối đa một lần cho mỗi tài khoản và 50 lần toàn hệ thống, không có hạn dùng. Máy chủ dùng chung dấu mốc `chonxinchao-v1` với tập lệnh SQL để bổ sung mã lúc nhập trên hệ thống đã có bảng gift_batches. Chạy lại SQL không đặt lại lượt nhận và không khôi phục mã quản trị viên đã xóa.
