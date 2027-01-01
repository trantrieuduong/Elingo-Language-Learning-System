# Màn hình Nhật ký hoạt động Quản trị (Admin Audit Logs)

- **URL:** `https://elingo.pro/admin/settings/audit-logs`
- **Ngày chụp:** `2026-12-20`
- **Kích thước viewport:** `1707 x 791`
- **Phạm vi đánh số:** Chỉ vùng nội dung chính (`main`: 1–9; không đánh số `sidebar` và `header`). Các thao tác lặp lại trên bảng được đánh số đại diện ở dòng đầu tiên.

## Ảnh giao diện đã đánh số

![Màn hình Nhật ký hoạt động Quản trị đã đánh số](./images/admin-audit-logs.png)

## Các loại đối tượng màn hình

| STT | Loại | Ý nghĩa |
| --- | --- | --- |
| 1 | `<button>` | Làm mới dữ liệu nhật ký hoạt động quản trị |
| 2 | `<select>` | Bộ lọc nhật ký theo loại hành động |
| 3 | `<select>` | Bộ lọc nhật ký theo loại đối tượng tác động |
| 4 | `<input>` | Ô lọc nhật ký theo mã quản trị viên (Admin ID) |
| 5 | `<input>` | Ô lọc nhật ký theo mã đối tượng tác động (Target ID) |
| 6 | `<input>` | Ô chọn ngày bắt đầu lọc theo thời gian thực hiện |
| 7 | `<input>` | Ô chọn ngày kết thúc lọc theo thời gian thực hiện |
| 8 | `<button>` | Đặt lại toàn bộ điều kiện lọc về mặc định |
| 9 | `<button>` | Xem chi tiết thông tin thao tác và dữ liệu thay đổi của bản ghi nhật ký |
