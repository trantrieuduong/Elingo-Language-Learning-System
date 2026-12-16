### Đặc tả chức năng thích và bỏ thích bài viết, bình luận

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng thích hoặc bỏ thích một bài viết công khai hoặc bình luận trong cộng đồng. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang xem bảng tin cộng đồng, trang chi tiết bài viết hoặc danh sách bài viết trên trang cá nhân, và bài viết đang ở trạng thái công khai. |
| **Post-Condition(s)** | Trạng thái thích của tác nhân và tổng số lượt thích của bài viết hoặc bình luận được cập nhật tương ứng. |
| **Main Flow** | 1. Tác nhân nhấn nút “Thích” trên một bài viết công khai (hoặc trên một bình luận/phản hồi).<br>2. Hệ thống kiểm tra trạng thái công khai của bài viết và sự tồn tại của đối tượng được thích.<br>3. Hệ thống ghi nhận lượt thích của tác nhân, tăng tổng số lượt thích lên 1 và chuyển nút sang trạng thái “Đã thích”. |
| **Alternative Flow** | **A. Bỏ thích bài viết hoặc bình luận:**<br>**A.1.** Tại bước 1, tác nhân nhấn nút “Đã thích” trên bài viết hoặc bình luận đã thích trước đó.<br>**A.2.** Hệ thống xóa lượt thích của tác nhân, giảm tổng số lượt thích xuống 1 và chuyển nút về trạng thái “Thích”. *Use Case dừng lại.* |
| **Exception Flow** | **2a.** Bài viết chưa được công khai hoặc đã bị ẩn => hệ thống từ chối thao tác và giữ nguyên trạng thái trước đó. *Use Case dừng lại.*<br>**2b.** Hệ thống gặp sự cố hoặc mất kết nối khi cập nhật lượt thích => hệ thống khôi phục lại trạng thái nút và số lượt thích trước đó, đồng thời hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.” (hoặc “Không thể cập nhật lượt thích bình luận. Vui lòng thử lại.” đối với bình luận) cho phép thử lại. *Quay lại bước 1.* |
