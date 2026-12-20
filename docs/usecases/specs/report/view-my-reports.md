### Đặc tả chức năng xem danh sách báo cáo của tôi

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xem danh sách các báo cáo vi phạm mà mình đã gửi và theo dõi trạng thái xử lý. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống. |
| **Post-Condition(s)** | Danh sách báo cáo vi phạm đã gửi của tác nhân được hiển thị theo thứ tự mới nhất trước, kèm phân trang. |
| **Main Flow** | 1. Tác nhân chọn mục “Báo cáo của tôi” từ menu tài khoản trên thanh điều hướng.<br>2. Hệ thống chuyển tác nhân đến trang “Báo cáo của tôi”, tải danh sách báo cáo đã gửi của tác nhân (tối đa 10 báo cáo mỗi trang, sắp xếp theo thời gian tạo mới nhất).<br>3. Hệ thống hiển thị bảng danh sách gồm các cột: Đối tượng, Nội dung báo cáo (rút gọn nếu quá dài), Trạng thái (“Đang chờ xử lý”, “Đã giải quyết” hoặc “Đã từ chối”), Ngày gửi và Thao tác. |
| **Alternative Flow** | **A. Danh sách báo cáo trống:**<br>**A.1.** Tại bước 2, nếu tác nhân chưa gửi báo cáo nào, hệ thống hiển thị trạng thái rỗng với nội dung “Chưa có báo cáo nào”. *Use Case dừng lại.*<br>**B. Chuyển trang danh sách:**<br>**B.1.** Tại bước 3, khi tổng số trang lớn hơn 1, tác nhân chọn số trang hoặc nút chuyển trang trên thanh phân trang.<br>**B.2.** Hệ thống tải danh sách báo cáo của trang tương ứng. *Tiếp tục bước 3.*<br>**C. Xem chi tiết một báo cáo:**<br>**C.1.** Tại bước 3, tác nhân nhấn biểu tượng xem chi tiết ở cột “Thao tác” của một báo cáo.<br>**C.2.** Hệ thống mở hộp thoại “Chi tiết báo cáo” của báo cáo tương ứng. *Use Case dừng lại.* |
| **Exception Flow** | **2a.** Hệ thống không thể tải danh sách báo cáo => hệ thống hiển thị thông báo lỗi “Không thể tải danh sách báo cáo. Vui lòng thử lại.” kèm nút “Thử lại”; khi tác nhân nhấn “Thử lại”, hệ thống tải lại danh sách báo cáo. *Tiếp tục bước 3.*<br>**B.2a.** Hệ thống không thể tải danh sách báo cáo khi chuyển trang => hệ thống hiển thị thông báo lỗi “Không thể tải danh sách báo cáo. Vui lòng thử lại.” kèm nút “Thử lại”; khi tác nhân nhấn “Thử lại”, hệ thống tải lại trang báo cáo tương ứng. *Tiếp tục bước 3.* |
