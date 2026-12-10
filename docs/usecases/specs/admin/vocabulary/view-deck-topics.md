### Đặc tả chức năng xem danh sách chủ đề trong bộ từ

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân xem danh sách các chủ đề (Topic) bên trong một bộ từ vựng (của hệ thống hoặc của người dùng) trong khu vực quản trị. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Bộ từ”. |
| **Post-Condition(s)** | Thông tin tổng quan của bộ từ cùng danh sách các chủ đề thuộc bộ từ đó được hiển thị chính xác theo thứ tự hiện tại. |
| **Main Flow** | 1. Tại bảng danh sách bộ từ trên trang “Quản lý Bộ từ”, tác nhân nhấn vào tên bộ từ hoặc nút “Xem chi tiết” tại dòng bộ từ cần xem.<br>2. Hệ thống chuyển tác nhân đến trang chi tiết bộ từ.<br>3. Hệ thống tải thông tin bộ từ và danh sách chủ đề thuộc bộ từ (sắp xếp theo thứ tự tăng dần) gồm các cột: “Thứ tự”, “Tên chủ đề”, “Số từ vựng” và “Thao tác”. |
| **Alternative Flow** | **A. Trạng thái bộ từ chưa có chủ đề:**<br>**A.1.** Tại bước 3 của luồng chính, nếu bộ từ không có chủ đề nào, hệ thống hiển thị thông báo “Không có bản ghi nào” trong bảng “Danh sách Chủ đề”. *Use Case dừng lại.*<br>**B. Xem danh sách chủ đề thuộc bộ từ người dùng:**<br>**B.1.** Tại bước 3 của luồng chính, nếu bộ từ do người dùng tạo, hệ thống hiển thị cảnh báo “Nội dung do người dùng tạo (ID: [ID chủ sở hữu]). Quản trị viên chỉ có quyền kiểm duyệt nội dung và xóa cứng nếu vi phạm quy định cộng đồng.”, ẩn nút “Thêm chủ đề mới”, ẩn nút “Sắp xếp thứ tự” và chỉ giữ nút “Xem thẻ từ vựng” tại cột “Thao tác”. *Use Case dừng lại.* |
| **Exception Flow** | **3a.** Bộ từ không tồn tại hoặc không thể tải dữ liệu bộ từ/danh sách chủ đề do lỗi kết nối hoặc lỗi hệ thống => hệ thống hiển thị thông báo “Không thể tải dữ liệu” kèm mô tả lỗi và nút “Thử lại”; tác nhân nhấn nút “Thử lại” để tải lại dữ liệu. *Tiếp tục bước 3.* |
| **Business Rule(s)** | |
