### Đặc tả chức năng xóa cấp độ

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên xóa vĩnh viễn mốc cấp độ cao nhất hiện tại khi chưa có người dùng nào đạt cấp độ đó. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang “Quản lý Cấp độ (Level)”, cấp độ cần xóa là cấp độ cao nhất hiện tại và không phải cấp độ mặc định (Cấp 1). |
| **Post-Condition(s)** | Mốc cấp độ bị xóa vĩnh viễn khỏi hệ thống và hành động xóa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại dòng cấp độ cao nhất hiện tại trong bảng danh sách, tác nhân nhấn nút “Xóa”.<br>2. Hệ thống mở hộp thoại “Xóa cấp độ” với nội dung xác nhận: “Bạn có chắc chắn muốn xóa Cấp [Số cấp độ] ([Số XP] XP)? Hành động này không thể hoàn tác.”.<br>3. Tác nhân nhấn nút “Xác nhận xóa”.<br>4. Hệ thống kiểm tra điều kiện xóa (không phải Cấp 1, là cấp độ cao nhất hiện tại và chưa có người dùng nào đang ở cấp độ này).<br>5. Hệ thống xóa vĩnh viễn mốc cấp độ, làm mới danh sách cấp độ toàn hệ thống và ghi nhận nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại, loại bỏ cấp độ khỏi bảng danh sách và hiển thị thông báo “Đã xóa cấp độ [Số cấp độ] thành công”. |
| **Alternative Flow** | **A. Hủy thao tác xóa:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy” hoặc nút “Đóng hộp thoại”.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên cấp độ. *Use Case dừng lại.* |
| **Exception Flow** | **1a.** Cấp độ là cấp độ mặc định (Cấp 1) hoặc không phải cấp độ cao nhất hiện tại => nút “Xóa” bị vô hiệu hóa trên giao diện kèm chú giải lý do không thể xóa. *Use Case dừng lại.*<br>**4a.** Cấp độ không tồn tại, không còn là cấp độ cao nhất hoặc đang có người dùng đạt cấp độ này => hệ thống từ chối xóa và hiển thị thông báo lỗi tương ứng trong hộp thoại. *Use Case dừng lại.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi xóa cấp độ => hệ thống hiển thị thông báo lỗi trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-10b, BR-10c |
