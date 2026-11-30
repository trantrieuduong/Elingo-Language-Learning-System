---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Trường Confirm Password không báo lỗi bắt buộc khi để trống form Đăng ký"
labels: bug
assignees: ""
---

## Mô tả

Tại màn hình Đăng ký (`/signup`), khi người dùng để trống tất cả các trường và bấm nút `Create account`, hệ thống hiển thị thông báo lỗi bắt buộc nhập cho 4 trường đầu (`Full Name`, `Username`, `Email`, `Password`), nhưng trường `Confirm Password` không hiển thị thông báo lỗi bắt buộc nào.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Truy cập `http://localhost:5173/signup`.
2. Để trống tất cả các ô nhập liệu (`Full Name`, `Username`, `Email`, `Password`, `Confirm Password`).
3. Bấm nút `Create account` (hoặc nhấn Enter).

## Hành vi hiện tại (Current Behavior)

- Các trường `Full Name`, `Username`, `Email`, `Password` lần lượt hiển thị:
  - `Full name is required.`
  - `Username is required.`
  - `Email is required.`
  - `Password is required.`
- Trường `Confirm Password` không có thông báo lỗi nào hiển thị bên dưới.

## Hành vi mong đợi (Expected Behavior)

- Trường `Confirm Password` cần hiển thị thông báo lỗi đồng bộ với các trường bắt buộc khác (ví dụ: `"Confirm password is required."`) khi người dùng bỏ trống và bấm submit.

## Screenshot

Đã xác nhận trực tiếp trên giao diện `/signup` tại `1440x900` khi submit form trống.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Gây thiếu nhất quán về validation UI giữa các trường bắt buộc trong cùng một biểu mẫu.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/signup`
