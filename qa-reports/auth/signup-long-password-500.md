---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Đăng ký với mật khẩu quá dài (>100 ký tự) gây lỗi 500 Internal Server Error"
labels: bug
assignees: ""
---

## Mô tả

Khi người dùng đăng ký tài khoản tại `/signup` với mật khẩu dài hơn 100 ký tự (kiểm thử với 104 ký tự), frontend không có validation giới hạn độ dài tối đa nên vẫn cho phép gửi request lên server. Backend trả về lỗi `500 Internal Server Error` (`UNCATEGORIZED_EXCEPTION`) và giao diện chỉ hiển thị thông báo chung `"Unknown error. Please try again."`, không cho người dùng biết nguyên nhân do mật khẩu vượt quá độ dài cho phép.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trình duyệt và truy cập `http://localhost:5173/signup`.
2. Nhập đầy đủ `Full Name`, `Username`, `Email` hợp lệ (chưa tồn tại).
3. Nhập `Password` và `Confirm Password` cùng một chuỗi dài 104 ký tự đáp ứng đủ điều kiện ký tự (ví dụ bắt đầu bằng `Aa1!` và thêm 100 ký tự chữ thường).
4. Bấm nút `Create account`.

## Hành vi hiện tại (Current Behavior)

- Frontend không chặn mật khẩu quá dài ở bước validation client-side.
- Hệ thống gửi `POST http://localhost:8080/api/v1/auth/signup` và nhận mã lỗi HTTP `500 Internal Server Error` với payload `{"code":"UNCATEGORIZED_EXCEPTION","message":"Uncategorized exception"}`.
- Giao diện hiển thị thông báo lỗi chung `"Unknown error. Please try again."`.

## Hành vi mong đợi (Expected Behavior)

- Frontend nên kiểm tra và chặn mật khẩu vượt quá độ dài tối đa cho phép (ví dụ 64 hoặc 72/100 ký tự tùy quy định hệ thống) với thông báo lỗi rõ ràng ngay tại ô nhập mật khẩu.
- Backend cũng cần validate độ dài tối đa và trả về mã `400 Bad Request` kèm thông báo cụ thể thay vì để xảy ra `500 Internal Server Error`.

## Screenshot

Không có file ảnh lưu trực tiếp trong `screenshots/` do trình duyệt lưu tạm ngoài phạm vi thư mục làm việc; lỗi đã được tái hiện 2 lần liên tiếp tại `/signup` với thông báo `"Unknown error. Please try again."` và HTTP `500`.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Ảnh hưởng đến người dùng sử dụng trình quản lý mật khẩu tạo mật khẩu dài hoặc nhập mật khẩu vượt ngưỡng, gây lỗi server 500 và trải nghiệm khó hiểu.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/signup`
Endpoint: `POST http://localhost:8080/api/v1/auth/signup` -> `500`
