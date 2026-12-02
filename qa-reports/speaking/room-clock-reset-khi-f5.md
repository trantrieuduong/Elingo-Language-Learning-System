### Mô tả (Description)
Trong phòng luyện nói `/speaking/room/:roomCode`, khi một thành viên nhấn `F5` tải lại trang để khôi phục vào lại phòng, đồng hồ đếm thời gian (`RoomClock`) phía thành viên đó bị đặt lại về `0:00` thay vì tiếp tục chạy đồng bộ với thời gian phòng.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Tài khoản B tạo phòng `UDHLTK` và tài khoản C tham gia phòng
2. Chờ khoảng 55 giây để đồng hồ phòng đạt gần `1:00`
3. Tại trình duyệt của tài khoản C, nhấn `F5` tải lại trang `/speaking/room/UDHLTK`
4. So sánh đồng hồ (`RoomClock`) giữa màn hình của B và màn hình của C

### Hành vi hiện tại (Current Behavior)
Sau khi tải lại trang và vào lại phòng thành công, đồng hồ trên màn hình của B hiển thị `1:06`, trong khi đồng hồ trên màn hình của C hiển thị `0:09` (bắt đầu đếm lại từ `0:00`).

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
Đồng hồ phòng (`RoomClock`) không nhảy về `0:00` khi `F5`, chạy đồng bộ tương đối với thời gian phòng (`createdAt`/`startedAt`) ở tất cả thành viên.

### Mức độ ảnh hưởng (Impact)
- Thời gian hiển thị giữa các thành viên bị lệch sau khi tải lại trang.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/speaking/room/UDHLTK
Mức độ: Trung bình.
