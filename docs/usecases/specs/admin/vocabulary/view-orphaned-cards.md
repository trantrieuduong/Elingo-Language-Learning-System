### Đặc tả chức năng xem thẻ mồ côi

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân xem số liệu thống kê và danh sách các thẻ từ vựng mồ côi (không thuộc bất kì bộ từ và chủ đề nào) trong khu vực quản trị. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Bộ từ”. |
| **Post-Condition(s)** | Số liệu thống kê tổng quan và danh sách thẻ mồ côi được hiển thị chính xác theo trang hiện tại. |
| **Main Flow** | 1. Tại trang “Quản lý Bộ từ”, tác nhân chọn mục “Card mồ côi”.<br>2. Hệ thống tải đồng thời số liệu thống kê thẻ mồ côi và danh sách thẻ mồ côi phân trang (tối đa 20 thẻ mỗi trang, sắp xếp mới nhất trước).<br>3. Hệ thống hiển thị 3 thẻ thống kê (“Tổng card mồ côi”, “An toàn để xóa”, “Giữ lại do đang học”) cùng bảng danh sách thẻ mồ côi gồm các cột: “ID”, “Thuật ngữ & Phiên âm” (kèm từ loại nếu có), “Nghĩa tiếng Việt” (kèm giải thích tiếng Việt nếu có) và “Tài nguyên Media” (“Hình ảnh”, “Âm thanh ([số lượng])” hoặc “Không có”). |
| **Alternative Flow** | **A. Chuyển trang danh sách thẻ mồ côi:**<br>**A.1.** Sau bước 3 của luồng chính, tác nhân nhấn nút chuyển trang hoặc nhập số trang và nhấn Enter trên thanh phân trang.<br>**A.2.** Hệ thống tải và hiển thị danh sách thẻ mồ côi tại trang tương ứng. *Use Case dừng lại.*<br>**B. Làm mới dữ liệu:**<br>**B.1.** Sau bước 3 của luồng chính, tác nhân nhấn nút “Làm mới”.<br>**B.2.** Hệ thống tải lại số liệu thống kê và danh sách thẻ mồ côi tại trang hiện tại. *Use Case dừng lại.*<br>**C. Trạng thái không có thẻ mồ côi:**<br>**C.1.** Tại bước 3 của luồng chính, nếu hệ thống không có thẻ mồ côi nào, hệ thống hiển thị thông báo “Không có card mồ côi nào trong hệ thống” trong bảng danh sách và ẩn thanh phân trang. *Use Case dừng lại.* |
| **Exception Flow** | **2a.** Không thể tải số liệu thống kê hoặc danh sách thẻ mồ côi do lỗi kết nối hoặc lỗi hệ thống => hệ thống hiển thị thông báo “Không thể tải dữ liệu” kèm mô tả lỗi và nút “Thử lại”; tác nhân nhấn nút “Thử lại” để tải lại dữ liệu. *Tiếp tục bước 2.* |
| **Business Rule(s)** | |
