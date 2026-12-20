### Đặc tả chức năng xóa bài viết

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xóa bài viết thuộc quyền sở hữu của mình khỏi cộng đồng. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân là chủ sở hữu của bài viết. |
| **Post-Condition(s)** | Bài viết được đánh dấu đã xóa (không còn hiển thị trên bảng tin cộng đồng hoặc trang chi tiết bài viết). |
| **Main Flow** | 1. Tác nhân mở “Tùy chọn bài viết” trên bài viết của mình và chọn “Xóa bài viết”.<br>2. Hệ thống hiển thị hộp thoại xác nhận “Xóa bài viết?” với nội dung “Bài viết và các bình luận sẽ bị xóa vĩnh viễn.”.<br>3. Tác nhân nhấn nút “Xóa” để xác nhận.<br>4. Hệ thống kiểm tra trạng thái bài viết.<br>5. Hệ thống đánh dấu xóa bài viết, đóng hộp thoại xác nhận, xóa bài viết khỏi danh sách hiển thị và thông báo “Đã xóa bài viết thành công.” (hoặc chuyển về trang trước đó nếu đang ở trang chi tiết bài viết). |
| **Alternative Flow** | **A. Hủy xóa bài viết:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy” (hoặc đóng hộp thoại xác nhận).<br>**A.2.** Hệ thống đóng hộp thoại xác nhận, bài viết không bị xóa. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Bài viết đã bị xóa trước đó => hệ thống đóng hộp thoại xác nhận và hiển thị thông báo lỗi “Bài viết không tồn tại.”. *Use case dừng lại.*<br>**4b.** Hệ thống gặp sự cố khi xóa bài viết => hệ thống đóng hộp thoại xác nhận và hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”. *Quay lại bước 1.* |
