### Đặc tả chức năng công khai bộ từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng công khai bộ từ vựng cá nhân từ trạng thái “Bản nháp” để chia sẻ với cộng đồng (hoặc chuyển ngược lại về “Bản nháp”). |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang danh sách bộ từ vựng tại tab “Bộ từ của tôi” và là chủ sở hữu của bộ từ vựng. |
| **Post-Condition(s)** | Bộ từ vựng chuyển sang trạng thái “Đã công khai” và hiển thị trong mục “Bộ từ cộng đồng” hoặc chuyển về trạng thái “Bản nháp” nếu tác nhân thu hồi công khai. |
| **Main Flow** | 1. Tác nhân mở “Tùy chọn bộ từ” trên một bộ từ vựng cá nhân đang ở trạng thái “Bản nháp”.<br>2. Tác nhân chọn “Công khai bộ từ này”.<br>3. Hệ thống kiểm tra điều kiện công khai bộ từ vựng (bộ từ phải có ít nhất một thẻ từ vựng).<br>4. Hệ thống cập nhật trạng thái bộ từ sang “Đã công khai”, ghi nhận thời điểm công khai, hiển thị thông báo “Đã cập nhật trạng thái bộ từ vựng!”. |
| **Alternative Flow** | **A. Chuyển bộ từ đang công khai về bản nháp:**<br>**A.1.** Tại bước 1, tác nhân mở “Tùy chọn bộ từ” trên một bộ từ vựng cá nhân đang ở trạng thái “Đã công khai”.<br>**A.2.** Tác nhân chọn “Chuyển về bản nháp”.<br>**A.3.** Hệ thống cập nhật trạng thái bộ từ về “Bản nháp”, hiển thị thông báo “Đã cập nhật trạng thái bộ từ vựng!”. *Use Case dừng lại.* |
| **Exception Flow** | **3a.** Bộ từ vựng chưa có thẻ từ vựng nào => hệ thống từ chối công khai và hiển thị thông báo “Không thể công khai bộ từ không có từ vựng.”. *Use Case dừng lại.*<br>**3b.** Bộ từ vựng không tồn tại => hệ thống từ chối thao tác và hiển thị thông báo “Bộ từ vựng không tồn tại”. *Use Case dừng lại.*<br>**3c.** Hệ thống gặp sự cố khi cập nhật trạng thái bộ từ => hệ thống hiển thị thông báo “Đã xảy ra lỗi. Vui lòng thử lại sau.”. *Use Case dừng lại.*<br>**A.3a.** Bộ từ vựng không tồn tại => hệ thống từ chối thao tác và hiển thị thông báo “Bộ từ vựng không tồn tại.”. *Use Case dừng lại.*<br>**A.3b.** Hệ thống gặp sự cố khi cập nhật trạng thái bộ từ => hệ thống hiển thị thông báo “Đã xảy ra lỗi. Vui lòng thử lại sau.”. *Use Case dừng lại.* |
| **Business Rule(s)** | BR-25 |
