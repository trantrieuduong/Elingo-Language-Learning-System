### Đặc tả chức năng tạo nhóm học tập mới

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân tạo một nhóm học tập mới để phân loại các bài viết thảo luận trong cộng đồng. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Nhóm học tập”. |
| **Post-Condition(s)** | Nhóm học tập mới được lưu vào hệ thống và hành động tạo nhóm được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân nhấn nút “Tạo nhóm mới”.<br>2. Hệ thống mở hộp thoại “Tạo nhóm học tập mới” với mô tả “Thêm nhóm mới để thành viên phân loại bài viết cộng đồng”.<br>3. Tác nhân nhập trường bắt buộc “Tên nhóm” (tối đa 255 ký tự) và có thể nhập thêm “Mô tả” (tối đa 500 ký tự).<br>4. Tác nhân nhấn nút “Tạo nhóm”.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu đầu vào và tính duy nhất của tên nhóm (không phân biệt chữ hoa, chữ thường).<br>6. Hệ thống lưu nhóm học tập mới và ghi nhận hành động tạo nhóm vào nhật ký hoạt động quản trị.<br>7. Hệ thống đóng hộp thoại, tải lại danh sách nhóm học tập trên trang và hiển thị thông báo “Đã tạo nhóm học tập mới thành công”. |
| **Alternative Flow** | **A. Hủy thao tác tạo nhóm:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và không tạo nhóm mới. *Use Case dừng lại.* |
| **Exception Flow** | **5a.** Trường “Tên nhóm” để trống hoặc chỉ chứa khoảng trắng => hệ thống hiển thị thông báo lỗi “Vui lòng nhập tên nhóm học tập” trong hộp thoại. *Quay lại bước 3.*<br>**5b.** Tên nhóm học tập đã tồn tại trong hệ thống => hệ thống từ chối tạo và hiển thị thông báo lỗi “Tên nhóm học tập đã tồn tại trong hệ thống” trong hộp thoại. *Quay lại bước 3.*<br>**6a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi lưu nhóm học tập => hệ thống hiển thị thông báo lỗi “Không thể lưu nhóm học tập. Vui lòng thử lại.” (hoặc thông báo lỗi cụ thể từ hệ thống) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | |
