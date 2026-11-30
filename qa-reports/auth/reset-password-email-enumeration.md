---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Chức năng Quên mật khẩu làm lộ thông tin email có tồn tại trong hệ thống"
labels: bug
assignees: ""
---

## Mô tả

Tại màn hình Quên mật khẩu (`/reset-password`), khi người dùng nhập một địa chỉ email chưa từng đăng ký trong hệ thống và bấm `Send OTP`, hệ thống trả về mã lỗi `404` kèm thông báo `"Email does not exist."`. Điều này cho phép kẻ tấn công dò quét xem một địa chỉ email có tài khoản trên hệ thống Elingo hay không (Account Enumeration), không nhất quán với trang Đăng nhập (`/login`) vốn luôn trả về thông báo chung `"Email/Username or password is incorrect."`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Truy cập `http://localhost:5173/login` và bấm `Forgot password?` để sang `http://localhost:5173/reset-password`.
2. Nhập một email chưa tồn tại trong hệ thống, ví dụ `nonexistent+999@example.com`, vào ô `Registered email`.
3. Bấm nút `Send OTP`.

## Hành vi hiện tại (Current Behavior)

- Request `POST http://localhost:8080/api/v1/auth/password-reset/otp` trả về HTTP `404`.
- Giao diện hiển thị thông báo lỗi `"Email does not exist."`.

## Hành vi mong đợi (Expected Behavior)

- Hệ thống nên trả về thông báo chung (ví dụ `"If an account with that email exists, an OTP has been sent."`) và mã HTTP `200` (hoặc phản hồi đồng nhất), không tiết lộ email có tồn tại trong cơ sở dữ liệu hay không.

## Screenshot

![Lỗi lộ thông tin email không tồn tại tại trang Quên mật khẩu](screenshots/16-reset-password-email-not-found.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Ảnh hưởng đến bảo mật và quyền riêng tư thông tin tài khoản người dùng (Account Enumeration).

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/reset-password`
Endpoint: `POST http://localhost:8080/api/v1/auth/password-reset/otp` -> `404`
