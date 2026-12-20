### Đặc tả chức năng tạo cấp độ mới

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên tạo một mốc cấp độ mới với số thứ tự tự động tăng tiếp theo cấp độ cao nhất hiện tại. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Cấp độ (Level)”. |
| **Post-Condition(s)** | Mốc cấp độ mới được lưu vào hệ thống với số thứ tự kế tiếp và hành động tạo cấp độ được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân nhấn nút “Thêm cấp độ”.<br>2. Hệ thống mở hộp thoại “Thêm cấp độ mới” với giá trị gợi ý cho trường “XP yêu cầu” cao hơn cấp độ cao nhất hiện tại 100 XP.<br>3. Tác nhân nhập thông tin bắt buộc “XP yêu cầu” và có thể nhập thêm “Danh hiệu (tùy chọn)”.<br>4. Tác nhân nhấn nút “Tạo cấp độ”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào và thứ tự tăng dần của mốc XP.<br>6. Hệ thống tự động cấp số thứ tự cấp độ kế tiếp, lưu mốc cấp độ mới, làm mới danh sách cấp độ toàn hệ thống và ghi nhận nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại, thêm cấp độ mới vào bảng danh sách theo thứ tự tăng dần và hiển thị thông báo “Đã tạo cấp độ [Số cấp độ] thành công”. |
| **Alternative Flow** | **A. Hủy thao tác tạo cấp độ:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy” hoặc nút “Đóng hộp thoại”.<br>**A.2.** Hệ thống đóng hộp thoại và không tạo cấp độ mới. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “XP yêu cầu” để trống => hệ thống hiển thị thông báo lỗi “Vui lòng nhập số XP yêu cầu hợp lệ (>= 0)” trong hộp thoại. *Quay lại bước 3.*<br>**5b.** Giá trị “XP yêu cầu” nhỏ hơn hoặc bằng 0, hoặc nhỏ hơn hay bằng mốc XP của cấp độ cao nhất hiện tại => hệ thống hiển thị thông báo lỗi từ máy chủ (hoặc “Không thể lưu cấp độ. Vui lòng kiểm tra lại thứ tự XP tăng dần.”) trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu cấp độ mới => hệ thống hiển thị thông báo lỗi trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-10a |
