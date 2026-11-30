---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Đặt lại mật khẩu với mật khẩu >100 ký tự gây lỗi 500 và vô hiệu hóa luôn mã OTP"
labels: bug
assignees: ""
---

## Mô tả

Tại trang Quên mật khẩu (`/reset-password`), khi người dùng nhập mã OTP hợp lệ cùng mật khẩu mới dài hơn 100 ký tự (104 ký tự), frontend không chặn độ dài tối đa nên gửi request lên server. Backend trả về `500 Internal Server Error` (`Unknown error. Please try again.`), đồng thời tiêu thụ/vô hiệu hóa luôn mã OTP hợp lệ đó khiến người dùng không thể dùng lại mã OTP vừa nhận để đặt mật khẩu hợp lệ ngay sau đó.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Truy cập `http://localhost:5173/reset-password`, nhập email đã đăng ký (ví dụ `qa+1764251960@example.com`) và bấm `Send OTP`.
2. Nhập mã OTP hợp lệ vừa nhận (ví dụ `642030`).
3. Nhập `New password` và `Confirm new password` dài 104 ký tự (ví dụ `Aa1!` + 100 ký tự thường).
4. Bấm `Confirm reset password`.
5. Giữ nguyên OTP `642030`, sửa mật khẩu mới thành mật khẩu hợp lệ (`Jfabfad@^j1214`) và bấm `Confirm reset password` lần nữa.

## Hành vi hiện tại (Current Behavior)

- Ở bước 4: `POST http://localhost:8080/api/v1/auth/password-reset` trả về `500 Internal Server Error`, UI hiển thị `"Unknown error. Please try again."`.
- Ở bước 5: Request trả về `400`, UI hiển thị `"OTP code is incorrect or has expired."` mặc dù lần trước đó bị lỗi server 500 và chưa đổi được mật khẩu.

## Hành vi mong đợi (Expected Behavior)

- Frontend và Backend phải validate độ dài tối đa của mật khẩu trước khi xử lý/tiêu thụ OTP.
- Nếu request thất bại do validation hoặc lỗi hệ thống `500`, mã OTP không được phép bị xóa/vô hiệu hóa.

## Screenshot

Lỗi đã được tái hiện trực tiếp tại `/reset-password` với OTP `642030` (lần 1 trả `500`, lần 2 ngay sau đó báo `400 - OTP code is incorrect or has expired.`).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Ảnh hưởng đến người dùng đặt lại mật khẩu: vừa gặp lỗi server 500 không rõ nguyên nhân, vừa mất luôn mã OTP hợp lệ phải chờ hết cooldown để gửi lại OTP mới.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/reset-password`
Endpoint: `POST http://localhost:8080/api/v1/auth/password-reset` -> `500`
