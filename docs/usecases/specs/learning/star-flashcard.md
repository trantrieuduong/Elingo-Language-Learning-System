### Đặc tả chức năng đánh dấu sao flashcard

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng đánh dấu sao hoặc bỏ đánh dấu sao các thẻ flashcard yêu thích khi đang học hoặc ôn tập. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống.|
| **Post-Condition(s)** | Trạng thái đánh dấu sao của thẻ flashcard được lưu lại và đồng bộ trong danh sách “Đã đánh dấu sao” trên trang “Flashcard của tôi”. |
| **Main Flow** | 1. Khi đang học hoặc ôn tập một thẻ flashcard, tác nhân nhấn nút “Đánh dấu sao” trên thẻ flashcard muốn lưu.<br>2. Hệ thống kiểm tra quyền truy cập và lưu trạng thái đánh dấu sao cho thẻ, đồng thời giữ nguyên thẻ ở phiên học hiện tại. |
| **Alternative Flow** | **A. Bỏ đánh dấu sao thẻ:**<br>**A.1.** Tại bước 1, khi thẻ đã được đánh dấu sao, tác nhân nhấn nút “Bỏ đánh dấu sao” trên thẻ.<br>**A.2.** Hệ thống cập nhật trạng thái bỏ đánh dấu sao cho thẻ và giữ nguyên thẻ ở phiên học hiện tại. *Use Case dừng lại.* |
| **Exception Flow** | **2a.** Bộ từ vựng của thẻ thuộc gói cao cấp nhưng tác nhân không có gói Premium còn hiệu lực => hệ thống hiển thị thông báo lỗi “Nội dung này yêu cầu tài khoản Premium. Vui lòng nâng cấp gói để tiếp tục học.”. *Use Case dừng lại.*<br>**2b.** Bộ từ vựng không còn tồn tại hoặc không có quyền truy cập => hệ thống hiển thị thông báo lỗi “Bộ từ vựng không tồn tại hoặc chưa được công khai.”. *Use Case dừng lại.*<br>**2c.** Thẻ từ vựng không còn tồn tại => hệ thống hiển thị thông báo lỗi “Thẻ từ vựng không tồn tại.”. *Use Case dừng lại.*<br>**2d.** Hệ thống gặp sự cố khi lưu trạng thái đánh dấu sao => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”. *Use Case dừng lại.*<br>**A.2a.** Thẻ từ vựng không còn tồn tại => hệ thống hiển thị thông báo lỗi “Thẻ từ vựng không tồn tại.”. *Use Case dừng lại.*<br>**A.2b.** Hệ thống gặp sự cố khi bỏ đánh dấu sao => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”. *Use Case dừng lại.*|
| **Business Rule(s)** | Không có. |
