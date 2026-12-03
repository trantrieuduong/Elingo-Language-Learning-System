### Mô tả (Description)
Tại trang chi tiết bài viết hoặc bảng tin Cộng đồng, khi mở `MediaLightbox` từ một bài viết có nhiều ảnh, người dùng không thể chuyển sang ảnh tiếp theo/trước đó và không thể nhấn phím `Escape` để đóng Lightbox.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Đăng nhập tài khoản người học trên `https://elingo.pro/login`
2. Truy cập bài viết có nhiều ảnh, ví dụ `https://elingo.pro/community/posts/182` (có 2 ảnh)
3. Nhấn vào ảnh đầu tiên trong bài viết để mở `MediaLightbox`
4. Quan sát các nút điều hướng trên màn hình, sau đó nhấn phím `ArrowRight` và phím `Escape`

### Hành vi hiện tại (Current Behavior)
- Nhấn phím `ArrowRight` không chuyển sang ảnh thứ 2.
- Nhấn phím `Escape` không đóng `MediaLightbox` (chỉ đóng được khi nhấn trực tiếp nút `"close"`).

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
- Với bài viết có nhiều ảnh, `MediaLightbox` hỗ trợ phím mũi tên (`ArrowLeft`/`ArrowRight`) để chuyển ảnh.
- Nhấn phím `Escape` đóng `MediaLightbox`, và nút đóng có `aria-label` rõ ràng theo ngôn ngữ đang chọn.

### Mức độ ảnh hưởng (Impact)
- Người dùng không thể sử dụng bàn phím để xem tuần tự các ảnh trong cùng bài viết khi phóng to.
- Giảm khả năng điều hướng bằng bàn phím (Accessibility).

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/community/posts/1
Mức độ: Trung bình.
