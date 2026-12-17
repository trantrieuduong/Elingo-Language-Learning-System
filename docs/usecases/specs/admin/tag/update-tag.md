### Đặc tả chức năng chỉnh sửa thẻ chủ đề (Tag)

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên cập nhật tên của một thẻ chủ đề (Tag) hiện có trong hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang “Quản lý chủ đề (Tag)” và có ít nhất 1 thẻ chủ đề trong danh sách. |
| **Post-Condition(s)** | Tên thẻ chủ đề được cập nhật trên hệ thống và hành động chỉnh sửa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại bảng danh sách trên trang “Quản lý chủ đề (Tag)”, tác nhân nhấn nút “Sửa thẻ” tại dòng thẻ cần chỉnh sửa.<br>2. Hệ thống mở hộp thoại “Sửa thẻ” và điền sẵn tên thẻ chủ đề hiện tại.<br>3. Tác nhân chỉnh sửa trường bắt buộc “Tên thẻ chủ đề” (tối đa 150 ký tự).<br>4. Tác nhân nhấn nút “Lưu thay đổi”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào, sự tồn tại của thẻ chủ đề và kiểm tra trùng tên với các thẻ chủ đề khác (không phân biệt chữ hoa, chữ thường).<br>6. Hệ thống cập nhật tên mới cho thẻ chủ đề và ghi nhận hành động chỉnh sửa vào nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại và cập nhật tên thẻ chủ đề mới trên bảng danh sách. |
| **Alternative Flow** | **A. Hủy thao tác chỉnh sửa thẻ chủ đề:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên tên thẻ chủ đề ban đầu. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “Tên thẻ chủ đề” để trống hoặc chỉ chứa khoảng trắng => nút “Lưu thay đổi” bị vô hiệu hóa, không thể gửi yêu cầu. *Quay lại bước 3.*<br>**5b.** Tên thẻ chủ đề vượt quá 150 ký tự => hệ thống từ chối cập nhật và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Quay lại bước 3.*<br>**5c.** Thẻ chủ đề không tồn tại hoặc tên thẻ mới bị trùng với thẻ chủ đề khác => hệ thống từ chối cập nhật và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu thay đổi => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi trong quá trình kết nối đến máy chủ. Vui lòng thử lại.” (hoặc thông báo lỗi cụ thể từ hệ thống) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-17 |
