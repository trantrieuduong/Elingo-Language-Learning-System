### Đặc tả chức năng xem danh sách thẻ từ vựng trong chủ đề

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân xem danh sách các thẻ từ vựng bên trong một chủ đề (của hệ thống hoặc của người dùng) trong khu vực quản trị. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang chi tiết của một bộ từ. |
| **Post-Condition(s)** | Thông tin tổng quan của chủ đề và danh sách thẻ từ vựng thuộc chủ đề đó được hiển thị chính xác theo thứ tự hiện tại. |
| **Main Flow** | 1. Tại bảng “Danh sách Chủ đề” trên trang chi tiết bộ từ, tác nhân nhấn vào tên chủ đề hoặc nút “Xem thẻ từ vựng” tại dòng chủ đề cần xem.<br>2. Hệ thống chuyển tác nhân đến trang chi tiết chủ đề.<br>3. Hệ thống tải thông tin bộ từ, chủ đề và danh sách thẻ từ vựng thuộc chủ đề gồm các cột: thứ tự (`#`), “Thuật ngữ” (kèm từ loại nếu có), “Phiên âm”, “Nghĩa tiếng Việt”, “Giải thích”, “Ví dụ minh họa”, “Hình ảnh” và “Thao tác”. |
| **Alternative Flow** | **A. Trạng thái chủ đề chưa có thẻ từ vựng:**<br>**A.1.** Tại bước 3 của luồng chính, nếu chủ đề không có thẻ từ vựng nào, hệ thống hiển thị thông báo “Không có bản ghi nào” trong bảng danh sách. *Use Case dừng lại.*<br>**B. Xem danh sách thẻ trong chủ đề thuộc bộ từ người dùng:**<br>**B.1.** Tại bước 3 của luồng chính, nếu chủ đề thuộc bộ từ do người dùng tạo, hệ thống ẩn nút “Thêm thẻ từ vựng”, ẩn nút “Sắp xếp thứ tự” và hiển thị trạng thái chỉ xem (“Read-only”) tại cột “Thao tác”. *Use Case dừng lại.*<br>**C. Nghe phát âm của thẻ từ vựng:**<br>**C.1.** Sau bước 3 của luồng chính, tác nhân nhấn nút “Nghe phát âm” tại mục phiên âm có tệp âm thanh đính kèm.<br>**C.2.** Hệ thống phát tệp âm thanh phát âm tương ứng của thẻ. *Use Case dừng lại.* |
| **Exception Flow** | **3a.** Chủ đề hoặc bộ từ không tồn tại, hoặc không thể tải dữ liệu do lỗi kết nối hoặc lỗi hệ thống => hệ thống hiển thị thông báo “Không thể tải dữ liệu” kèm mô tả lỗi và nút “Thử lại”; tác nhân nhấn nút “Thử lại” để tải lại dữ liệu. *Tiếp tục bước 3.* |
| **Business Rule(s)** | |
