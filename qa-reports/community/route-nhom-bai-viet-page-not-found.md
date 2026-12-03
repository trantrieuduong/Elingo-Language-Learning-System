### Mô tả (Description)
Tại khu vực Cộng đồng, khi truy cập trực tiếp đường dẫn lọc nhóm `/community/groups/:groupId`, hệ thống hiển thị trang không tìm thấy (`Page not found`) thay vì hiển thị bảng tin của nhóm.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Đăng nhập tài khoản người học trên `https://elingo.pro/login`
2. Truy cập trực tiếp URL `https://elingo.pro/community/groups/3`

### Hành vi hiện tại (Current Behavior)
Trang hiển thị thông báo `"Page not found"` kèm nút `"Back to Home"`.

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
Hiển thị trang bảng tin của nhóm bài viết tương ứng (tiêu đề/mô tả nhóm và danh sách bài viết thuộc nhóm đó), hoặc xác nhận lại tài liệu thiết kế nếu route `/community/groups/:groupId` đã bị loại bỏ và chỉ lọc trực tiếp tại `/community`.

### Mức độ ảnh hưởng (Impact)
- Các liên kết hoặc bookmark trỏ tới `/community/groups/:groupId` không hoạt động (khác với plan kiểm thử).

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/community/groups/3
Trạng thái: Khác thiết kế / Cần xác nhận. Mức độ: Trung bình.
Hiện tại khi bấm chọn nhóm ở sidebar tại `/community`, UI gọi `GET /api/v1/posts?limit=20&groupId=1` và lọc tại chỗ mà không đổi URL.
