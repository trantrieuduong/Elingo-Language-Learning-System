---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Tải lại trang (F5) tại màn hình Quên mật khẩu làm mất toàn bộ dữ liệu và bộ đếm ngược OTP"
labels: bug
assignees: ""
---

## Mô tả

Tại màn hình Quên mật khẩu (`/reset-password`), sau khi người dùng nhập `Registered email` và gửi OTP thành công (hệ thống đang hiển thị bộ đếm ngược cooldown `Resend (0:54)`), nếu người dùng bấm F5 để tải lại trang thì toàn bộ dữ liệu đã nhập và trạng thái đếm ngược đều bị mất sạch. Điều này không nhất quán với màn hình Verify tài khoản (`/account-verification`) vốn giữ được trạng thái khi F5.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Truy cập `http://localhost:5173/reset-password`.
2. Nhập email đã đăng ký (`qa+1764251960@example.com`) và bấm `Send OTP`.
3. Xác nhận thông báo `"OTP sent successfully. Please check your email."` và bộ đếm ngược `Resend (...)` xuất hiện.
4. Bấm phím F5 (reload trang).

## Hành vi hiện tại (Current Behavior)

- Ô `Registered email` bị xóa trắng, trạng thái gửi OTP và bộ đếm ngược cooldown biến mất hoàn toàn, quay về trạng thái form ban đầu.

## Hành vi mong đợi (Expected Behavior)

- Nên lưu tạm email và thời điểm cooldown gửi lại OTP (ví dụ trong `sessionStorage`) để khi người dùng vô tình F5 giữa chừng không bị mất trạng thái đang thao tác.

## Screenshot

![Trạng thái màn hình Quên mật khẩu sau khi bấm F5](screenshots/19-reset-password-after-f5.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Gây bất tiện cho người dùng nếu vô tình tải lại trang trong lúc chuyển qua app email để lấy mã OTP.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/reset-password`
