### Đặc tả chức năng xóa thẻ chủ đề (Tag)

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên xóa một thẻ chủ đề (Tag) không còn được sử dụng khỏi hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang “Quản lý chủ đề (Tag)” và có ít nhất 1 thẻ chủ đề trong danh sách. |
| **Post-Condition(s)** | Thẻ chủ đề bị xóa khỏi hệ thống và hành động xóa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại bảng danh sách trên trang “Quản lý chủ đề (Tag)”, tác nhân nhấn nút “Xóa thẻ” tại dòng thẻ cần xóa.<br>2. Hệ thống mở hộp thoại “Xóa thẻ” với thông báo xác nhận “Bạn có chắc chắn muốn xóa thẻ này?” kèm tên thẻ chủ đề được chọn.<br>3. Tác nhân nhấn nút “Xóa thẻ” trong hộp thoại để xác nhận.<br>4. Hệ thống kiểm tra sự tồn tại của thẻ chủ đề và kiểm tra xem thẻ có đang được gán cho bộ từ hoặc bài học nào không.<br>5. Hệ thống xóa thẻ chủ đề và ghi nhận hành động xóa vào nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại và loại bỏ thẻ chủ đề khỏi bảng danh sách. |
| **Alternative Flow** | **A. Hủy thao tác xóa thẻ chủ đề:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên thẻ chủ đề. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Thẻ chủ đề không tồn tại trên hệ thống => hệ thống từ chối xóa và hiển thị thông báo lỗi “Thẻ chủ đề không tồn tại.” trong hộp thoại. *Use Case dừng lại.*<br>**4b.** Thẻ chủ đề đang được sử dụng trong ít nhất một bộ từ hoặc bài học => hệ thống từ chối xóa và hiển thị thông báo lỗi “Thẻ chủ đề đang được sử dụng trong các bộ từ hoặc bài học nên không thể xóa.” trong hộp thoại. *Use Case dừng lại.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi xóa thẻ chủ đề => hệ thống hiển thị thông báo lỗi tương ứng từ hệ thống (như “Mất kết nối mạng hoặc không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối internet.”, “Yêu cầu quá thời gian chờ. Vui lòng thử lại sau.” hoặc “Đã xảy ra lỗi. Vui lòng thử lại sau.”) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-18 |
