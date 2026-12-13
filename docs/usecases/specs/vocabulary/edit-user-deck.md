### Đặc tả chức năng sửa bộ từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng chỉnh sửa tên và mô tả của bộ từ vựng cá nhân thuộc quyền sở hữu của mình. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang danh sách bộ từ vựng tại tab “Bộ từ của tôi” (hoặc trang quản lý chủ đề của bộ từ) và là chủ sở hữu của bộ từ vựng. |
| **Post-Condition(s)** | Tên và mô tả của bộ từ vựng cá nhân được cập nhật và hiển thị ngay trên giao diện. |
| **Main Flow** | 1. Tác nhân mở “Tùy chọn bộ từ” trên một bộ từ vựng cá nhân và chọn “Chỉnh sửa bộ từ” (hoặc nhấn nút “Chỉnh sửa bộ từ” ở trang quản lý chủ đề của bộ từ).<br>2. Hệ thống hiển thị hộp thoại “Chỉnh sửa bộ từ vựng” với dữ liệu hiện tại của bộ từ gồm các trường: Tên bộ từ vựng, Mô tả bộ từ.<br>3. Tác nhân chỉnh sửa Tên bộ từ vựng và Mô tả bộ từ.<br>4. Tác nhân nhấn nút “Lưu thay đổi”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào.<br>6. Hệ thống cập nhật thông tin bộ từ vựng, đóng hộp thoại, hiển thị thông báo “Cập nhật bộ từ vựng thành công!”. |
| **Alternative Flow** | Không có. |
| **Exception Flow** | **5a.** Trường “Tên bộ từ vựng” để trống => hệ thống hiển thị thông báo lỗi “Tên bộ từ vựng không được để trống” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5b.** Tên bộ từ vựng vượt quá 50 ký tự => hệ thống hiển thị thông báo lỗi “Tên bộ từ vựng không được vượt quá 50 ký tự” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5c.** Mô tả bộ từ vượt quá 255 ký tự => hệ thống hiển thị thông báo lỗi “Mô tả bộ từ vựng không được vượt quá 255 ký tự” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5d.** Bộ từ vựng không còn tồn tại => hệ thống hiển thị thông báo lỗi “Bộ từ vựng không tồn tại hoặc chưa được công khai.”. *Use Case dừng lại.*<br>**5e.** Hệ thống gặp sự cố khi cập nhật bộ từ vựng => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, hộp thoại vẫn mở với nút “Lưu thay đổi” cho phép thử lại. *Quay lại bước 4.* |
| **Business Rule(s)** | Không có. |
