# Chốn xin chào Play!

City Fortune (Cờ tỷ phú) hỗ trợ chơi tại máy và chơi online trong phòng riêng. Mỗi phòng dùng một trong bốn bản đồ, có 4–6 ghế và hỗ trợ bot. Tên hiển thị do người chơi tự chọn. Có thể chơi khách hoặc đăng ký bằng tên đăng nhập và mật khẩu. Xem [hướng dẫn MySQL và Render](database/README.md) để bật tài khoản.

Để triển khai bản thử trên [Render](https://dashboard.render.com/blueprint/new?repo=https://github.com/Vozwer18/BoardSpaceFUN) với [Aiven MySQL](https://console.aiven.io/), xem [cấu hình Render và Aiven](database/README.md#render-và-aiven-mysql). Cấu hình dùng một dịch vụ Node cho giao diện, phòng online và thoại.

## Chạy thử

Dùng Node.js 22.1 trở lên và npm.

```sh
npm ci
npm test
npm start
```

Mở [localhost:3000](http://localhost:3000). Biến môi trường `PORT` thay đổi cổng. Để thử trên một máy, mở hai cửa sổ độc lập, tạo phòng trong cửa sổ đầu và nhập mã trong cửa sổ còn lại.

## Tiến lên miền Nam

Chạy [008_tien_len.sql](database/008_tien_len.sql) một lần trên máy chủ MySQL đã có bảng tài khoản và ví trước khi triển khai. Bàn 2–4 người hỗ trợ chơi thử với máy, phòng riêng, vào nhanh, xem giữa ván, mời bạn và thoại. Bàn tính xu dùng ví chung, yêu cầu số dư tối thiểu bằng 20 lần mức cược một lá.

- Mỗi người 13 lá. Ván đầu mở bằng 3♠ hoặc bộ có 3♠. Từ ván sau người Nhất mở vòng tùy ý. Lượt đi ngược chiều kim đồng hồ, 15 giây mỗi lượt.
- Khi cùng loại và độ dài, so lá cao nhất theo giá trị rồi chất ♠ < ♣ < ♦ < ♥. Sảnh nhận A–2–3… và 2–3–4… theo lá cuối, không nhận K–A–2. Đôi thông không chứa 2.
- 3 đôi thông chặt một heo. Tứ quý chặt thêm đôi heo và 3 đôi thông. 4 đôi thông chặt cả những bộ trên và có thể chặt ngoài lượt, kể cả đã bỏ. Hàng lớn chặt hàng nhỏ cùng loại. Chặt chồng chỉ thu một lần, người bị chặt cuối trả toàn bộ cho người chặt cuối.
- Nhất thu tiền bài còn lại. Cóng nhân đôi tiền bài, đút 3♠ lẻ nếu bật nhân đôi tiếp. Phạt chặt và thối tính riêng theo mức cược. Heo đen ×2, heo đỏ ×4 mỗi lá, 3 đôi thông ×6, tứ quý ×8, 4 đôi thông ×10. Một lá chỉ thuộc một bộ phạt thối. Thiếu xu trả tối đa số dư, chia theo tỷ lệ.
- Tới trắng thu 13 × 3 lần cược mỗi đối thủ. Sảnh rồng A–Q, 2–K hoặc 3–A, tứ quý 2, tứ quý 3 ván đầu, 5–6 đôi thông hoặc 6 đôi bất kỳ đều hợp lệ. Nếu nhiều người đạt, xét từ người mở ván theo chiều đánh.

## Trò chuyện và thưởng đăng nhập

Ở sảnh, đăng nhập rồi bấm ảnh đại diện hoặc tên một người đã kết bạn để nhắn riêng. Mục **Trò chuyện** hiển thị tin gần nhất và dấu báo chưa đọc. Mỗi tin được giữ 72 giờ kể từ lúc gửi. Hủy kết bạn sẽ xóa cuộc trò chuyện của cả hai người.

Nếu đã có cơ sở dữ liệu, chạy [007_private_messages.sql](database/007_private_messages.sql) trong MySQL Workbench trước khi cập nhật máy chủ. Xem [cách dọn tin khi Render ngủ](database/README.md#tin-nhắn-riêng).

Trong cả bốn game, bấm bong bóng để gửi tối đa 100 ký tự hoặc mặt cười để gửi sticker riêng cho game. Tin nhắn chỉ hiện tạm thời trong bàn.

Chạy [005_daily_login.sql](database/005_daily_login.sql) một lần trên cơ sở dữ liệu hiện có trước khi triển khai. Mỗi tài khoản được cộng 5.000 xu khi đăng nhập bằng mật khẩu lần đầu trong ngày theo giờ Việt Nam. Khoản này tách riêng với số dư khởi tạo 5.000 xu. Khách và phiên tự khôi phục không được thưởng.

## Nguyên tố trên bản đồ Phép thuật

Mỗi ô nguyên tố có giá 1.250 GEM. Đất giảm 0,5 hệ số thuê tại tối đa ba thành phố đối thủ. Lửa tăng 0,5 tại tối đa hai thành phố của bạn. Hai hiệu ứng cộng dồn với lễ hội, độc quyền và sự kiện. Mỗi hai lần trở lại ô tương ứng, bạn có thể chọn lại. Gió cho chọn −1, 0 hoặc +1 bước trước khi tung. Khiên Nước hồi sau hai lần trở lại ô Nước kể từ khi mất khiên. Bán nguyên tố sẽ mất hiệu ứng. Mua lại sẽ kích hoạt lại từ đầu.

## Xếp bài

Bấm **Xếp bài** để đổi giữa thứ tự tăng dần và cách xếp theo nhóm. Sâm lốc ưu tiên sảnh, bộ ba và tứ quý, sau đó đến đôi và bài lẻ. Phỏm xếp các phỏm hợp lệ trước, tiếp theo là cạ rồi đến bài rác. Kiểu xếp của mỗi trò được giữ riêng trong trang đang mở. Thao tác này giữ các lá đang chọn và chỉ thay đổi thứ tự hiển thị trên máy của bạn.

## Phỏm

Chọn **Trò chơi bài → Phỏm** để tạo bàn riêng hoặc vào bàn công khai. Chọn bàn 2, 3 hoặc 4 ghế. Có thể bắt đầu khi có ít nhất hai người, kể cả máy. Bàn chơi thử dùng được cho khách. Bàn tính xu dùng ví tài khoản, cược cơ bản 10–50.000 xu, số dư tối thiểu ×20 như Sâm lốc. Trước khi chơi tính xu, chạy [004_phom.sql](database/004_phom.sql) trên máy chủ có ví chung.

- Người thắng ván trước đi đầu. Nếu chưa có người thắng, máy chọn ngẫu nhiên. Ván đi ngược chiều kim đồng hồ, mỗi thao tác có 15 giây, máy đi thay khi hết giờ.
- Mỗi phỏm chứa tối đa một lá ăn. Có sẵn ba lá J thì có thể ăn J thứ tư. Nếu một lá J đã ăn, chỉ được ăn thêm khi xếp hai lá ăn vào hai phỏm riêng, mỗi phỏm có ít nhất ba lá và không dùng chung lá nào. Ví dụ, dây 3–4–5–6–7–8 đồng chất cho phép ăn 4 và 7 vì tách được thành 3–4–5 và 6–7–8.
- Ăn hoặc bốc nọc rồi chọn một lá để đánh. Bài ăn và phỏm đã hạ dùng chung một vị trí. Lá ăn nằm ngang, khi hạ chuyển vào bộ và giữ viền xanh. Chồng nọc chỉ hiện số lá còn lại. Máy chủ chặn việc đánh lá đã ăn hoặc phá phỏm bắt buộc. Có thể xếp A–2–3 và Q–K–A. Khi ăn, các chồng bài đánh xoay một ghế. Bàn 2, 3 và 4 người có lần lượt 33, 24 và 15 lá nọc. Nếu không ai Ù, tính điểm khi mỗi người có 4 lá đã đánh trước mặt sau khi xoay. Lúc đó nọc còn lần lượt 26, 13 và 0 lá. Trước khi đánh lá thứ tư, chọn các lá rồi bấm **Hạ phỏm** hoặc dùng **Hạ tự động**, bấm **Gửi** để gửi các lá phù hợp rồi đánh lá cuối. Nếu đã hạ nhưng sau khi xoay còn 3 lá trước mặt, bạn vẫn được đánh tiếp khi đến lượt.
- Tiền ăn thường lần lượt ×1, ×2, ×3. Ăn chốt ×4. Khi không ai Ù, nhì, ba, tư trả ×1, ×2, ×3. Móm trả ×5 thay tiền thứ hạng. Bằng điểm hay cùng móm thì hạ trước xếp trên.
- Ù thường, Ù khan và Ù gửi thu ×5 mỗi nhà, Ù tròn ×10. Chủ bàn có thể tắt Ù khan hoặc đền chốt. Người cho ăn ba cây phải đền thay cả bàn. Nếu không có trường hợp này và bật đền chốt, người bị ăn chốt gần nhất đền thay. Các khoản ăn cây tính riêng, tổng số xu trả giới hạn ở số dư đầu ván và chia theo tỷ lệ.

## Sâm lốc

Vào **Trò chơi bài → Sâm lốc**, chọn 4 hoặc 5 ghế, mức cược 10–50.000 xu/lá. Chủ bàn dùng nút +/− Máy ở từng ghế. Có thể bắt đầu từ hai người kể cả máy. Khách chơi thử. Tài khoản đăng nhập có thể chọn chơi thử hoặc tính xu. Bàn tính xu yêu cầu số dư tối thiểu bằng 20 lần mức cược mỗi lá cho cả hai cỡ bàn. Một tài khoản chỉ tham gia một bàn tính xu cùng lúc.

- **Danh sách bàn** cập nhật mỗi 4 giây. Chọn bàn 4 hoặc 5 ghế, chơi thử hoặc tính xu. Số ghế đã dùng bao gồm máy và ghế đang được giữ khi mất kết nối. Số máy ghi riêng. Bấm **Vào** để chọn một bàn còn chỗ.
- **Vào nhanh** chọn bàn công khai phù hợp còn ghế với mức cược thấp nhất trong bộ lọc. Nếu bằng cược thì ưu tiên bàn đông hơn. Kiểm tra mức cược trước khi bấm **Sẵn sàng**.
- **Vào bằng mã phòng** nhận 8 ký tự, có thể kèm dấu gạch ngang. Bấm mã trong sảnh hoặc trong ván để sao chép. Bỏ chọn **Hiển thị trong danh sách bàn** lúc tạo để chỉ chia sẻ mã hoặc liên kết với bạn bè.
- **Trò chuyện thoại** nối vào đúng bàn, giữ cuộc gọi khi bắt đầu ván. Bấm tai nghe để quản lý mic và loa.

- **Xem** giữ ghế ở bàn đang chơi. Người xem không thấy bài trên tay người khác và sẽ được chia bài từ ván tiếp theo. Bấm ảnh người chơi để xem số xu của tài khoản. Chủ bàn có thể mời người khác ra, có hiệu lực khi ván đang chơi kết thúc.
- **Sẵn sàng** ngay trên kết quả để chơi tiếp. Ván mới bắt đầu sau 7 giây hoặc sớm hơn nếu mọi người đã sẵn sàng. Người thắng đi trước nếu không ai báo Sâm. Nếu họ rời bàn, quyền này chuyển cho người kế tiếp theo thứ tự ghế.
- **Thanh toán** giới hạn tổng tiền trả của mỗi người ở số dư đầu ván. Nếu thiếu xu, chia theo tỷ lệ các khoản phải trả và ưu tiên phần dư lớn nhất khi làm tròn đến xu nguyên. Người thiếu mức tối thiểu sẽ rời bàn trước ván mới.

Máy chủ chia mỗi người 10 lá, chỉ gửi bài riêng tới đúng ghế và cho 10 giây báo Sâm. Sảnh có thể bắt đầu từ A–2–3 hoặc 2–3–4 và kéo dài. Sảnh kết thúc bằng A cao nhất, K–A–2 không hợp lệ. Mỗi lượt có 15 giây. Có thể dùng **Gợi ý**, chọn từng lá rồi **Đánh bài** hoặc **Bỏ lượt**. Xem **Luật chơi** để biết cách tính xu. Máy đánh thay khi quá giờ hoặc rời bàn giữa ván. Kết quả vẫn được tính vào ví nếu rời bàn tính xu.

## Bạn bè và lời mời

Sau khi đăng nhập, mở **Bạn bè**, nhập tên đăng nhập của bạn mình và gửi yêu cầu. Khi người kia đồng ý, cả hai có thể dùng **Mời bạn → Mời ngay** trong sảnh online của Phỏm, Sâm lốc và Cờ tỷ phú. Lời mời hết hạn sau hai phút hoặc khi phòng đóng, đầy hay bắt đầu ván. Nút mời cũng cho phép sao chép liên kết.

## Cờ tỷ phú online

1. Chọn **Cờ tỷ phú → Tạo phòng**. Chọn bản đồ, số ghế, kiểu đội và thời lượng rồi bấm **Tạo phòng online**. Nhập tên hiển thị.
2. Bấm **Mời bạn** để mời nhanh hoặc sao chép liên kết. Người khác cũng có thể chọn **Vào phòng** rồi nhập mã 8 ký tự. Chỉ chia sẻ mã với nhóm của bạn.
3. Chọn ghế trống và linh vật. Chủ phòng có thể chỉnh luật, thêm hoặc bớt bot. Chỉnh luật sẽ yêu cầu mọi người xác nhận lại.
4. Khi có ít nhất hai bên đối đầu và tất cả khách đều **Sẵn sàng**, chủ phòng bấm **Bắt đầu**. Ghế trống có thể để nguyên. Khi ván đã bắt đầu, chỉ người có ghế mới có thể kết nối lại.
5. Máy chủ quản lý xúc xắc, thời gian, lượt, thẻ cơ hội, giao dịch, đấu giá và kết quả. Mỗi người tự chọn VI hoặc EN. Quá 15 giây chưa tung xúc xắc, máy chơi thay. Mỗi lựa chọn trên thẻ Cơ hội có 15 giây riêng, kể cả khi máy đang chơi thay. Các lựa chọn khác có tối đa 30 giây, riêng thao tác trước khi tung dùng chung thời gian tung. Chạm vào màn hình để lấy lại quyền chơi.

Ô Xuất phát nằm dưới cùng trên bàn 4, 5 và 6 người. Khi dừng ở thành phố của đối thủ, bạn trả tiền thuê trước rồi có thể chọn **Mua lại** với giá bằng 1,8 lần tổng giá trị đất và công trình. Chủ cũ nhận tiền bán, nhà giữ nguyên cấp. Khiên chặn một lần mua lại. Quyền này không áp dụng cho đồng đội, khu nghỉ dưỡng, nguyên tố hoặc chuyến Du lịch thế giới chỉ tính tiền thuê.

Thuế bằng 10% giá trị tài sản cố định. Móc túi lấy 10% tiền mặt. Bị lừa đảo lấy 15% tổng tài sản như trên bảng thông tin người chơi, kể cả giá trị nhà đất sau khi trừ nợ. Bàn 4 người có 2 thẻ lừa đảo, bàn 5 và 6 người có 3 thẻ. Ô mất điện chuyển màu đen và hiển thị số lượt chung còn lại trước khi thu tiền thuê trở lại.

Xác suất tung đôi là 23/300 (khoảng 7,67%). Nếu tổng điểm trùng một trong ba lần tung gần nhất của bạn hoặc của bàn, máy lấy lại kết quả một lần trong cùng loại đôi hoặc không đôi. Mũi tên đánh dấu ô đích sau khi tung. Nếu cần chọn nhánh, mũi tên xuất hiện khi đã xác định được đường đi.

Máy chủ giữ ghế và phiên đăng nhập trong **30 phút kể từ thao tác cuối**. Đọc dữ liệu bạn bè, cập nhật bàn, tự kết nối lại và lượt do máy đánh thay không gia hạn phiên. Hết hạn, người chơi tự đăng xuất. Nếu chủ động rời phòng hoặc đăng xuất, người chơi mất quyền quay lại ghế ngay.

Khi mất mạng, trình duyệt thử kết nối lại. Mở lại trang trong thời hạn trên sẽ đưa người chơi về đúng phòng chờ hoặc ván online còn diễn ra. Tài khoản có thể đăng nhập lại từ trình duyệt khác. Nếu ghế vẫn mở ở tab khác, chọn **Trở lại bàn** để chuyển sang tab mới. Khách cần dùng lại cùng trình duyệt và giữ dữ liệu trang.

Đồng hồ ván vẫn chạy khi người chơi mất kết nối. Khi hết hạn, phòng chờ trả ghế trống, còn trong ván máy có thể đánh thay. Bàn cược cần quyết toán ván hiện tại trước khi giải phóng ví. Trạng thái phòng nằm trong bộ nhớ máy chủ nên không thể khôi phục phòng đã đóng hoặc đã mất khi Render khởi động lại.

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
