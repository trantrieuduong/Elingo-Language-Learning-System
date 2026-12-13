### Đặc tả chức năng đánh dấu đã thuộc flashcard

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng đánh dấu một thẻ flashcard là đã thuộc khi đang học hoặc ôn tập để ẩn thẻ khỏi các phiên học và ôn tập tiếp theo. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở màn hình học flashcard hoặc ôn tập flashcard. |
| **Post-Condition(s)** | Thẻ flashcard được cập nhật sang trạng thái đã thuộc (ẩn khỏi các phiên học và ôn tập tiếp theo), tiến độ phiên học hiện tại được cập nhật và thẻ xuất hiện trong tab “Đã thuộc” trên trang “Flashcard của tôi”. |
| **Main Flow** | 1. Khi đang học hoặc ôn tập flashcard, tác nhân nhấn nút “Đánh dấu đã thuộc” trên thẻ hiện tại.<br>2. Hệ thống kiểm tra quyền truy cập và lưu trạng thái đã thuộc cho thẻ.<br>3. Hệ thống loại bỏ thẻ khỏi danh sách thẻ của phiên hiện tại, cập nhật tiến độ học (nếu đang ở màn hình học theo chủ đề hoặc ôn tập) và chuyển sang thẻ tiếp theo (hoặc hiển thị thông báo hoàn thành nếu đã hết thẻ trong phiên). |
| **Alternative Flow** | Không có. |
| **Exception Flow** | **2a.** Thẻ từ vựng không còn tồn tại => hệ thống hiển thị thông báo lỗi “Thẻ từ vựng không tồn tại.”. *Use Case dừng lại.*<br>**2b.** Bộ từ vựng không còn công khai trong quá trình học => hệ thống hiển thị thông báo lỗi “Bộ từ vựng không tồn tại hoặc chưa được công khai.” kèm nút “Quay lại danh sách bộ từ”. *Use Case dừng lại.*<br>**2c.** Quyền Premium hết hạn hoặc bị thu hồi trong quá trình học => hệ thống hiển thị thông báo lỗi “Nội dung này yêu cầu tài khoản Premium. Vui lòng nâng cấp gói để tiếp tục học.” kèm nút “Quay lại danh sách bộ từ”. *Use Case dừng lại.*<br>**2d.** Hệ thống gặp sự cố khi lưu trạng thái đã thuộc => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, thẻ và nút “Đánh dấu đã thuộc” vẫn hiển thị cho phép thử lại. *Quay lại bước 1.* |
| **Business Rule(s)** | Không có. |
