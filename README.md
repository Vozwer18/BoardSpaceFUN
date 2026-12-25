# BoardSpaceFUN

City Fortune (Cờ tỷ phú) hỗ trợ chơi tại máy và chơi online trong phòng riêng. Mỗi phòng dùng một trong bốn bản đồ, có 4–6 ghế và hỗ trợ bot. Tên hiển thị do người chơi tự chọn. Có thể chơi khách hoặc đăng ký bằng tên đăng nhập và mật khẩu. Xem [hướng dẫn MySQL và Render](database/README.md) để bật tài khoản.

## Chạy thử

Dùng Node.js 22.1 trở lên và npm.

```sh
npm ci
npm test
npm start
```

Mở [localhost:3000](http://localhost:3000). Biến môi trường `PORT` thay đổi cổng. Để thử trên một máy, mở hai cửa sổ độc lập, tạo phòng trong cửa sổ đầu và nhập mã trong cửa sổ còn lại.

## Chơi online

1. Chọn **Cờ tỷ phú → Tạo phòng**. Chọn bản đồ, số ghế, kiểu đội và thời lượng rồi bấm **Tạo phòng online**. Nhập tên hiển thị.
2. Bấm **Mời bạn** để sao chép liên kết. Người khác cũng có thể chọn **Vào phòng** rồi nhập mã 8 ký tự. Chỉ chia sẻ mã với nhóm của bạn.
3. Chọn ghế trống và linh vật. Chủ phòng có thể chỉnh luật, thêm hoặc bớt bot. Chỉnh luật sẽ yêu cầu mọi người xác nhận lại.
4. Khi có ít nhất hai bên đối đầu và tất cả khách đều **Sẵn sàng**, chủ phòng bấm **Bắt đầu**. Ghế trống có thể để nguyên. Khi ván đã bắt đầu, chỉ người có ghế mới có thể kết nối lại.
5. Máy chủ quản lý xúc xắc, thời gian, lượt, thẻ cơ hội, giao dịch, đấu giá và kết quả. Mỗi người tự chọn VI hoặc EN. Quá 15 giây chưa tung xúc xắc, máy chơi thay. Các lựa chọn khác có tối đa 30 giây, riêng thao tác trước khi tung dùng chung thời gian tung. Chạm vào màn hình để lấy lại quyền chơi.

Nếu mất mạng, trình duyệt tự kết nối lại. Tải lại **cùng thẻ** sẽ dùng thông tin ghế trong `sessionStorage`. Máy chủ giữ ghế 90 giây sau khi phát hiện ngắt kết nối. Đồng hồ ván vẫn chạy. Khi người chơi chủ động rời hoặc hết hạn giữ ghế, ghế trống trở lại ở sảnh hoặc bot tiếp quản trong ván. Quyền chủ phòng được chuyển cho người còn lại. Phòng đóng khi không còn người chơi thật.

**Chơi nhanh** và **Chơi tại máy** vẫn dùng luật chơi cục bộ.

## Thoại

Trong phòng online, bấm biểu tượng tai nghe rồi chọn **Vào phòng thoại**. Chỉ thành viên có ghế trong phòng mới tham gia được. Mặc định chỉ nghe. Chọn **Bật mic** và cấp quyền khi muốn nói. Nút loa điều khiển tiếng thoại riêng với hiệu ứng trò chơi. Nếu kết nối game bị ngắt, cần vào lại kênh thoại.

Khi chơi tại máy, nút tai nghe cho phép tạo hoặc vào phòng thoại độc lập tối đa 6 người với mã 10 ký tự. Ai biết mã riêng này đều có thể tham gia cuộc gọi.

## Đưa lên máy chủ

Chạy một tiến trình Node bằng `npm start` hoặc dùng Docker.

```sh
docker build -t boardspacefun .
docker run -d --name boardspacefun -p 127.0.0.1:3000:3000 boardspacefun
```

Nếu mạng nội bộ dùng chứng chỉ CA riêng, truyền bộ chứng chỉ tin cậy cho bước cài thư viện bằng `docker build --secret id=extra_ca,src=/etc/ssl/certs/ca-certificates.crt -t boardspacefun .`. Thay đường dẫn nếu cần. Chứng chỉ chỉ được gắn trong lúc dựng ảnh.

- Phục vụ trang ở đường dẫn gốc của một tên miền HTTPS mà cả nhóm truy cập được. Mic cần HTTPS hoặc localhost. GitHub Pages chỉ phục vụ tệp tĩnh, không chạy được máy chủ phòng.
- Chuyển tiếp cả HTTP và WebSocket tại `/game` và `/voice` đến cùng tiến trình. Giữ nguyên `Host`, `Origin`, chuyển tiếp `Upgrade` và `Connection`. Máy chủ gửi ping mỗi 20 giây. Đặt thời gian chờ của proxy ít nhất 60 giây. Dùng `GET /healthz` để kiểm tra tiến trình.
- Chạy một bản máy chủ liên tục. Phòng và ván chơi nằm trong bộ nhớ, mất khi tiến trình khởi động lại. Tránh tự động ngủ hoặc nhân bản tiến trình khi chưa có lưu trữ dùng chung.
- Bản thử giới hạn 100 phòng chơi và 300 kết nối WebSocket, mỗi người dùng thêm một kết nối khi bật thoại. Đây là giới hạn cấu hình, chưa phải kết quả đo tải. Cần giới hạn tần suất kết nối ở proxy và đo tải trước khi mở rộng.
- Máy chủ chuyển tiếp âm thanh mono 16 kHz theo từng gói 20 ms và không ghi âm. HTTPS/WSS bảo vệ kết nối từ thiết bị đến máy chủ. Máy chủ có thể đọc âm thanh khi chuyển tiếp.
