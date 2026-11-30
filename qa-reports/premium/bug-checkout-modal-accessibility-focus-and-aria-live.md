---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Modal thanh toán thiếu focus trap (Tab thoát ra header) và thiếu aria-live cho thông báo trạng thái"
labels: bug
assignees: ""
---

## Mô tả

Khi modal thanh toán đang mở, người dùng thao tác bằng bàn phím (nhấn phím `Tab`) có thể di chuyển focus ra khỏi modal lên thanh điều hướng của trang nền. Ngoài ra, vùng hiển thị trạng thái chờ / thanh toán thành công không có thuộc tính `aria-live` để trình đọc màn hình tự động thông báo.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/premium`, bấm `Đăng ký gói` để mở modal thanh toán.
2. Nhấn phím `Tab` liên tục qua các nút trong modal.
3. Kiểm tra DOM của thông báo trạng thái thanh toán (`Đang chờ hệ thống xác nhận thanh toán...` / `Thanh toán thành công!`).

## Hành vi hiện tại (Current Behavior)

- Nhấn `Tab` qua phần tử cuối cùng trong modal làm focus thoát ra ngoài và nhảy vào logo `Elingo` trên header của trang nền.
- Không có phần tử nào trong modal sử dụng `aria-live="polite"` hoặc `aria-live="assertive"` (`ariaLiveEls: []`).

## Hành vi mong đợi (Expected Behavior)

- Modal thanh toán cần có focus trap để phím `Tab` chỉ luân chuyển bên trong modal cho đến khi đóng.
- Thông báo trạng thái chờ và trạng thái thanh toán thành công cần có `aria-live="polite"` (hoặc `role="status"`).

## Screenshot

Không có; đã xác minh qua kiểm thử bàn phím và truy vấn DOM `document.querySelectorAll('[aria-live]')`.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor** (Accessibility).
- Gây khó khăn cho người dùng điều hướng bằng bàn phím hoặc trình đọc màn hình.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Light
- Tài khoản QA: `qapayment` (`id=94`)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/premium
