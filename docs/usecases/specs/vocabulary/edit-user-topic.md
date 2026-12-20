### Đặc tả chức năng sửa chủ đề từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng chỉnh sửa tên của một chủ đề thuộc bộ từ vựng cá nhân do mình sở hữu. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang quản lý chủ đề của một bộ từ vựng cá nhân thuộc quyền sở hữu của mình và bộ từ đã có ít nhất một chủ đề. |
| **Post-Condition(s)** | Tên chủ đề được cập nhật và hiển thị ngay trong danh sách chủ đề của bộ từ. |
| **Main Flow** | 1. Tác nhân nhấn nút “Chỉnh sửa chủ đề” trên một chủ đề trong danh sách.<br>2. Hệ thống hiển thị hộp thoại “Chỉnh sửa chủ đề” với tên hiện tại của chủ đề.<br>3. Tác nhân chỉnh sửa Tên chủ đề.<br>4. Tác nhân nhấn nút “Lưu thay đổi”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào và sự tồn tại của chủ đề.<br>6. Hệ thống cập nhật thông tin chủ đề, đóng hộp thoại, hiển thị thông báo “Cập nhật chủ đề thành công!” và cập nhật lại danh sách chủ đề. |
| **Alternative Flow** | **A. Hủy sửa chủ đề từ vựng cá nhân:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy” (hoặc đóng hộp thoại).<br>**A.2.** Hệ thống đóng hộp thoại, không lưu các thay đổi. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “Tên chủ đề” để trống => hệ thống hiển thị thông báo lỗi “Tên chủ đề không được để trống.” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5b.** Tên chủ đề vượt quá 50 ký tự => hệ thống hiển thị thông báo lỗi “Tên chủ đề không được quá 50 ký tự.” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5c.** Chủ đề không còn tồn tại => hệ thống hiển thị thông báo lỗi “Chủ đề không tồn tại.”. *Use Case dừng lại.*<br>**5d.** Hệ thống gặp sự cố khi cập nhật chủ đề => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, hộp thoại vẫn mở với nút “Lưu thay đổi” cho phép thử lại. *Quay lại bước 4.* |
