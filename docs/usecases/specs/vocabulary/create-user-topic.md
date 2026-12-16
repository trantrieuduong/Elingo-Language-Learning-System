### Đặc tả chức năng thêm chủ đề từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng tạo một chủ đề mới bên trong bộ từ vựng cá nhân thuộc quyền sở hữu của mình. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang quản lý chủ đề của một bộ từ vựng cá nhân thuộc quyền sở hữu của mình. |
| **Post-Condition(s)** | Chủ đề mới được tạo trong bộ từ vựng cá nhân và hiển thị trong danh sách chủ đề của bộ từ. |
| **Main Flow** | 1. Tác nhân nhấn nút “Tạo chủ đề mới”.<br>2. Hệ thống hiển thị hộp thoại “Tạo chủ đề mới” với trường: Tên chủ đề.<br>3. Tác nhân nhập Tên chủ đề.<br>4. Tác nhân nhấn nút “Tạo chủ đề”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào, sự tồn tại của bộ từ và giới hạn số lượng chủ đề tối đa.<br>6. Hệ thống tạo chủ đề mới, đóng hộp thoại, hiển thị thông báo “Tạo chủ đề mới thành công!” và cập nhật lại danh sách chủ đề. |
| **Alternative Flow** | **A. Hủy thêm chủ đề từ vựng cá nhân:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy” (hoặc đóng hộp thoại).<br>**A.2.** Hệ thống đóng hộp thoại, không tạo chủ đề. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “Tên chủ đề” để trống => hệ thống hiển thị thông báo lỗi “Tên chủ đề không được để trống.” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5b.** Tên chủ đề vượt quá 50 ký tự => hệ thống hiển thị thông báo lỗi “Tên chủ đề không được quá 50 ký tự.” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5c.** Bộ từ vựng không còn tồn tại => hệ thống hiển thị thông báo lỗi “Bộ từ vựng không tồn tại.”. *Use Case dừng lại.*<br>**5d.** Bộ từ vựng cá nhân đã đạt giới hạn tối đa 15 chủ đề => hệ thống hiển thị thông báo lỗi “Bạn đã đạt số lượng chủ đề tối đa trong bộ từ này.”. *Use Case dừng lại.*<br>**5e.** Hệ thống gặp sự cố khi tạo chủ đề => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, hộp thoại vẫn mở với nút “Tạo chủ đề” cho phép thử lại. *Quay lại bước 4.* |
| **Business Rule(s)** | BR-28 |
