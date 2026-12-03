### Mô tả (Description)
Khi truy cập trực tiếp đường dẫn `/users/:userId` (ví dụ `/users/1`) theo bối cảnh thiết kế, hệ thống trả về trang không tìm thấy (`Không tìm thấy trang`) vì route thực tế trên production là `/profile/:userId`.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Đăng nhập tài khoản người học trên `https://elingo.pro/login`
2. Truy cập trực tiếp URL `https://elingo.pro/users/1`

### Hành vi hiện tại (Current Behavior)
Trang hiển thị `"Không tìm thấy trang"` kèm nút `"Về trang chủ"`.

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
Xác nhận route chuẩn của `UserProfilePage` là `/profile/:userId` (như khi bấm từ Community) và cập nhật tài liệu thiết kế, hoặc bổ sung redirect từ `/users/:userId` sang `/profile/:userId` nếu cần tương thích ngược.

### Mức độ ảnh hưởng (Impact)
- Khác biệt giữa tài liệu thiết kế và route thực tế trên production.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/users/1
Trạng thái: Khác thiết kế / Cần xác nhận. Mức độ: Thấp.
