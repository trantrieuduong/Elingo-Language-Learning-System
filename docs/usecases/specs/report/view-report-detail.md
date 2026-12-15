### Đặc tả chức năng xem chi tiết báo cáo

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xem thông tin chi tiết và kết quả xử lý của một báo cáo vi phạm đã gửi. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống và đang ở trang “Báo cáo của tôi” có ít nhất một báo cáo. |
| **Post-Condition(s)** | Thông tin chi tiết của báo cáo được hiển thị trên hộp thoại “Chi tiết báo cáo”. |
| **Main Flow** | 1. Tác nhân nhấn biểu tượng xem chi tiết tại một báo cáo trong danh sách “Báo cáo của tôi”.<br>2. Hệ thống mở hộp thoại “Chi tiết báo cáo”, hiển thị thông tin của báo cáo từ hệ thống.<br>3. Hệ thống hiển thị đầy đủ các thông tin: Loại đối tượng, Trạng thái, Thời gian tạo, Thời gian giải quyết, Lý do vi phạm, Hình ảnh đính kèm và Ghi chú giải quyết từ admin.<br>4. Tác nhân nhấn nút “Đóng” hoặc phím Escape để đóng hộp thoại. |
| **Alternative Flow** | **A. Xem ảnh minh chứng kích thước đầy đủ:**<br>**A.1.** Tại bước 3, khi báo cáo có hình ảnh đính kèm, tác nhân nhấn vào một ảnh thu nhỏ.<br>**A.2.** Hệ thống mở ảnh đó ở cửa sổ mới để tác nhân xem rõ hơn. *Tiếp tục bước 4.* |
| **Exception Flow** | **2a.** Hệ thống không thể tải dữ liệu báo cáo mới nhất => hệ thống vẫn giữ thông tin hiện có từ danh sách để tác nhân xem. *Tiếp tục bước 3.* |
| **Business Rule(s)** | |
