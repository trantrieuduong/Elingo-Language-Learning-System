| Mã | Hành động | Giới hạn theo | Ngưỡng tối đa |
| :--- | :--- | :--- | :--- |
| BR-01 | Đăng ký tài khoản | IP | 5 lần / 10 phút |
| BR-02a | Đăng nhập | IP | 10 lần / 10 phút |
| BR-02b | Đăng nhập | Email / Username | 5 lần / 10 phút |
| BR-03 | Gửi/Gửi lại mã OTP (đăng ký, đặt lại mật khẩu hoặc cập nhật email) | EMAIL / IP | 5 lần / 10 phút |
| BR-04 | Nhập mã OTP + đặt mật khẩu / email mới | EMAIL / IP | 5 lần / 10 phút |
| BR-05 | Nhập mã OTP xác thực tài khoản | EMAIL / IP | 5 lần / 10 phút |
| BR-06 | Comment bài viết / Trả lời Comment | UserId | 10 lần / 10 phút |
| BR-07 | Đăng bài viết | UserId | 5 lần / 1 giờ |
| BR-08 | Tạo giao dịch checkout gói Premium | UserId | 5 lần / 1 phút |
| BR-09a | Lọc thống kê Dashboard Admin theo chế độ ngày | Khoảng thời gian | 90 ngày |
| BR-09b | Lọc thống kê Dashboard Admin theo chế độ tuần | Khoảng thời gian | 180 ngày |
| BR-09c | Lọc thống kê Dashboard Admin theo chế độ tháng | Khoảng thời gian | 400 ngày |
| BR-10a | Tạo / cập nhật mốc cấp độ (Level) | Thứ tự XP yêu cầu | Lớn hơn cấp độ trước và nhỏ hơn cấp độ sau (> 0 XP) |
| BR-10b | Chỉnh sửa / xóa cấp độ mặc định (Cấp 1) | Quyền thao tác | Không thể chỉnh sửa hoặc xóa |
| BR-10c | Xóa mốc cấp độ (Level) | Điều kiện xóa | Chỉ xóa được cấp độ cao nhất và chưa có người dùng đạt tới |
| BR-11 | Xóa huy hiệu (Badge) | Trạng thái sử dụng | Không thể xóa khi đã có người dùng đạt được |
| BR-12 | Tạo / chỉnh sửa huy hiệu (Badge) | Tính duy nhất | Mã huy hiệu không được trùng lặp (chuẩn hóa chữ thường) |
| BR-13 | Trừ XP thủ công cho người dùng | Tổng XP hiện có | Không được làm tổng XP âm (< 0) |
| BR-14 | Xóa nhóm học tập | Trạng thái sử dụng | Không thể xóa khi vẫn còn bài viết thuộc nhóm |
| BR-15 | Xuất bản bộ từ hệ thống | Số lượng thẻ từ vựng | Phải có ít nhất 1 thẻ từ vựng mới được chuyển sang trạng thái Đã xuất bản |
| BR-16 | Xóa bộ từ phía quản trị | Loại sở hữu | Chỉ cho phép xóa bộ từ do người dùng tạo nếu vi phạm, không thể xóa bộ từ hệ thống |
| BR-17 | Tạo / chỉnh sửa thẻ chủ đề (Tag) | Tính duy nhất | Tên thẻ chủ đề không được trùng lặp (không phân biệt chữ hoa, chữ thường) |
| BR-18 | Xóa thẻ chủ đề (Tag) | Trạng thái sử dụng | Không thể xóa khi thẻ đang được gán cho bộ từ hoặc bài học |
| BR-19 | Xuất bản bài học | Số lượng đoạn phụ đề | Phải có ít nhất 1 đoạn phụ đề mới được chuyển sang trạng thái Đã xuất bản |
| BR-20 | Xóa phân đoạn của bài học đã xuất bản | Số lượng đoạn còn lại | Bài học đang ở trạng thái Đã xuất bản phải giữ lại ít nhất 1 đoạn phụ đề (phải chuyển về Bản nháp trước khi xóa hết) |
| BR-21 | Tạo thẻ từ vựng trong chủ đề cá nhân | Chủ đề | Tối đa 50 thẻ |
| BR-22 | Đổi username | UserId | 1 lần / 30 ngày |
| BR-23 | Tạo mật khẩu lần đầu | Trạng thái mật khẩu của tài khoản | Chỉ áp dụng khi tài khoản chưa được thiết lập mật khẩu trước đó |
| BR-24 | Tạo bộ từ vựng cá nhân | UserId | Tối đa 5 bộ từ |
| BR-25 | Công khai bộ từ vựng cá nhân | Số lượng thẻ từ vựng | Phải có ít nhất 1 thẻ từ vựng mới được chuyển sang trạng thái Đã công khai |
| BR-26 | Đính kèm tệp vào bài viết | Bài viết | Tối đa 5 tệp ảnh/video (ảnh tối đa 5 MB, video tối đa 100 MB) |
| BR-27 | Tạo / chỉnh sửa bài viết | Trạng thái bài viết | Bài viết sau khi tạo hoặc chỉnh sửa được đặt về trạng thái Chờ duyệt trước khi công khai |
| BR-28 | Tạo chủ đề trong bộ từ vựng cá nhân | Bộ từ vựng cá nhân | Tối đa 15 chủ đề |