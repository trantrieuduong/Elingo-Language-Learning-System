### Đặc tả chức năng mở khóa tài khoản người dùng

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân mở khóa tài khoản người dùng đang bị khóa để khôi phục quyền truy cập hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên.<br>• Tài khoản người dùng mục tiêu đang ở trạng thái bị khóa, không phải tài khoản của chính tác nhân và không có vai trò Quản trị viên. |
| **Post-Condition(s)** | Tài khoản người dùng được chuyển sang trạng thái hoạt động bình thường, lý do khóa được xóa và thao tác được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân truy cập trang “Quản lý Người dùng” và chọn nút “Mở khóa tài khoản” tại người dùng đang bị khóa (hoặc nhấn “Mở khóa tài khoản này” trong hộp thoại chi tiết người dùng).<br>2. Hệ thống mở hộp thoại “Mở khóa tài khoản người dùng” hiển thị thông tin tài khoản được mở khóa và thông điệp xác nhận.<br>3. Tác nhân nhấn nút “Xác nhận mở khóa”.<br>4. Hệ thống kiểm tra tính hợp lệ, chuyển tài khoản sang trạng thái hoạt động, xóa lý do khóa, ghi nhận nhật ký hoạt động quản trị, đóng hộp thoại, cập nhật lại bảng danh sách và hiển thị thông báo “Đã mở khóa tài khoản thành công”. |
| **Alternative Flow** | **A. Hủy thao tác mở khóa:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên trạng thái tài khoản. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Tác nhân cố thao tác trên tài khoản của chính mình => hệ thống hiển thị thông báo lỗi “Bạn không thể thực hiện thao tác này trên tài khoản của chính mình” trong hộp thoại. *Use Case dừng lại.*<br>**4b.** Tài khoản mục tiêu là một quản trị viên khác => hệ thống hiển thị thông báo lỗi “Không thể thực hiện thao tác quản trị trên một quản trị viên khác” trong hộp thoại. *Use Case dừng lại.*<br>**4c.** Tài khoản mục tiêu hiện đang ở trạng thái hoạt động => hệ thống hiển thị thông báo lỗi “Tài khoản người dùng này hiện tại đang hoạt động” trong hộp thoại. *Use Case dừng lại.*<br>**4d.** Lỗi kết nối hoặc lỗi hệ thống khi gửi yêu cầu mở khóa => hệ thống hiển thị thông báo lỗi “Không thể mở khóa tài khoản. Vui lòng thử lại.” trong hộp thoại; tác nhân có thể nhấn lại nút “Xác nhận mở khóa”. *Quay lại bước 3.* |
| **Business Rule(s)** | Không có. |
