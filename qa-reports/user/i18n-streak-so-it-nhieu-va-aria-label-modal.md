### Mô tả (Description)
Trên trang Hồ sơ (`/profile`), nhãn `"DAYS STREAK"` chưa được dịch sang Tiếng Việt, giao diện Tiếng Anh hiển thị sai ngữ pháp số ít (`"1 days"`, `"1 badges earned"`), và các nút icon đóng modal / ẩn-hiện mật khẩu trong các modal tài khoản thiếu `aria-label`.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Đăng nhập và truy cập `https://elingo.pro/profile` ở chế độ Tiếng Việt (`VI`)
2. Quan sát khối `Chuỗi học tập (Streak)`
3. Mở modal `Đổi mật khẩu` (hoặc `Chỉnh sửa hồ sơ`, `Cập nhật email`) và kiểm tra `aria-label` của nút `"close"` và nút `"visibility"`
4. Chuyển ngôn ngữ sang Tiếng Anh (`EN`) và quan sát `Chuỗi học tập` và `Bộ sưu tập huy hiệu` (khi người dùng có 1 ngày streak / 1 huy hiệu)

### Hành vi hiện tại (Current Behavior)
- Ở Tiếng Việt (`VI`): khối Streak hiển thị `"1 DAYS STREAK"` (tiếng Anh).
- Ở Tiếng Anh (`EN`): hiển thị `"Longest streak: 1 days"`, `"Checked in 1 days this month"`, `"1 badges earned"`.
- Trong modal `Đổi mật khẩu`: nút đóng (`close`) và 3 nút ẩn/hiện mật khẩu (`visibility`) đều có `aria-label` là `null`.

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
- Ở Tiếng Việt (`VI`): `"DAYS STREAK"` được dịch sang Tiếng Việt (ví dụ `"NGÀY LIÊN TIẾP"`).
- Ở Tiếng Anh (`EN`): chia số ít đúng ngữ pháp (`"1 day"`, `"1 badge earned"`).
- Các nút icon đóng modal và ẩn/hiện mật khẩu có `aria-label` mô tả rõ chức năng theo ngôn ngữ đang chọn.

### Mức độ ảnh hưởng (Impact)
- Lẫn ngôn ngữ Anh/Việt trên trang hồ sơ Tiếng Việt và thiếu nhãn hỗ trợ trình đọc màn hình (Accessibility).

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/profile
Mức độ: Thấp.
