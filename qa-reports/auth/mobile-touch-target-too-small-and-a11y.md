---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Vùng chạm nút Send OTP và nút ẩn/hiện mật khẩu quá nhỏ trên mobile và thiếu aria-label"
labels: bug
assignees: ""
---

## Mô tả

Khi kiểm thử giao diện trên kích thước mobile (`375x812`), một số nút tương tác bên trong ô input có kích thước vùng chạm nhỏ hơn chuẩn khuyến nghị `44x44px` (nút `Send OTP` tại `/reset-password` chỉ cao `20px`, nút toggle hiện/ẩn mật khẩu ở `/login`, `/signup`, `/reset-password` chỉ `28x28px`). Ngoài ra, các nút toggle mật khẩu chưa có thuộc tính `aria-label` và các ô mật khẩu thiếu thuộc tính `autocomplete`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trình duyệt và chuyển viewport sang kích thước mobile `375x812`.
2. Truy cập `http://localhost:5173/reset-password` và `http://localhost:5173/login` (hoặc `/signup`).
3. Kiểm tra kích thước bounding box của nút `Send OTP` và nút biểu tượng con mắt (`visibility`) bên trong ô mật khẩu.

## Hành vi hiện tại (Current Behavior)

- Nút `Send OTP` tại `/reset-password` có chiều cao `20px`.
- Nút toggle hiện/ẩn mật khẩu tại `/login`, `/signup`, `/reset-password` có kích thước `28x28px` và thiếu `aria-label`.
- Ô input mật khẩu thiếu thuộc tính `autocomplete` (`current-password` / `new-password`).

## Hành vi mong đợi (Expected Behavior)

- Các nút tương tác trên mobile nên có vùng chạm tối thiểu `44x44px` (hoặc padding mở rộng vùng click).
- Các nút icon nên có `aria-label` rõ ràng (ví dụ `"Show password"` / `"Hide password"`) và ô mật khẩu nên có thuộc tính `autocomplete` phù hợp.

## Screenshot

![Màn hình Quên mật khẩu desktop minh họa nút Send OTP nằm gọn trong ô input](screenshots/15-reset-password-desktop.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Cosmetic**
- Làm giảm khả năng thao tác chính xác trên màn hình cảm ứng di động và khả năng tiếp cận (Accessibility) cho trình đọc màn hình.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `375x812` (mobile emulation) và `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/reset-password`, `http://localhost:5173/login`, `http://localhost:5173/signup`
