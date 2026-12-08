### Đặc tả chức năng xem danh sách và chi tiết các mốc cấp độ

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân xem danh sách, tìm kiếm và theo dõi thông tin chi tiết các mốc cấp độ (Level) trên hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên. |
| **Post-Condition(s)** | Danh sách các mốc cấp độ và thông số chi tiết của từng cấp độ được hiển thị đúng theo điều kiện tra cứu hiện tại của tác nhân. |
| **Main Flow** | 1. Tác nhân truy cập trang “Quản lý Cấp độ (Level)” trong khu vực quản trị.<br>2. Hệ thống tải và hiển thị các thẻ thống kê tổng quan (“Tổng số cấp độ”, “Cấp độ cao nhất”, “Mốc XP cao nhất”) cùng bảng danh sách các mốc cấp độ (sắp xếp theo thứ tự cấp độ tăng dần) gồm các thông tin chi tiết: Cấp độ (kèm nhãn “Mặc định” đối với Cấp 1), XP yêu cầu, Danh hiệu, Cập nhật lần cuối và các nút thao tác tương ứng. |
| **Alternative Flow** | **A. Tìm kiếm cấp độ:**<br>**A.1.** Sau bước 2 của luồng chính, tác nhân nhập từ khóa vào ô “Tìm theo cấp độ hoặc danh hiệu...”.<br>**A.2.** Hệ thống lọc và hiển thị các cấp độ có số thứ tự hoặc danh hiệu khớp với từ khóa. *Use Case dừng lại.*<br>**B. Xóa bộ lọc:**<br>**B.1.** Sau bước 2 của luồng chính (khi đang nhập từ khóa tìm kiếm), tác nhân nhấn nút “Xóa bộ lọc”.<br>**B.2.** Hệ thống xóa từ khóa tìm kiếm và hiển thị lại toàn bộ danh sách cấp độ. *Use Case dừng lại.*<br>**C. Làm mới danh sách:**<br>**C.1.** Sau bước 2 của luồng chính, tác nhân nhấn nút “Làm mới”.<br>**C.2.** Hệ thống tải lại danh sách cấp độ mới nhất và cập nhật lại bảng cùng số liệu thống kê. *Use Case dừng lại.*<br>**D. Danh sách trống:**<br>**D.1.** Tại bước 2 của luồng chính, nếu chưa có mốc cấp độ nào trên hệ thống, hệ thống hiển thị thông báo “Chưa có cấp độ nào” trong bảng danh sách; nếu không có cấp độ nào khớp với từ khóa tìm kiếm, hệ thống hiển thị thông báo “Không tìm thấy cấp độ phù hợp với từ khóa tìm kiếm” trong bảng danh sách (tác nhân có thể thay đổi từ khóa hoặc nhấn “Xóa bộ lọc”). *Use Case dừng lại.* |
| **Exception Flow** | **2a.** Không thể tải danh sách cấp độ do lỗi kết nối hoặc lỗi hệ thống => hệ thống hiển thị thông báo “Không thể tải dữ liệu” kèm mô tả lỗi và nút “Thử lại”; tác nhân có thể nhấn nút “Thử lại” để tải lại danh sách. *Tiếp tục bước 2.* |
| **Business Rule(s)** | Không có. |
