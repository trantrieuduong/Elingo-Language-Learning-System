### Đặc tả chức năng xóa bộ từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xóa vĩnh viễn một bộ từ vựng cá nhân thuộc quyền sở hữu của mình. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang danh sách bộ từ vựng tại tab “Bộ từ của tôi” và là chủ sở hữu của bộ từ vựng. |
| **Post-Condition(s)** | Bộ từ vựng cá nhân (cùng các chủ đề và thẻ thuộc bộ từ đó) bị xóa vĩnh viễn khỏi hệ thống và không còn hiển thị trong danh sách “Bộ từ của tôi” hay “Bộ từ cộng đồng”. |
| **Main Flow** | 1. Tác nhân mở “Tùy chọn bộ từ” trên một bộ từ vựng cá nhân và chọn “Xóa bộ từ”.<br>2. Hệ thống hiển thị hộp thoại xác nhận<br>3. Tác nhân nhấn nút “Xóa bộ từ” để xác nhận<br>4. Hệ thống kiểm tra sự tồn tại của bộ từ vựng<br>5. Hệ thống xóa vĩnh viễn bộ từ vựng, đóng hộp thoại xác nhận, làm mới danh sách “Bộ từ của tôi” và hiển thị thông báo “Đã xóa bộ từ vựng thành công!” |
| **Alternative Flow** | **A. Hủy xóa bộ từ vựng cá nhân:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy” (hoặc đóng hộp thoại xác nhận).<br>**A.2.** Hệ thống đóng hộp thoại xác nhận, bộ từ vựng không bị xóa. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Bộ từ vựng không còn tồn tại => hệ thống hiển thị thông báo lỗi “Bộ từ vựng không tồn tại.”. *Use Case dừng lại.*<br>**4b.** Hệ thống gặp sự cố hoặc mất kết nối khi xóa bộ từ vựng => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, hộp thoại xác nhận vẫn mở với nút “Xóa bộ từ” cho phép thử lại. *Quay lại bước 3.* |
