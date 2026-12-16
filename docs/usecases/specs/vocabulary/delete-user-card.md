### Đặc tả chức năng xóa thẻ từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xóa vĩnh viễn một thẻ từ vựng thuộc bộ từ vựng cá nhân do mình sở hữu. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang quản lý chủ đề của một bộ từ vựng cá nhân thuộc quyền sở hữu của mình và chủ đề đang chọn đã có ít nhất một thẻ từ vựng. |
| **Post-Condition(s)** | Thẻ từ vựng bị xóa vĩnh viễn khỏi hệ thống và không còn hiển thị trong danh sách thẻ của chủ đề. |
| **Main Flow** | 1. Tác nhân nhấn nút xóa trên một thẻ từ vựng trong danh sách.<br>2. Hệ thống hiển thị hộp thoại “Xác nhận xóa thẻ”.<br>3. Tác nhân nhấn nút “Xóa” để xác nhận.<br>4. Hệ thống kiểm tra sự tồn tại của thẻ từ vựng.<br>5. Hệ thống xóa vĩnh viễn thẻ từ vựng, đóng hộp thoại xác nhận, làm mới danh sách thẻ của chủ đề và hiển thị thông báo “Xóa thẻ từ thành công!”. |
| **Alternative Flow** | **A. Hủy xóa thẻ từ vựng cá nhân:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy” (hoặc đóng hộp thoại xác nhận).<br>**A.2.** Hệ thống đóng hộp thoại xác nhận, thẻ từ vựng không bị xóa. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Thẻ từ vựng không còn tồn tại => hệ thống hiển thị thông báo lỗi “Thẻ từ vựng không tồn tại.”. *Use Case dừng lại.*<br>**4b.** Hệ thống gặp sự cố khi xóa thẻ từ vựng => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, hộp thoại xác nhận vẫn mở với nút “Xóa” cho phép thử lại. *Quay lại bước 3.* |
