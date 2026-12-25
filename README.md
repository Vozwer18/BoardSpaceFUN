# BoardSpaceFUN

City Fortune hỗ trợ chơi trên cùng thiết bị với người chơi khác hoặc bot. Phòng thoại kết nối tối đa 6 thiết bị, độc lập với số ghế và bot trên bàn cờ. Vị trí quân, giao dịch và lượt chơi chưa đồng bộ giữa các thiết bị.

## Chạy trò chơi

Dùng Node.js 22.1 trở lên và npm.

```sh
npm ci
npm start
```

Mở [localhost:3000](http://localhost:3000). Có thể đặt biến môi trường `PORT` để đổi cổng. Chạy `npm test` để kiểm tra luật chơi và máy chủ thoại.

## Trò chuyện trong phòng

1. Trong Cờ tỷ phú, nhấn biểu tượng tai nghe trên thanh trên cùng. Nhập tên và chọn **Tạo phòng thoại**.
2. Chia sẻ liên kết mời hoặc mã 10 ký tự với nhóm. Người nhận mở liên kết hoặc chọn **Vào phòng thoại** và nhập mã.
3. Phòng bắt đầu ở chế độ chỉ nghe. Chọn **Bật mic** rồi cấp quyền cho trình duyệt. Nút mic cạnh tai nghe cho phép bật tắt ngay giữa ván. Nút loa chỉ điều khiển tiếng trò chuyện.
4. Đóng bảng thoại để trở lại game. Chọn **Rời phòng thoại** để ngắt cuộc gọi. Mã hết hiệu lực khi tất cả thành viên đã rời phòng.

Chỉ chia sẻ mã với người tin cậy. Ai có mã và truy cập được máy chủ đều có thể nghe và nói trong phòng. Tên hiển thị do người tham gia chọn.

## Chạy cho nhiều thiết bị

Cần một địa chỉ HTTPS mà tất cả người tham gia đều truy cập được. Đặt máy chủ Node phía sau reverse proxy hỗ trợ WebSocket. Chuyển tiếp đường dẫn `/voice` cùng các header `Host`, `Upgrade` và `Connection` tới cùng tiến trình Node phục vụ trang web. GitHub Pages hoặc máy chủ tệp tĩnh chỉ chạy được phần game.

Máy chủ lưu danh sách thành viên trong bộ nhớ và chuyển tiếp âm thanh mono 16 kHz theo từng gói 20 ms. HTTPS/WSS bảo vệ kết nối từ trình duyệt tới máy chủ. Máy chủ có thể đọc âm thanh khi chuyển tiếp và không ghi âm. Các phòng mất khi tiến trình khởi động lại.
