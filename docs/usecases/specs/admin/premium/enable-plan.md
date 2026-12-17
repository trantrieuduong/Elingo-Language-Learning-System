### Đặc tả chức năng kích hoạt gói premium

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên kích hoạt lại một gói thuê bao đang tạm ngưng để mở bán cho người dùng. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang “Quản lý Gói thuê bao Premium” và gói thuê bao được chọn đang ở trạng thái “Tạm ngưng”. |
| **Post-Condition(s)** | Gói thuê bao chuyển sang trạng thái “Đang mở bán” và hiển thị trên trang nâng cấp gói của học viên; hành động kích hoạt được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân nhấn nút “Kích hoạt” tại gói thuê bao đang ở trạng thái “Tạm ngưng”.<br>2. Hệ thống mở hộp thoại “Kích hoạt gói thuê bao” hiển thị thông tin gói mục tiêu và thông báo xác nhận mở bán lại.<br>3. Tác nhân nhấn nút “Xác nhận kích hoạt”.<br>4. Hệ thống kiểm tra sự tồn tại và trạng thái hiện tại của gói thuê bao.<br>5. Hệ thống chuyển trạng thái gói thuê bao sang “Đang mở bán” và ghi nhận nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại, cập nhật trạng thái gói trên bảng danh sách và hiển thị thông báo “Đã kích hoạt gói thuê bao thành công”. |
| **Alternative Flow** | **A. Hủy thao tác kích hoạt:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên trạng thái gói thuê bao. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Gói thuê bao đã được kích hoạt trước đó => hệ thống hiển thị thông báo lỗi “Gói thuê bao Premium hiện đã được kích hoạt.” trong hộp thoại. *Use Case dừng lại.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi kích hoạt gói => hệ thống hiển thị thông báo lỗi tương ứng từ hệ thống (như “Mất kết nối mạng hoặc không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối internet.”, “Yêu cầu quá thời gian chờ. Vui lòng thử lại sau.”, “Đã xảy ra lỗi. Vui lòng thử lại sau.” hoặc thông báo mặc định “Không thể thực hiện thao tác. Vui lòng thử lại.”) trong hộp thoại. *Quay lại bước 3.* |
