### Đặc tả chức năng xác thực tài khoản

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép khách vãng lai xác thực email của tài khoản bằng mã OTP 6 chữ số để hoàn tất kích hoạt và đăng nhập vào hệ thống. |
| **Actor(s)** | Khách vãng lai |
| **Pre-Condition(s)** | • Tác nhân chưa đăng nhập vào hệ thống.<br>• Tài khoản của tác nhân đã được tạo với trạng thái chưa xác thực và mã OTP đã được gửi đến email đăng ký. |
| **Post-Condition(s)** | Tài khoản của tác nhân được chuyển sang trạng thái đã xác thực, mã OTP đã sử dụng bị vô hiệu hóa và tác nhân được chuyển hướng về trang đăng nhập. |
| **Main Flow** | 1. Tác nhân được chuyển đến trang “Xác thực tài khoản” với mô tả: “Nhập mã gồm 6 chữ số đã được gửi đến email đăng ký của bạn.”.<br>2. Tác nhân nhập mã OTP gồm 6 chữ số vào trường “Mã xác thực”.<br>3. Tác nhân nhấn nút “Xác thực tài khoản”.<br>4. Hệ thống kiểm tra tính hợp lệ của thông tin tài khoản và mã OTP.<br>5. Hệ thống cập nhật tài khoản sang trạng thái đã xác thực, vô hiệu hóa mã OTP, hiển thị thông báo “Tài khoản đã được xác thực thành công. Bạn có thể đăng nhập ngay.” và chuyển tác nhân về trang đăng nhập. |
| **Alternative Flow** | **A. Gửi lại mã xác thực:**<br>**A.1.** Tại bước 2 của luồng chính, khi không trong thời gian chờ (60 giây sau lần gửi lại trước), tác nhân nhấn nút “Gửi lại mã xác thực”.<br>**A.2.** Hệ thống tạo mã OTP mới, gửi đến email đăng ký của tác nhân, hiển thị thông báo “Mã xác thực mới đã được gửi đến email của bạn.” và bắt đầu đếm ngược 60 giây trước lần gửi lại tiếp theo. *Quay lại bước 2.* |
| **Exception Flow** | **3a.** Quá nhiều yêu cầu xác thực trong thời gian ngắn => hệ thống kích hoạt cơ chế giới hạn và hiển thị thông báo lỗi “Quá nhiều yêu cầu, vui lòng thử lại sau.”. *Use Case dừng lại.*<br>**4a.** Trường “Mã xác thực” để trống => hệ thống hiển thị thông báo lỗi “Mã OTP là bắt buộc.” ngay dưới trường tương ứng. *Quay lại bước 2.*<br>**4b.** Mã OTP không chính xác hoặc đã hết hạn => hệ thống hiển thị thông báo lỗi “Mã OTP không chính xác hoặc đã hết hạn.” ngay dưới trường tương ứng. *Quay lại bước 2.*<br>**A.1a.** Quá nhiều yêu cầu gửi lại mã trong thời gian ngắn => hệ thống kích hoạt cơ chế giới hạn và hiển thị thông báo lỗi “Quá nhiều yêu cầu, vui lòng thử lại sau.”. *Use Case dừng lại.* |
| **Business Rule(s)** | BR-03, BR-05 |
