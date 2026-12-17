### Đặc tả chức năng xóa thẻ từ vựng

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên xóa vĩnh viễn một thẻ từ vựng khỏi chủ đề của bộ từ hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang chi tiết chủ đề thuộc một bộ từ hệ thống và chủ đề có ít nhất 1 thẻ từ vựng. |
| **Post-Condition(s)** | Thẻ từ vựng cùng các tệp hình ảnh và âm thanh đính kèm (nếu có) bị xóa vĩnh viễn khỏi hệ thống, số lượng từ vựng của chủ đề và bộ từ giảm đi 1, và hành động xóa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại bảng danh sách thẻ trên trang chi tiết chủ đề, tác nhân nhấn nút xóa tại dòng thẻ từ vựng cần xóa.<br>2. Hệ thống mở hộp thoại xác nhận với nội dung “Bạn có chắc chắn muốn xóa thẻ từ vựng này?” kèm thông tin thuật ngữ và nghĩa tiếng Việt của thẻ được chọn.<br>3. Tác nhân nhấn nút “Xác nhận xóa vĩnh viễn”.<br>4. Hệ thống kiểm tra sự tồn tại của thẻ và xác nhận thẻ thuộc bộ từ hệ thống.<br>5. Hệ thống cập nhật giảm số lượng từ vựng của chủ đề và bộ từ, xóa vĩnh viễn thẻ từ vựng cùng các tệp hình ảnh/âm thanh đính kèm (nếu có) và ghi nhận hành động xóa vào nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại và loại bỏ thẻ khỏi bảng danh sách thẻ trên trang. |
| **Alternative Flow** | **A. Hủy thao tác xóa thẻ từ vựng:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên thẻ từ vựng. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Thẻ từ vựng không tồn tại, đang ở trạng thái thẻ mồ côi hoặc không thuộc bộ từ hệ thống => hệ thống từ chối xóa và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Use Case dừng lại.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi xóa thẻ => hệ thống hiển thị thông báo lỗi tương ứng từ hệ thống (như “Mất kết nối mạng hoặc không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối internet.”, “Yêu cầu quá thời gian chờ. Vui lòng thử lại sau.” hoặc “Đã xảy ra lỗi. Vui lòng thử lại sau.”) trong hộp thoại. *Quay lại bước 3.* |
