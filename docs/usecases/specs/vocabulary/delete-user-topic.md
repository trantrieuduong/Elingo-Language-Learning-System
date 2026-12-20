### Đặc tả chức năng xóa chủ đề từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xóa vĩnh viễn một chủ đề (cùng các thẻ từ vựng bên trong) thuộc bộ từ vựng cá nhân do mình sở hữu. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang quản lý chủ đề của một bộ từ vựng cá nhân thuộc quyền sở hữu của mình và bộ từ đã có ít nhất một chủ đề. |
| **Post-Condition(s)** | Chủ đề cùng các thẻ từ vựng bên trong bị xóa vĩnh viễn khỏi hệ thống và không còn hiển thị trong danh sách chủ đề. |
| **Main Flow** | 1. Tác nhân nhấn nút “Xóa chủ đề” trên một chủ đề trong danh sách.<br>2. Hệ thống hiển thị hộp thoại “Xác nhận xóa chủ đề”.<br>3. Tác nhân nhấn nút “Xóa chủ đề” để xác nhận.<br>4. Hệ thống kiểm tra sự tồn tại của chủ đề.<br>5. Hệ thống xóa vĩnh viễn chủ đề cùng các thẻ bên trong, đóng hộp thoại xác nhận, cập nhật lại danh sách chủ đề và hiển thị thông báo “Đã xóa chủ đề thành công!”. |
| **Alternative Flow** | **A. Hủy xóa chủ đề từ vựng cá nhân:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy” (hoặc đóng hộp thoại xác nhận).<br>**A.2.** Hệ thống đóng hộp thoại xác nhận, chủ đề không bị xóa. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Chủ đề không còn tồn tại => hệ thống hiển thị thông báo lỗi “Chủ đề không tồn tại.”. *Use Case dừng lại.*<br>**4b.** Hệ thống gặp sự cố khi xóa chủ đề => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, hộp thoại xác nhận vẫn mở với nút “Xóa chủ đề” cho phép thử lại. *Quay lại bước 3.* |
