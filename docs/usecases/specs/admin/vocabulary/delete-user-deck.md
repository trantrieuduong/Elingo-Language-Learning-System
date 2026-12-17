### Đặc tả chức năng xóa bộ từ người dùng

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên xóa vĩnh viễn một bộ từ do người dùng tạo khi phát hiện vi phạm quy định cộng đồng. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Bộ từ” (mục “Người dùng”) hoặc trang chi tiết của một bộ từ người dùng. |
| **Post-Condition(s)** | Bộ từ người dùng bị xóa vĩnh viễn khỏi hệ thống và hành động xóa kèm lý do vi phạm được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân nhấn nút “Xóa vi phạm chính sách” tại dòng bộ từ người dùng trong bảng danh sách hoặc tại trang chi tiết bộ từ.<br>2. Hệ thống mở hộp thoại “Xác nhận xóa cứng bộ từ vi phạm” với thông báo: “Hành động này sẽ xóa vĩnh viễn bộ từ khỏi hệ thống. Vui lòng nêu rõ lý do xử lý vi phạm:”.<br>3. Tác nhân nhập trường bắt buộc lý do vi phạm vào ô “Nhập lý do vi phạm (bắt buộc)...”.<br>4. Tác nhân nhấn nút “Xác nhận xóa vĩnh viễn”.<br>5. Hệ thống kiểm tra sự tồn tại của bộ từ và xác nhận đây là bộ từ của người dùng (không phải bộ từ hệ thống).<br>6. Hệ thống xóa vĩnh viễn bộ từ khỏi hệ thống và ghi nhận hành động xóa kèm lý do vào nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại và tải lại danh sách bộ từ (nếu xóa từ trang danh sách) hoặc chuyển tác nhân về trang “Quản lý Bộ từ” (nếu xóa từ trang chi tiết). |
| **Alternative Flow** | **A. Hủy thao tác xóa:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên bộ từ. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường lý do vi phạm để trống hoặc chỉ chứa khoảng trắng => nút “Xác nhận xóa vĩnh viễn” bị vô hiệu hóa, không thể gửi yêu cầu. *Quay lại bước 3.*<br>**5b.** Bộ từ không tồn tại trên hệ thống hoặc là bộ từ hệ thống => hệ thống từ chối xóa và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Use Case dừng lại.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi xóa bộ từ => hệ thống hiển thị thông báo lỗi tương ứng từ hệ thống (như “Mất kết nối mạng hoặc không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối internet.”, “Yêu cầu quá thời gian chờ. Vui lòng thử lại sau.” hoặc “Đã xảy ra lỗi. Vui lòng thử lại sau.”) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-16 |
