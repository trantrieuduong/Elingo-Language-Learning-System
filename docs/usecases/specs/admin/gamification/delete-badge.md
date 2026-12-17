### Đặc tả chức năng xóa huy hiệu

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên xóa vĩnh viễn một huy hiệu chưa có người dùng nào đạt được khỏi hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Huy hiệu (Badge)”. |
| **Post-Condition(s)** | Huy hiệu và tệp ảnh biểu tượng gắn kèm (nếu có) bị xóa khỏi hệ thống và hành động xóa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại dòng huy hiệu cần xóa trong bảng danh sách, tác nhân nhấn nút “Xóa”.<br>2. Hệ thống mở hộp thoại “Xóa huy hiệu” với nội dung xác nhận: “Bạn có chắc chắn muốn xóa huy hiệu "[Tên huy hiệu]" ([Mã huy hiệu])? Hành động này không thể hoàn tác.”.<br>3. Tác nhân nhấn nút “Xác nhận xóa”.<br>4. Hệ thống kiểm tra sự tồn tại của huy hiệu và xác nhận chưa có người dùng nào đạt được huy hiệu này.<br>5. Hệ thống xóa huy hiệu, xóa tệp ảnh biểu tượng (nếu có), làm mới danh sách huy hiệu toàn hệ thống và ghi nhận nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại, loại bỏ huy hiệu khỏi bảng danh sách và hiển thị thông báo “Đã xóa huy hiệu “[Tên huy hiệu]” thành công”. |
| **Alternative Flow** | **A. Hủy thao tác xóa:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy” hoặc nút “Đóng hộp thoại”.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên huy hiệu. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Huy hiệu không còn tồn tại hoặc đã có người dùng đạt được huy hiệu này => hệ thống từ chối xóa và hiển thị thông báo lỗi tương ứng trong hộp thoại. *Use Case dừng lại.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi xóa huy hiệu => hệ thống hiển thị thông báo lỗi trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-11 |
