### Đặc tả chức năng xóa nhóm học tập

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép quản trị viên xóa vĩnh viễn một nhóm học tập chưa có bài viết nào khỏi hệ thống. |
| **Actor(s)** | Quản trị viên |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống với vai trò Quản trị viên và đang ở trang “Quản lý Nhóm học tập”. |
| **Post-Condition(s)** | Nhóm học tập bị xóa vĩnh viễn khỏi hệ thống và hành động xóa được ghi nhận vào nhật ký hoạt động quản trị. |
| **Main Flow** | 1. Tại dòng nhóm học tập cần xóa trong bảng danh sách, tác nhân nhấn nút “Xóa”.<br>2. Hệ thống mở hộp thoại “Xóa nhóm học tập” với nội dung xác nhận: “Bạn có chắc chắn muốn xóa nhóm "[Tên nhóm]"? Hành động này không thể hoàn tác.”.<br>3. Tác nhân nhấn nút “Xác nhận xóa”.<br>4. Hệ thống kiểm tra sự tồn tại của nhóm học tập và xác nhận nhóm chưa có bài viết nào thuộc nhóm này.<br>5. Hệ thống xóa vĩnh viễn nhóm học tập và ghi nhận hành động xóa vào nhật ký hoạt động quản trị.<br>6. Hệ thống đóng hộp thoại, tải lại danh sách nhóm học tập trên trang và hiển thị thông báo “Đã xóa nhóm học tập thành công”. |
| **Alternative Flow** | **A. Cảnh báo nhóm đang có bài viết:**<br>**A.1.** Tại bước 2 của luồng chính, nếu nhóm học tập đang có ít nhất 1 bài viết, hệ thống hiển thị thêm cảnh báo “Nhóm này hiện có [Số bài viết] bài viết. Hệ thống chỉ cho phép xóa nhóm chưa có bài viết nào.” trong hộp thoại xác nhận. *Tiếp tục bước 3.*<br>**B. Hủy thao tác xóa:**<br>**B.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Hủy” hoặc nút đóng hộp thoại.<br>**B.2.** Hệ thống đóng hộp thoại và giữ nguyên nhóm học tập. *Use Case dừng lại.* |
| **Exception Flow** | **4a.** Nhóm học tập không còn tồn tại trên hệ thống => hệ thống từ chối xóa và hiển thị thông báo lỗi tương ứng trong hộp thoại. *Quay lại bước 3.*<br>**4b.** Nhóm học tập vẫn còn bài viết thuộc nhóm này => hệ thống từ chối xóa và hiển thị thông báo lỗi “Không thể xóa vì nhóm vẫn còn bài viết thuộc nhóm này” trong hộp thoại. *Quay lại bước 3.*<br>**5a.** Hệ thống gặp lỗi kết nối hoặc lỗi xử lý khi xóa nhóm học tập => hệ thống hiển thị thông báo lỗi “Không thể xóa nhóm học tập. Vui lòng thử lại.” (hoặc thông báo lỗi cụ thể từ hệ thống) trong hộp thoại. *Quay lại bước 3.* |
| **Business Rule(s)** | BR-14 |
