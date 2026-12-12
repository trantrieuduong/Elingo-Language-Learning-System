### Đặc tả chức năng tham gia phòng thi đấu riêng

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng nhập mã phòng thi đấu riêng từ bạn bè để tham gia và bắt đầu trận đấu đối kháng. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | • Tác nhân đã đăng nhập vào hệ thống.<br>• Tác nhân đang không tham gia một trận đấu khác, đang không ở trong hàng đợi tìm trận và đang không làm chủ một phòng chờ khác. |
| **Post-Condition(s)** | Phòng chờ được đóng, trận đấu mới gồm 10 vòng câu hỏi được khởi tạo cho cả hai người chơi và tác nhân được chuyển hướng vào màn hình thi đấu. |
| **Main Flow** | 1. Tác nhân truy cập trang “Đấu trường từ vựng”.<br>2. Hệ thống kết nối tới máy chủ thi đấu, kiểm tra trạng thái trận đấu hiện có và hiển thị mục “Vào phòng bằng mã”.<br>3. Tác nhân nhập mã phòng gồm 6 ký tự vào trường “Mã phòng”.<br>4. Tác nhân nhấn nút “Vào phòng” (hoặc nhấn phím Enter).<br>5. Hệ thống kiểm tra tính hợp lệ của mã phòng và trạng thái phòng chờ.<br>6. Hệ thống ghép tác nhân vào phòng, khởi tạo trận đấu gồm 10 vòng câu hỏi theo chế độ của phòng và chuyển hướng cả hai người chơi sang màn hình thi đấu. |
| **Alternative Flow** | Không có. |
| **Exception Flow** | **2a.** Chưa kết nối được tới máy chủ thi đấu (hoặc đang mất kết nối) => hệ thống hiển thị thông báo “Mất kết nối máy chủ, đang thử lại...” và vô hiệu hóa nút “Vào phòng” cho đến khi kết nối lại thành công. *Use Case dừng lại.*<br>**2b.** Tác nhân đang có một trận đấu chưa kết thúc => hệ thống hiển thị thông báo “Bạn đang có một trận dở” kèm nút “Tiếp tục” và thông báo “Hãy tiếp tục hoặc chờ trận dở kết thúc.”, đồng thời vô hiệu hóa ô nhập “Mã phòng” và nút “Vào phòng”. *Use Case dừng lại.*<br>**5a.** Mã phòng để trống hoặc không đủ 6 ký tự => hệ thống hiển thị thông báo lỗi “Mã phòng phải gồm đúng 6 ký tự.”. *Quay lại bước 3.*<br>**5b.** Mã phòng không tồn tại, phòng đã bị hủy hoặc tác nhân nhập mã phòng do chính mình tạo => hệ thống hiển thị thông báo lỗi “Phòng thi đấu không tồn tại hoặc đã bị hủy.”. *Quay lại bước 3.*<br>**6a.** Xảy ra sự cố khi khởi tạo trận đấu => hệ thống hiển thị thông báo lỗi “Lỗi hệ thống. Vui lòng thử lại sau.”. *Quay lại bước 3.* |
