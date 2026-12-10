### Đặc tả chức năng sắp xếp thứ tự các chủ đề trong bộ từ hệ thống

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân thay đổi thứ tự hiển thị của các chủ đề (Topic) bên trong một bộ từ hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang chi tiết của một bộ từ hệ thống và bộ từ có ít nhất 2 chủ đề. |
| **Post-Condition(s)** | Thứ tự hiển thị của các chủ đề trong bộ từ hệ thống được cập nhật liên tiếp theo vị trí mới và hành động sắp xếp được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại mục “Danh sách Chủ đề” trên trang chi tiết bộ từ hệ thống, tác nhân nhấn nút “Sắp xếp thứ tự”.<br>2. Hệ thống chuyển sang chế độ sắp xếp: hiển thị hai nút “Hủy bỏ” và “Lưu thứ tự”, đồng thời hiển thị nút “Di chuyển lên” và “Di chuyển xuống” tại từng dòng chủ đề trong bảng.<br>3. Tác nhân nhấn nút “Di chuyển lên” hoặc “Di chuyển xuống” tại các dòng chủ đề cần thay đổi vị trí; hệ thống hoán đổi vị trí hiển thị trực tiếp trên giao diện (có thể lặp lại nhiều lần).<br>4. Tác nhân nhấn nút “Lưu thứ tự”.<br>5. Hệ thống lưu lại số thứ tự mới liên tiếp (từ 1 trở đi) cho các chủ đề trong bộ từ và ghi nhận hành động sắp xếp vào nhật ký hoạt động quản trị.<br>6. Hệ thống thoát chế độ sắp xếp và hiển thị thông báo “Cập nhật thứ tự chủ đề thành công”. |
| **Alternative Flow** | **A. Hủy thao tác sắp xếp thứ tự:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ”.<br>**A.2.** Hệ thống khôi phục lại thứ tự chủ đề ban đầu trước khi bật chế độ sắp xếp và thoát chế độ sắp xếp. *Use Case dừng lại.*<br>**B. Lưu khi thứ tự không thay đổi:**<br>**B.1.** Tại bước 4 của luồng chính, nếu thứ tự chủ đề hiện tại giống hệt thứ tự ban đầu, hệ thống thoát chế độ sắp xếp ngay mà không thực hiện lưu lại. *Use Case dừng lại.* |
| **Exception Flow** | **3a.** Tác nhân thao tác tại chủ đề đầu tiên (nút “Di chuyển lên”) hoặc chủ đề cuối cùng (nút “Di chuyển xuống”) => nút tương ứng bị vô hiệu hóa, không thể thực hiện thao tác. *Tiếp tục bước 3.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu thứ tự => hệ thống giữ nguyên chế độ sắp xếp và hiển thị thông báo lỗi “Không thể cập nhật thứ tự chủ đề. Vui lòng thử lại.” (hoặc thông báo lỗi cụ thể từ hệ thống). *Quay lại bước 3.* |
| **Business Rule(s)** | |
