### Đặc tả chức năng xem hồ sơ cá nhân và trang cá nhân người dùng

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng xem thông tin hồ sơ, thành tích học tập và danh sách bài viết của chính mình hoặc của một người dùng khác. |
| **Actor(s)** | Khách, Người dùng |
| **Pre-Condition(s)** | • Đối với trang hồ sơ cá nhân của chính mình: tác nhân đã đăng nhập vào hệ thống.<br>• Đối với trang cá nhân người dùng khác: tác nhân truy cập từ liên kết tác giả (bài viết, bình luận, bảng xếp hạng) hoặc nhập trực tiếp đường dẫn trang cá nhân của người dùng đó. |
| **Post-Condition(s)** | Thông tin hồ sơ, tổng quan thành tích học tập và danh sách bài viết của người dùng tương ứng được hiển thị trên giao diện. |
| **Main Flow** | 1. Tác nhân truy cập trang hồ sơ cá nhân (hoặc nhấn vào tên/ảnh đại diện của một người dùng khác).<br>2. Hệ thống tải thông tin hồ sơ người dùng, tổng quan thành tích học tập (cấp độ, điểm kinh nghiệm, chuỗi ngày học, huy hiệu) và danh sách bài viết thuộc trang cá nhân đó.<br>3. Hệ thống hiển thị đầy đủ thông tin hồ sơ, thành tích và bài viết; tác nhân có thể cuộn xuống để tải thêm bài viết hoặc mở tùy chọn tài khoản (nếu là hồ sơ của chính mình) / tùy chọn báo cáo người dùng (nếu là trang cá nhân của người dùng khác). |
| **Alternative Flow** | **A. Lọc bài viết theo trạng thái trên trang hồ sơ cá nhân:**<br>**A.1.** Tại bước 3 (trên trang hồ sơ của chính mình), tác nhân chọn lọc bài viết theo trạng thái “Tất cả trạng thái”, “Công khai”, “Chờ duyệt”, “Đang được xem xét” hoặc “Bị từ chối”.<br>**A.2.** Hệ thống tải lại danh sách bài viết của tác nhân theo trạng thái đã chọn. *Tiếp tục bước 3.* |
| **Exception Flow** | **2a.** Người dùng được truy cập không tồn tại hoặc đã bị xóa => hệ thống hiển thị thông báo “Không tìm thấy người dùng” kèm mô tả “Người dùng bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.” và nút “Về trang chủ”. *Use Case dừng lại.*<br>**2b.** Hệ thống gặp sự cố khi tải thông tin hồ sơ => hệ thống hiển thị thông báo lỗi “Không thể tải dữ liệu. Vui lòng thử lại.” kèm nút “Thử lại”; khi tác nhân nhấn “Thử lại”, hệ thống tải lại trang hồ sơ. *Tiếp tục bước 2.* |
