### Đặc tả chức năng đánh dấu thông báo đã đọc

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng đánh dấu một thông báo chưa đọc hoặc toàn bộ thông báo chưa đọc là đã đọc trên bảng thông báo. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang mở bảng “Thông báo” và có ít nhất một thông báo chưa đọc. |
| **Post-Condition(s)** | Thông báo được chọn (hoặc toàn bộ thông báo của tác nhân) được cập nhật sang trạng thái đã đọc và số lượng thông báo chưa đọc trên giao diện giảm tương ứng (hoặc về 0). |
| **Main Flow** | 1. Trên bảng “Thông báo”, tác nhân nhấn nút “Đánh dấu đã đọc” trên một thông báo chưa đọc.<br>2. Hệ thống cập nhật trạng thái thông báo đó thành đã đọc.<br>3. Hệ thống bỏ đánh dấu chưa đọc trên thông báo, ẩn nút “Đánh dấu đã đọc” của thông báo đó và giảm số lượng thông báo chưa đọc đi 1. |
| **Alternative Flow** | **A. Đánh dấu tất cả thông báo đã đọc:**<br>**A.1.** Tại bước 1, tác nhân nhấn nút “Đánh dấu tất cả đã đọc” ở đầu bảng “Thông báo”.<br>**A.2.** Hệ thống cập nhật toàn bộ thông báo chưa đọc của tác nhân thành đã đọc.<br>**A.3.** Hệ thống chuyển toàn bộ danh sách hiển thị sang trạng thái đã đọc, ẩn các nút “Đánh dấu đã đọc”, “Đánh dấu tất cả đã đọc” và ẩn số lượng thông báo chưa đọc. |
| **Exception Flow** | **2a.** Hệ thống gặp sự cố khi đánh dấu một thông báo đã đọc => hệ thống giữ nguyên trạng thái chưa đọc của thông báo, báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, nút “Đánh dấu đã đọc” vẫn hiển thị cho phép thử lại. *Quay lại bước 1.*<br>**A.2a.** Hệ thống gặp sự cố khi đánh dấu tất cả thông báo đã đọc => hệ thống giữ nguyên trạng thái chưa đọc hiện có và hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, nút “Đánh dấu tất cả đã đọc” vẫn hiển thị cho phép thử lại. *Quay lại bước A.1.* |
| **Business Rule(s)** | |
