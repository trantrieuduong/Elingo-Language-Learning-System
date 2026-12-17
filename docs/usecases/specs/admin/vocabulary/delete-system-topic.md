### Đặc tả chức năng xóa chủ đề trong bộ từ

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên xóa một chủ đề (Topic) khỏi bộ từ vựng hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang chi tiết của một bộ từ hệ thống và bộ từ có ít nhất 1 chủ đề. |
| **Post-Condition(s)** | Chủ đề bị xóa khỏi bộ từ; các thẻ từ vựng thuộc chủ đề này (nếu có) được tách khỏi bộ từ và chủ đề sang trạng thái thẻ mồ côi; số lượng chủ đề và số lượng từ vựng của bộ từ được cập nhật giảm tương ứng; hành động xóa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại bảng “Danh sách Chủ đề” trên trang chi tiết bộ từ hệ thống, tác nhân nhấn nút “Xóa chủ đề” tại dòng chủ đề cần xóa.<br>2. Hệ thống mở hộp thoại “Xóa chủ đề” với thông báo xác nhận “Bạn có chắc chắn muốn xóa chủ đề này?” kèm tên chủ đề được chọn.<br>3. Tác nhân nhấn nút “Xóa chủ đề” trong hộp thoại để xác nhận.<br>4. Hệ thống kiểm tra sự tồn tại của chủ đề và xác nhận chủ đề thuộc bộ từ hệ thống.<br>5. Hệ thống tách toàn bộ thẻ từ vựng thuộc chủ đề (nếu có) sang trạng thái thẻ mồ côi, xóa chủ đề, cập nhật giảm số lượng chủ đề và số lượng từ vựng của bộ từ, đồng thời ghi nhận hành động xóa vào nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại và loại bỏ chủ đề khỏi bảng “Danh sách Chủ đề”. |
| **Alternative Flow** | **A. Hủy thao tác xóa chủ đề:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên chủ đề. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Chủ đề không tồn tại hoặc không thuộc bộ từ hệ thống => hệ thống từ chối xóa và hiển thị thông báo lỗi cụ thể trong hộp thoại. *Use Case dừng lại.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi xóa chủ đề => hệ thống hiển thị thông báo lỗi tương ứng từ hệ thống (như “Mất kết nối mạng hoặc không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối internet.”, “Yêu cầu quá thời gian chờ. Vui lòng thử lại sau.” hoặc “Đã xảy ra lỗi. Vui lòng thử lại sau.”) trong hộp thoại. *Quay lại bước 3.* |
