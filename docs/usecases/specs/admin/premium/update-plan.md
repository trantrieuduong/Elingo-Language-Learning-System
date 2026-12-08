### Đặc tả chức năng chỉnh sửa gói premium

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân cập nhật tên và giá cước của một gói premium hiện có trên hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang “Quản lý Gói thuê bao Premium” và danh sách có ít nhất một gói thuê bao. |
| **Post-Condition(s)** | Tên và giá cước của gói thuê bao được cập nhật (giá mới chỉ áp dụng cho các giao dịch mới, không ảnh hưởng đến gói đang hoạt động của học viên); hành động cập nhật được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân nhấn nút “Chỉnh sửa” tại gói thuê bao cần cập nhật.<br>2. Hệ thống mở hộp thoại “Cập nhật gói thuê bao” với các thông tin hiện tại của gói (cho phép sửa Tên gói thuê bao, Giá cước; khóa chỉnh sửa Đơn vị tiền tệ và Thời hạn hiệu lực).<br>3. Tác nhân chỉnh sửa Tên gói thuê bao hoặc Giá cước.<br>4. Tác nhân nhấn nút “Lưu thay đổi”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào và sự tồn tại của gói thuê bao.<br>6. Hệ thống cập nhật thông tin gói thuê bao và ghi nhận nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại, cập nhật dòng dữ liệu tương ứng trên bảng danh sách và hiển thị thông báo “Đã cập nhật gói thuê bao thành công”. |
| **Alternative Flow** | **A. Hủy thao tác chỉnh sửa:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên thông tin cũ của gói thuê bao. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Tên gói thuê bao để trống hoặc chỉ chứa khoảng trắng => hệ thống hiển thị thông báo lỗi “Vui lòng nhập tên gói thuê bao” trong hộp thoại. *Quay lại bước 3.*<br>**5b.** Tên gói thuê bao vượt quá 150 ký tự => hệ thống hiển thị thông báo lỗi “Tên gói không được vượt quá 150 ký tự” trong hộp thoại. *Quay lại bước 3.*<br>**5c.** Giá cước để trống, không phải số hợp lệ hoặc nhỏ hơn 0 => hệ thống hiển thị thông báo lỗi “Vui lòng nhập giá cước hợp lệ (>= 0)” trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu thay đổi => hệ thống hiển thị thông báo lỗi “Không thể thực hiện thao tác. Vui lòng thử lại.” trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | Không có. |
