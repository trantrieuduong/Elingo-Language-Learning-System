### Đặc tả chức năng thêm bộ từ vựng cá nhân

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng tạo một bộ từ vựng cá nhân mới trong mục “Bộ từ của tôi”. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang ở trang danh sách bộ từ vựng tại tab “Bộ từ của tôi”. |
| **Post-Condition(s)** | Bộ từ vựng cá nhân mới được tạo ở trạng thái “Bản nháp”, hiển thị trong danh sách “Bộ từ của tôi”. |
| **Main Flow** | 1. Tác nhân nhấn nút “Tạo bộ từ mới”.<br>2. Hệ thống hiển thị hộp thoại “Tạo bộ từ” với các trường: Tên bộ từ vựng, Mô tả bộ từ.<br>3. Tác nhân nhập Tên bộ từ vựng (bắt buộc) và Mô tả bộ từ (không bắt buộc).<br>4. Tác nhân nhấn nút “Tạo bộ từ vựng”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào và giới hạn số lượng bộ từ vựng cá nhân tối đa.<br>6. Hệ thống tạo bộ từ vựng mới ở trạng thái “Bản nháp”, đóng hộp thoại, hiển thị thông báo “Tạo bộ từ vựng mới thành công!” và cập nhật lại danh sách “Bộ từ của tôi”. |
| **Alternative Flow** | **A. Hủy thêm bộ từ vựng cá nhân:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy” (hoặc đóng hộp thoại).<br>**A.2.** Hệ thống đóng hộp thoại, không tạo bộ từ vựng. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “Tên bộ từ vựng *” để trống => hệ thống hiển thị thông báo lỗi “Tên bộ từ vựng không được để trống” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5b.** Tên bộ từ vựng vượt quá 50 ký tự => hệ thống hiển thị thông báo lỗi “Tên bộ từ vựng không được vượt quá 50 ký tự” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5c.** Mô tả bộ từ vượt quá 255 ký tự => hệ thống hiển thị thông báo lỗi “Mô tả bộ từ vựng không được vượt quá 255 ký tự” ngay dưới trường tương ứng. *Quay lại bước 3.*<br>**5d.** Tác nhân đã đạt giới hạn tối đa 5 bộ từ vựng cá nhân => hệ thống hiển thị thông báo lỗi “Bạn đã đạt số lượng bộ từ vựng tối đa cho phép.”. *Use Case dừng lại.*<br>**5e.** Hệ thống gặp sự cố khi tạo bộ từ vựng => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, hộp thoại vẫn mở với nút “Tạo bộ từ vựng” cho phép thử lại. *Quay lại bước 4.* |
| **Business Rule(s)** | BR-24 |
