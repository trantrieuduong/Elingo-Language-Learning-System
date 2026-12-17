### Đặc tả chức năng chỉnh sửa mốc XP của cấp độ

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên chỉnh sửa mốc XP yêu cầu và danh hiệu của một cấp độ hiện có trên hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang “Quản lý Cấp độ (Level)” và cấp độ cần chỉnh sửa không phải là cấp độ mặc định (Cấp 1). |
| **Post-Condition(s)** | Thông tin mốc XP yêu cầu và danh hiệu của cấp độ được cập nhật và hành động cập nhật được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại dòng cấp độ cần chỉnh sửa trong bảng danh sách, tác nhân nhấn nút “Chỉnh sửa”.<br>2. Hệ thống mở hộp thoại “Cập nhật cấp độ [Số cấp độ]” hiển thị mốc XP yêu cầu hiện tại, gợi ý khoảng XP hợp lệ so với cấp độ liền kề và danh hiệu hiện tại.<br>3. Tác nhân điều chỉnh giá trị “XP yêu cầu” và/hoặc “Danh hiệu (tùy chọn)”.<br>4. Tác nhân nhấn nút “Lưu thay đổi”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào và thứ tự tăng dần giữa cấp độ trước và cấp độ sau.<br>6. Hệ thống lưu thông tin cập nhật, làm mới danh sách cấp độ toàn hệ thống và ghi nhận nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại, cập nhật lại dòng cấp độ trong bảng danh sách và hiển thị thông báo “Đã cập nhật cấp độ [Số cấp độ] thành công”. |
| **Alternative Flow** | **A. Hủy thao tác chỉnh sửa:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy” hoặc nút “Đóng hộp thoại”.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên dữ liệu cũ. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “XP yêu cầu” để trống => hệ thống hiển thị thông báo lỗi “Vui lòng nhập số XP yêu cầu hợp lệ (>= 0)” trong hộp thoại. *Quay lại bước 3.*<br>**5b.** Cấp độ cần sửa không tồn tại trên hệ thống => hệ thống từ chối cập nhật và hiển thị thông báo lỗi tương ứng trong hộp thoại. *Use Case dừng lại.*<br>**5c.** Giá trị “XP yêu cầu” nhỏ hơn hay bằng 0, không lớn hơn cấp độ liền trước hoặc không nhỏ hơn cấp độ liền sau => hệ thống từ chối cập nhật và hiển thị thông báo lỗi tương ứng trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu thay đổi => hệ thống hiển thị thông báo lỗi trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-10a, BR-10b |
