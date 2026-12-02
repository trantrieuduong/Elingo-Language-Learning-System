### Mô tả (Description)
Khi đang ở trong phòng luyện nói và rời màn hình phòng bằng liên kết điều hướng SPA trong ứng dụng sang `/speaking` hoặc sang trang khác rồi quay lại `/speaking`, banner `"Quay lại phòng"` không hiển thị tại sảnh và nút `Tạo phòng` không bị khóa, dù máy chủ vẫn đang giữ chỗ của người dùng trong phòng (chờ 20 giây).

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Tài khoản B (Host) và tài khoản C (Guest) đang cùng ở trong phòng `UDHLTK`
2. Tài khoản C nhấn liên kết `Speaking` (`/speaking`) trong ứng dụng để rời màn hình phòng
3. Quan sát sảnh `/speaking` của C và danh sách thành viên trên màn hình của B

### Hành vi hiện tại (Current Behavior)
- Trên màn hình của B: thành viên C hiển thị trạng thái `"Connection lost, waiting…"` (máy chủ vẫn giữ chỗ trong 20 giây).
- Trên sảnh `/speaking` của C: không thấy banner `"Quay lại phòng"`, và nút `Tạo phòng` vẫn ở trạng thái bật (`disabled: false`).

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
Khi người dùng vẫn còn chỗ trong phòng (đang trong thời gian chờ 20 giây), sảnh `/speaking` hiển thị banner `"Quay lại phòng"` cùng nút quay lại và khóa các nút tạo/vào phòng khác.

### Mức độ ảnh hưởng (Impact)
- Người dùng không có lối tắt quay lại phòng từ sảnh khi lỡ bấm chuyển trang trong lúc đang nói.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/speaking
Mức độ: Trung bình.
