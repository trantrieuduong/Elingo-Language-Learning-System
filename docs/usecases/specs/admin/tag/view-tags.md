### Đặc tả chức năng xem danh sách và tìm kiếm thẻ chủ đề (Tag)

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân xem danh sách, tìm kiếm và xem thông tin các thẻ chủ đề (Tag) dùng để phân loại bộ từ và bài học trong khu vực quản trị. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên. |
| **Post-Condition(s)** | Danh sách thẻ chủ đề hoặc kết quả tìm kiếm phù hợp được hiển thị chính xác trên màn hình. |
| **Main Flow** | 1. Tác nhân truy cập trang “Quản lý chủ đề (Tag)” trong khu vực quản trị.<br>2. Hệ thống tải toàn bộ danh sách thẻ chủ đề.<br>3. Hệ thống hiển thị số lượng thẻ chủ đề hiện có cùng bảng danh sách gồm các cột: “Mã thẻ”, “Tên thẻ chủ đề” và “Thao tác”. |
| **Alternative Flow** | **A. Tìm kiếm thẻ chủ đề:**<br>**A.1.** Sau bước 3 của luồng chính, tác nhân nhập từ khóa vào ô “Tìm kiếm theo tên thẻ...”.<br>**A.2.** Hệ thống lọc và hiển thị các thẻ chủ đề có tên chứa từ khóa đã nhập (không phân biệt chữ hoa, chữ thường) cùng số lượng kết quả tương ứng. *Use Case dừng lại.*<br>**B. Trạng thái không có dữ liệu:**<br>**B.1.** Tại bước 3 hoặc bước A.2, nếu không có thẻ chủ đề nào (hoặc không có kết quả khớp với từ khóa tìm kiếm), hệ thống hiển thị thông báo “Không có bản ghi nào” trong bảng danh sách. *Use Case dừng lại.* |
| **Exception Flow** | **2a.** Không thể tải danh sách thẻ chủ đề do lỗi kết nối hoặc lỗi hệ thống => hệ thống hiển thị thông báo “Không thể tải dữ liệu” kèm mô tả lỗi và nút “Thử lại”; tác nhân nhấn nút “Thử lại” để tải lại danh sách. *Tiếp tục bước 2.* |
| **Business Rule(s)** | |
