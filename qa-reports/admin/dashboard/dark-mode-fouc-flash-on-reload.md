---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Trang bị nháy nền trắng ngắn (FOUC) khi tải lại (F5) ở chế độ Dark mode"
labels: bug
assignees: ""
---

## Mô tả

Lựa chọn theme của Admin được lưu trong `localStorage` dưới key `admin_theme` (`"dark"` hoặc `"light"`) và giữ được sau khi tải lại trang (F5). Tuy nhiên, do theme tối chỉ được áp dụng lên class `.admin-scope` sau khi React mount, trong khoảnh khắc tải trang ban đầu (`DOMContentLoaded` trước khi `#root` render), thẻ `html` và `body` vẫn có nền mặc định trắng, gây hiện tượng nháy sáng ngắn (FOUC) khi F5 ở Dark mode.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin` (1440x900).
2. Bấm nút chuyển theme trên Header để chuyển sang chế độ Tối (Dark mode).
3. Nhấn F5 (tải lại trang) và quan sát màn hình trong khoảng 100–300ms đầu tiên.

## Hành vi hiện tại (Current Behavior)

- Giá trị `localStorage.admin_theme` vẫn là `"dark"` và trang hiển thị lại Dark mode sau khi React mount xong.
- Tuy nhiên, lúc mới bắt đầu tải trang khi `#root` chưa render, nền trang bị nháy trắng ngắn rồi mới chuyển sang nền tối `rgb(9, 13, 22)`.

## Hành vi mong đợi (Expected Behavior)

- Không bị nháy nền trắng khi F5 ở Dark mode (có thể đọc `localStorage.admin_theme` bằng một script nhỏ inline trong `index.html` hoặc đặt nền tối sớm trước khi React mount).

## Screenshot

![Giao diện Dark mode sau khi F5](screenshots/users-vi-dark-1440x900-f5.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Cosmetic**
- Gây khó chịu nhẹ cho mắt khi quản trị viên làm việc ban đêm và tải lại trang.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Tối (`dark`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
