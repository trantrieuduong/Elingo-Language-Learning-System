### Đặc tả chức năng xem danh sách và chi tiết gói premium

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân xem danh sách, tìm kiếm, lọc và theo dõi thông tin chi tiết các gói premium trên hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên. |
| **Post-Condition(s)** | Danh sách gói thuê bao và các thông tin chi tiết của từng gói được hiển thị đúng theo điều kiện tra cứu hiện tại của tác nhân. |
| **Main Flow** | 1. Tác nhân truy cập trang “Quản lý Gói thuê bao Premium” trong khu vực quản trị.<br>2. Hệ thống tải toàn bộ danh sách gói thuê bao (sắp xếp theo giá cước tăng dần và mã gói tăng dần).<br>3. Hệ thống hiển thị thẻ thống kê tổng quan (“Tổng số gói”, “Đang mở bán”, “Đang tạm ngưng”) và bảng danh sách gói thuê bao gồm các thông tin chi tiết: ID, Tên gói (kèm đơn vị tiền tệ), Giá cước, Thời hạn (ngày), Trạng thái (“Đang mở bán” hoặc “Tạm ngưng”), Cập nhật lần cuối và các nút thao tác tương ứng. |
| **Alternative Flow** | **A. Tìm kiếm và lọc danh sách gói thuê bao:**<br>**A.1.** Sau bước 3 của luồng chính, tác nhân nhập từ khóa vào ô “Tìm kiếm theo tên gói hoặc tiền tệ...” hoặc chọn bộ lọc trạng thái (“Tất cả trạng thái”, “Đang mở bán”, “Tạm ngưng”).<br>**A.2.** Hệ thống lọc và hiển thị các gói thuê bao khớp với điều kiện đã chọn. *Use Case dừng lại.*<br>**B. Làm mới danh sách:**<br>**B.1.** Sau bước 3 của luồng chính, tác nhân nhấn nút “Làm mới”.<br>**B.2.** Hệ thống tải lại danh sách gói thuê bao mới nhất từ máy chủ và cập nhật lại bảng cùng số liệu thống kê. *Use Case dừng lại.*<br>**C. Danh sách trống:**<br>**C.1.** Tại bước 3 của luồng chính (hoặc sau khi lọc), nếu chưa có gói thuê bao nào hoặc không có gói nào phù hợp với từ khóa và bộ lọc đang chọn, hệ thống hiển thị thông báo “Chưa có gói thuê bao nào phù hợp với bộ lọc.” trong bảng danh sách; tác nhân có thể thay đổi từ khóa hoặc chọn lại trạng thái lọc. *Use Case dừng lại.* |
| **Exception Flow** | **2a.** Không thể tải danh sách gói thuê bao do lỗi kết nối hoặc lỗi hệ thống => hệ thống hiển thị thông báo “Không thể tải dữ liệu” kèm mô tả lỗi và nút “Thử lại”; tác nhân có thể nhấn nút “Thử lại” để tải lại danh sách. *Tiếp tục bước 2.* |
| **Business Rule(s)** | Không có. |
