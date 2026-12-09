### Đặc tả chức năng thay đổi trạng thái phát hành bộ từ hệ thống

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân thay đổi trạng thái phát hành của một bộ từ hệ thống sang Đã xuất bản hoặc Lưu trữ. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Bộ từ” hoặc trang chi tiết của một bộ từ hệ thống. |
| **Post-Condition(s)** | Trạng thái phát hành của bộ từ hệ thống được cập nhật và hành động được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân nhấn nút “Đổi trạng thái” tại dòng bộ từ hệ thống trong bảng danh sách hoặc tại trang chi tiết bộ từ.<br>2. Hệ thống mở hộp thoại “Đổi trạng thái” và hiển thị trường chọn “Trạng thái”.<br>3. Tác nhân chọn trạng thái mới tại trường “Trạng thái” (“Đã xuất bản” hoặc “Lưu trữ”).<br>4. Tác nhân nhấn nút “Lưu thay đổi”.<br>5. Hệ thống kiểm tra sự tồn tại của bộ từ, xác nhận đây là bộ từ hệ thống, kiểm tra trạng thái đích hợp lệ (chỉ cho phép “Đã xuất bản” hoặc “Lưu trữ”) và điều kiện xuất bản (nếu chuyển sang “Đã xuất bản”, bộ từ phải có ít nhất 1 thẻ từ vựng).<br>6. Hệ thống cập nhật trạng thái mới của bộ từ (cập nhật thời điểm xuất bản nếu chuyển sang “Đã xuất bản”) và ghi nhận hành động vào nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại và tải lại danh sách hoặc cập nhật trạng thái hiển thị trên trang. |
| **Alternative Flow** | **A. Hủy thao tác đổi trạng thái:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên trạng thái hiện tại của bộ từ. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Bộ từ không tồn tại trên hệ thống hoặc không phải bộ từ hệ thống => hệ thống từ chối cập nhật và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Quay lại bước 3.*<br>**5b.** Tác nhân chọn trạng thái “Đã xuất bản” nhưng bộ từ chưa có thẻ từ vựng nào => hệ thống từ chối xuất bản và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi cập nhật trạng thái => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi trong quá trình kết nối đến máy chủ. Vui lòng thử lại.” (hoặc thông báo lỗi cụ thể từ hệ thống) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-15, BR-17 |
