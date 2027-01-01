# Màn hình Lịch sử Giao dịch thanh toán (Admin Transactions)

- **URL:** `https://elingo.pro/admin/transactions`
- **Ngày chụp:** `2026-12-20`
- **Kích thước viewport:** `1707 x 791`
- **Phạm vi đánh số:** Chỉ vùng nội dung chính (`main`: 1–10; không đánh số `sidebar` và `header`). Các thao tác lặp lại trên bảng được đánh số đại diện ở dòng đầu tiên (các giao dịch `Thành công` có thêm nút `Hoàn tiền` cạnh nút `Xem chi tiết`).

## Ảnh giao diện đã đánh số

![Màn hình Lịch sử Giao dịch thanh toán đã đánh số](./images/admin-transactions.png)

## Các loại đối tượng màn hình

| STT | Loại | Ý nghĩa |
| --- | --- | --- |
| 1 | `<button>` | Làm mới dữ liệu danh sách giao dịch thanh toán |
| 2 | `<input>` | Ô tìm kiếm theo mã tham chiếu, username, email hoặc họ tên |
| 3 | `<select>` | Bộ lọc giao dịch theo trạng thái (Chờ thanh toán, Thành công, Thất bại, Đã hoàn tiền) |
| 4 | `<select>` | Bộ lọc giao dịch theo gói thuê bao |
| 5 | `<input>` | Ô lọc giao dịch theo mã người dùng (User ID) |
| 6 | `<input>` | Ô chọn ngày bắt đầu lọc theo ngày tạo giao dịch |
| 7 | `<input>` | Ô chọn ngày kết thúc lọc theo ngày tạo giao dịch |
| 8 | `<select>` | Chọn thứ tự sắp xếp danh sách giao dịch |
| 9 | `<button>` | Đặt lại toàn bộ điều kiện lọc về mặc định |
| 10 | `<button>` | Xem chi tiết giao dịch thanh toán (dòng Thành công có thêm nút Hoàn tiền) |
