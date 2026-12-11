### Đặc tả chức năng cập nhật trạng thái bài học

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên thay đổi trạng thái phát hành của bài học giữa “Bản nháp”, “Đã xuất bản” và “Đã lưu trữ”. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên.<br>• Bài học cần cập nhật đã tồn tại trong hệ thống. |
| **Post-Condition(s)** | Trạng thái bài học được cập nhật, nhật ký hoạt động quản trị được ghi nhận và dữ liệu bài học được làm mới. |
| **Main Flow** | 1. Tác nhân truy cập trang “Quản lý bài học” (hoặc trang chi tiết bài học) và nhấn nút “Đổi trạng thái”.<br>2. Hệ thống mở hộp thoại “Đổi trạng thái”, hiển thị tên bài học và danh sách chọn trạng thái (“Bản nháp”, “Đã xuất bản”, “Đã lưu trữ”) với trạng thái hiện tại đang được chọn.<br>3. Tác nhân chọn trạng thái mới mong muốn (hệ thống hiển thị ghi chú tương ứng: “Bài học phải có ít nhất 1 đoạn phụ đề mới có thể xuất bản.” khi chọn “Đã xuất bản”, hoặc “Bài học đã lưu trữ sẽ không còn hiển thị với người học. Bạn có thể khôi phục bất cứ lúc nào.” khi chọn “Đã lưu trữ”).<br>4. Tác nhân nhấn nút “Lưu”.<br>5. Hệ thống kiểm tra điều kiện chuyển trạng thái, cập nhật trạng thái bài học, ghi nhận nhật ký hoạt động quản trị, đóng hộp thoại, hiển thị thông báo “Đã cập nhật trạng thái bài học” và tải lại dữ liệu. |
| **Alternative Flow** | **A. Hủy đổi trạng thái:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút “Hủy”, nút đóng hoặc nhấn ra ngoài hộp thoại.<br>**A.2.** Hệ thống đóng hộp thoại và giữ nguyên trạng thái hiện tại của bài học. *Use Case dừng lại.* |
| **Exception Flow** | **1a.** Tác nhân chưa đăng nhập hoặc không có quyền Quản trị viên => hệ thống chuyển hướng tác nhân về trang đăng nhập hoặc trang chủ. *Use Case dừng lại.*<br>**5a.** Xuất bản bài học khi bài học chưa có đoạn phụ đề nào => hệ thống từ chối xuất bản và hiển thị thông báo lỗi “Không thể xuất bản bài học khi chưa có đoạn phân đoạn nào.” ngay trong hộp thoại. *Quay lại bước 3.*<br>**5b.** Bài học không còn tồn tại hoặc hệ thống gặp sự cố khi cập nhật trạng thái => hệ thống giữ nguyên hộp thoại và hiển thị thông báo lỗi tương ứng (hoặc thông báo mặc định “Đã xảy ra lỗi trong quá trình kết nối đến máy chủ. Vui lòng thử lại.”). *Quay lại bước 3.* |
| **Business Rule(s)** | BR-19 |
