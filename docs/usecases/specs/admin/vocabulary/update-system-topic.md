### Đặc tả chức năng chỉnh sửa chủ đề trong bộ từ

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân đổi tên một chủ đề (Topic) hiện có bên trong bộ từ vựng hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang chi tiết của một bộ từ hệ thống và bộ từ có ít nhất 1 chủ đề. |
| **Post-Condition(s)** | Tên chủ đề được cập nhật trên hệ thống (giữ nguyên mã định danh đường dẫn ban đầu) và hành động chỉnh sửa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại bảng “Danh sách Chủ đề” trên trang chi tiết bộ từ hệ thống, tác nhân nhấn nút “Đổi tên chủ đề” tại dòng chủ đề cần chỉnh sửa.<br>2. Hệ thống mở hộp thoại “Đổi tên chủ đề” và điền sẵn tên chủ đề hiện tại.<br>3. Tác nhân chỉnh sửa trường bắt buộc “Tên chủ đề” (tối đa 100 ký tự).<br>4. Tác nhân nhấn nút “Lưu thay đổi”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào, sự tồn tại của chủ đề và xác nhận chủ đề thuộc bộ từ hệ thống.<br>6. Hệ thống cập nhật tên mới cho chủ đề và ghi nhận hành động chỉnh sửa vào nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại và cập nhật tên chủ đề mới trên bảng “Danh sách Chủ đề”. |
| **Alternative Flow** | **A. Hủy thao tác chỉnh sửa chủ đề:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên tên chủ đề ban đầu. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “Tên chủ đề” để trống hoặc chỉ chứa khoảng trắng => nút “Lưu thay đổi” bị vô hiệu hóa, không thể gửi yêu cầu. *Quay lại bước 3.*<br>**5b.** Tên chủ đề vượt quá 100 ký tự => hệ thống từ chối cập nhật và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Quay lại bước 3.*<br>**5c.** Chủ đề không tồn tại hoặc không thuộc bộ từ hệ thống => hệ thống từ chối cập nhật và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu thay đổi => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi trong quá trình kết nối đến máy chủ. Vui lòng thử lại.” (hoặc thông báo lỗi cụ thể từ hệ thống) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | |
