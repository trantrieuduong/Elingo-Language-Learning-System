### Đặc tả chức năng xóa bình luận

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xóa vĩnh viễn bình luận thuộc quyền sở hữu của mình khỏi bài viết. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang xem danh sách bình luận của một bài viết và là chủ sở hữu của bình luận cần xóa. |
| **Post-Condition(s)** | Bình luận (cùng các bình luận trả lời và hình ảnh đính kèm của bình luận đó nếu có) bị xóa vĩnh viễn khỏi hệ thống và không còn hiển thị trên giao diện; số lượng bình luận của bài viết (hoặc số phản hồi của bình luận cha) được cập nhật giảm tương ứng. |
| **Main Flow** | 1. Tác nhân mở “Tùy chọn bình luận” trên bình luận của mình và chọn “Xóa bình luận”.<br>2. Hệ thống hiển thị hộp thoại xác nhận “Xóa bình luận?” với nội dung “Bình luận này sẽ bị xóa vĩnh viễn.”.<br>3. Tác nhân nhấn nút “Xóa” để xác nhận.<br>4. Hệ thống kiểm tra trạng thái tồn tại của bình luận.<br>5. Hệ thống xóa vĩnh viễn bình luận (cùng các phản hồi và hình ảnh liên quan nếu có), đóng hộp thoại xác nhận, xóa bình luận khỏi danh sách hiển thị, cập nhật lại số lượng bình luận và hiển thị thông báo “Đã xóa bình luận thành công.”. |
| **Alternative Flow** | **A. Hủy thao tác xóa bình luận:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy”.<br>**A.2.** Hệ thống đóng hộp thoại xác nhận và giữ nguyên bình luận. |
| **Exception Flow** | **4a.** Bình luận đã bị xóa trước đó => hệ thống đóng hộp thoại xác nhận và hiển thị thông báo lỗi “Bình luận không tồn tại.”. *Use Case dừng lại.*<br>**4b.** Hệ thống gặp sự cố khi xóa bình luận => hệ thống đóng hộp thoại xác nhận và hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”. *Quay lại bước 1.* |
| **Business Rule(s)** | Không có. |