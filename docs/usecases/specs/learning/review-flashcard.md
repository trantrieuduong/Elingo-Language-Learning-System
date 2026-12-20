### Đặc tả chức năng ôn tập flashcard đến hạn

| Thành phần | Nội dung |
| :--- | :--- |
| **Description** | Cho phép người dùng ôn tập các thẻ flashcard đã đến hạn ôn lại theo thuật toán lặp lại ngắt quãng, lật thẻ xem nghĩa, nghe phát âm và đánh giá mức độ ghi nhớ. |
| **Actor(s)** | Người dùng |
| **Pre-Condition(s)** | Tác nhân đã đăng nhập vào hệ thống. |
| **Post-Condition(s)** | Kết quả đánh giá và thời gian ôn tập tiếp theo của các thẻ đã ôn được lưu lại. |
| **Main Flow** | 1. Tác nhân truy cập trang ôn tập flashcard đến hạn.<br>2. Hệ thống tải danh sách các thẻ flashcard đến hạn ôn tập (tối đa 100 thẻ), hiển thị thanh tiến độ phiên ôn tập và danh sách thẻ còn lại ở thanh bên.<br>3. Tác nhân xem mặt trước của thẻ hiện tại và chạm vào thẻ để lật sang mặt sau xem nghĩa và ví dụ.<br>4. Tác nhân chọn một trong 4 mức đánh giá ghi nhớ (“Học lại”, “Khó”, “Dễ”, “Quá dễ”).<br>5. Hệ thống ghi nhận kết quả đánh giá, tính thời gian ôn tập tiếp theo cho thẻ, cập nhật thanh tiến độ và chuyển sang thẻ tiếp theo (hoặc hiển thị thông báo “Bạn đã hoàn thành toàn bộ thẻ flashcard đến hạn ôn tập hôm nay.” khi hết thẻ). |
| **Alternative Flow** | **A. Nghe phát âm từ vựng:**<br>**A.1.** Tại bước 3, tác nhân nhấn nút nghe phát âm trên thẻ.<br>**A.2.** Hệ thống phát âm thanh tương ứng (hoặc dừng phát nếu đang phát). *Tiếp tục bước 3.*<br>**B. Không có thẻ đến hạn:**<br>**B.1.** Tại bước 2, nếu không có thẻ nào đến hạn ôn tập, hệ thống hiển thị thông báo “Bạn đã hoàn thành toàn bộ thẻ flashcard đến hạn ôn tập hôm nay.”. *Use Case dừng lại.*|
| **Exception Flow** | **2a.** Hệ thống không thể tải danh sách thẻ đến hạn => hệ thống hiển thị thông báo lỗi “Không thể tải dữ liệu. Vui lòng thử lại.” kèm nút “Quay lại danh sách bộ từ”. *Use Case dừng lại.*<br>**5a.** Bộ từ không được công khai => hệ thống hiển thị thông báo lỗi “Bộ từ vựng không tồn tại hoặc chưa được công khai.” kèm nút “Quay lại danh sách bộ từ”. *Use Case dừng lại.*<br>**5b.** Hệ thống gặp sự cố khi lưu đánh giá => hệ thống hiển thị thông báo lỗi “Đã xảy ra lỗi. Vui lòng thử lại sau.”, thẻ hiện tại vẫn giữ nguyên cho phép thử lại. *Quay lại bước 4.* |
