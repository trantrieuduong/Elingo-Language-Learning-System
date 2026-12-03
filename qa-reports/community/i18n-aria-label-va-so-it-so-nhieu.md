### Mô tả (Description)
Tại trang Cộng đồng, khi chuyển sang tiếng Việt, `aria-label` của nút tùy chọn trên bài viết vẫn là tiếng Anh (`"More options"`); đồng thời ở giao diện tiếng Anh, số lượt thích và bình luận bằng 1 hiển thị sai ngữ pháp số ít (`"1 likes"`, `"1 comments"`).

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Đăng nhập tài khoản người học và truy cập `https://elingo.pro/community`
2. Chuyển ngôn ngữ sang Tiếng Việt (`VI`) và kiểm tra `aria-label` của nút ba chấm (`more_horiz`) trên mỗi bài viết
3. Chuyển ngôn ngữ sang Tiếng Anh (`EN`) và quan sát bài viết có đúng 1 lượt thích hoặc 1 bình luận (ví dụ bài `199` hoặc `198`)

### Hành vi hiện tại (Current Behavior)
- Ở chế độ Tiếng Việt (`VI`): nút ba chấm vẫn mang thuộc tính `aria-label="More options"` (tiếng Anh).
- Ở chế độ Tiếng Anh (`EN`): hiển thị `"1 likes"` và `"1 comments"`.

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
- Ở chế độ Tiếng Việt (`VI`): `aria-label` của nút tùy chọn được dịch sang tiếng Việt (ví dụ `"Tùy chọn khác"`).
- Ở chế độ Tiếng Anh (`EN`): khi số lượng là 1 thì hiển thị `"1 like"` và `"1 comment"`.

### Mức độ ảnh hưởng (Impact)
- Người dùng sử dụng trình đọc màn hình (screen reader) tiếng Việt nghe nhãn tiếng Anh.
- Hiển thị ngữ pháp tiếng Anh chưa chuẩn trên giao diện học tiếng Anh.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/community
Mức độ: Thấp.
Ngoài ra, tại `/community` ghi nhận thêm 20 nút avatar tác giả không có `aria-label` / text thay thế trực tiếp trên button (ảnh `<img>` bên trong có `alt` tên tác giả).
