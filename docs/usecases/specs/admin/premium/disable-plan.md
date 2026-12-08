### Đặc tả chức năng vô hiệu hóa gói premium

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép tác nhân tạm ngưng mở bán một gói premium đang hoạt động trên hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên, đang ở trang “Quản lý Gói thuê bao Premium” và gói thuê bao được chọn đang ở trạng thái “Đang mở bán”. |
| **Post-Condition(s)** | Gói thuê bao chuyển sang trạng thái “Tạm ngưng” và ngừng hiển thị để mua mới (các giao dịch chờ thanh toán đã tạo trước đó vẫn không bị hủy); hành động tạm ngưng được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tác nhân nhấn nút “Tạm ngưng” tại gói thuê bao đang ở trạng thái “Đang mở bán”.<br>2. Hệ thống mở hộp thoại “Tạm ngưng gói thuê bao” hiển thị thông tin gói mục tiêu và lưu ý: “Tạm ngưng gói sẽ không hủy các giao dịch đang chờ thanh toán (PENDING) đã tạo trước đó, webhook ngân hàng vẫn có thể kích hoạt bình thường”.<br>3. Tác nhân nhấn nút “Xác nhận tạm ngưng”.<br>4. Hệ thống kiểm tra sự tồn tại và trạng thái hiện tại của gói thuê bao.<br>5. Hệ thống chuyển trạng thái gói thuê bao sang “Tạm ngưng” và ghi nhận nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại, cập nhật trạng thái gói trên bảng danh sách và hiển thị thông báo “Đã tạm ngưng gói thuê bao thành công”. |
| **Alternative Flow** | **A. Hủy thao tác tạm ngưng:**<br>**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy bỏ” hoặc nút đóng hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên trạng thái gói thuê bao. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Gói thuê bao đã ở trạng thái tạm ngưng trước đó => hệ thống hiển thị thông báo lỗi “Gói thuê bao này hiện đã ở trạng thái tạm ngưng” trong hộp thoại. *Use Case dừng lại.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi tạm ngưng gói => hệ thống hiển thị thông báo lỗi “Không thể thực hiện thao tác. Vui lòng thử lại.” trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | Không có. |
