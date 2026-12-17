### Đặc tả chức năng tạo thẻ chủ đề (Tag) mới

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên tạo một thẻ chủ đề (Tag) mới trong hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý chủ đề (Tag)”. |
| **Post-Condition(s)** | Thẻ chủ đề mới được lưu vào hệ thống và hành động tạo được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại trang “Quản lý chủ đề (Tag)”, tác nhân nhấn nút “Tạo chủ đề (Tag) mới”.<br>2. Hệ thống mở hộp thoại “Tạo chủ đề (Tag) mới”.<br>3. Tác nhân nhập trường bắt buộc “Tên thẻ chủ đề” (tối đa 150 ký tự).<br>4. Tác nhân nhấn nút “Tạo mới”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào và kiểm tra trùng tên thẻ chủ đề (không phân biệt chữ hoa, chữ thường).<br>6. Hệ thống tạo thẻ chủ đề mới và ghi nhận hành động tạo vào nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại và thêm thẻ chủ đề mới vào bảng danh sách trên trang. |
| **Alternative Flow** | **A. Hủy thao tác tạo thẻ chủ đề:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và không tạo thẻ chủ đề mới. *Use Case dừng lại.* |
| **Exception Flow** | **3a.** Trường “Tên thẻ chủ đề” để trống hoặc chỉ chứa khoảng trắng => nút “Tạo mới” bị vô hiệu hóa, không thể gửi yêu cầu. *Quay lại bước 3.*<br>**5a.** Tên thẻ chủ đề vượt quá 150 ký tự => hệ thống từ chối tạo và hiển thị thông báo lỗi “Yêu cầu không hợp lệ.” trong hộp thoại. *Quay lại bước 3.*<br>**5b.** Tên thẻ chủ đề đã tồn tại trên hệ thống => hệ thống từ chối tạo và hiển thị thông báo lỗi “Tên thẻ chủ đề đã tồn tại.” trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu thẻ chủ đề => hệ thống hiển thị thông báo lỗi tương ứng từ hệ thống (như “Mất kết nối mạng hoặc không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối internet.”, “Yêu cầu quá thời gian chờ. Vui lòng thử lại sau.” hoặc “Đã xảy ra lỗi. Vui lòng thử lại sau.”) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-17 |
