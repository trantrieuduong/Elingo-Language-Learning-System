### Đặc tả chức năng tạo chủ đề mới trong bộ từ

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên tạo một chủ đề (Topic) mới bên trong một bộ từ vựng hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang chi tiết của một bộ từ hệ thống. |
| **Post-Condition(s)** | Chủ đề mới được tạo ở vị trí cuối cùng trong bộ từ, số lượng chủ đề của bộ từ tăng thêm 1 và hành động tạo được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại mục “Danh sách Chủ đề” trên trang chi tiết bộ từ hệ thống, tác nhân nhấn nút “Thêm chủ đề mới”.<br>2. Hệ thống mở hộp thoại “Thêm chủ đề mới”.<br>3. Tác nhân nhập trường bắt buộc “Tên chủ đề” (tối đa 100 ký tự).<br>4. Tác nhân nhấn nút “Tạo mới”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào, sự tồn tại của bộ từ và xác nhận đây là bộ từ hệ thống.<br>6. Hệ thống tạo chủ đề mới với thứ tự tiếp theo trong bộ từ, cập nhật tăng số lượng chủ đề của bộ từ và ghi nhận hành động tạo chủ đề vào nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại và thêm chủ đề mới vào cuối bảng “Danh sách Chủ đề”. |
| **Alternative Flow** | **A. Hủy thao tác tạo chủ đề:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và không tạo chủ đề mới. *Use Case dừng lại.* |
| **Exception Flow** | **3a.** Trường “Tên chủ đề” để trống hoặc chỉ chứa khoảng trắng => nút “Tạo mới” bị vô hiệu hóa, không thể gửi yêu cầu. *Quay lại bước 3.*<br>**5a.** Tên chủ đề vượt quá 100 ký tự => hệ thống từ chối tạo và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu chủ đề => hệ thống hiển thị thông báo lỗi tương ứng từ hệ thống (như “Mất kết nối mạng hoặc không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối internet.”, “Yêu cầu quá thời gian chờ. Vui lòng thử lại sau.” hoặc “Đã xảy ra lỗi. Vui lòng thử lại sau.”) trong hộp thoại. *Quay lại bước 3.* |
