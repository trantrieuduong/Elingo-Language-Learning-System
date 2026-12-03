### Mô tả (Description)
Tại trang hồ sơ công khai `/profile/:userId`, khi người dùng nhập `userId` sai định dạng không phải số (ví dụ `/profile/abc`), giao diện hiển thị thông báo lỗi kỹ thuật thô từ backend bằng tiếng Anh thay vì thông báo thân thiện theo ngôn ngữ đang chọn.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Đăng nhập tài khoản người học trên `https://elingo.pro/login`
2. Truy cập trực tiếp URL `https://elingo.pro/profile/abc`

### Hành vi hiện tại (Current Behavior)
Trang hiển thị thông báo lỗi thô: `"Parameter 'id' should be of type 'Long'"` (bằng tiếng Anh ngay cả khi đang chọn Tiếng Việt) kèm nút `"Thử lại"`.

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
Hiển thị thông báo thân thiện đã được dịch (ví dụ `"Không tìm thấy người dùng"` tương tự trường hợp `/profile/999999999`) kèm nút `"Về trang chủ"`, không để lộ tên kiểu dữ liệu (`Long`) hoặc thông báo kỹ thuật từ backend.

### Mức độ ảnh hưởng (Impact)
- Lộ chi tiết kỹ thuật backend (`Parameter 'id' should be of type 'Long'`).
- Trải nghiệm người dùng kém khi bấm `"Thử lại"` vẫn lặp lại cùng lỗi.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/profile/abc
Mức độ: Trung bình.
