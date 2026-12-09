### Đặc tả chức năng sắp xếp thứ tự các chủ đề trong bộ từ hệ thống

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân thay đổi thứ tự hiển thị của các chủ đề (Topic) bên trong một bộ từ hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang chi tiết của một bộ từ hệ thống và bộ từ có ít nhất 2 chủ đề. |
| **Post-Condition(s)** | Thứ tự hiển thị của các chủ đề trong bộ từ hệ thống được cập nhật liên tiếp theo vị trí mới và hành động sắp xếp được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại bảng “Danh sách Chủ đề” trên trang chi tiết bộ từ hệ thống, tác nhân nhấn nút “Di chuyển lên” hoặc “Di chuyển xuống” tại dòng chủ đề cần thay đổi vị trí.<br>2. Hệ thống hoán đổi vị trí hiển thị của chủ đề được chọn với chủ đề liền kề trên giao diện.<br>3. Hệ thống kiểm tra sự tồn tại của bộ từ, xác nhận đây là bộ từ hệ thống, kiểm tra danh sách thứ tự chủ đề hợp lệ (đầy đủ, không trùng lặp và toàn bộ chủ đề đều thuộc bộ từ).<br>4. Hệ thống lưu lại số thứ tự mới liên tiếp (từ 1 trở đi) cho các chủ đề trong bộ từ và ghi nhận hành động sắp xếp vào nhật ký hoạt động quản trị. |
| **Alternative Flow** | Không có. |
| **Exception Flow** | **1a.** Tác nhân thao tác tại chủ đề đầu tiên (nút “Di chuyển lên”) hoặc chủ đề cuối cùng (nút “Di chuyển xuống”) => nút tương ứng bị vô hiệu hóa, không thể thực hiện thao tác. *Use Case dừng lại.*<br>**4a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu thứ tự => hệ thống hiển thị thông báo lỗi cho tác nhân và tự động tải lại dữ liệu bộ từ cùng danh sách chủ đề để khôi phục thứ tự ban đầu. *Quay lại bước 1.*<br>**4b.** Quá trình tải lại dữ liệu để khôi phục thất bại do lỗi kết nối hoặc lỗi hệ thống => hệ thống hiển thị thông báo “Không thể tải dữ liệu” kèm mô tả lỗi và nút “Thử lại”; tác nhân nhấn nút “Thử lại” để tải lại dữ liệu. *Tiếp tục bước 1.* |
| **Business Rule(s)** | BR-17, BR-18 |
