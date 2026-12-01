---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Trang Các gói Premium dùng Grid 3 cột làm 2 thẻ gói bị lệch trái và trống cột phải trên desktop"
labels: bug
assignees: ""
---

## Mô tả

Trên màn hình desktop (`1440x900` và `1024x768`), danh sách gói Premium sử dụng CSS Grid 3 cột cố định trong khi chỉ có 2 gói (`Premium 1 month` và `Premium 1 year`), khiến 2 thẻ gói dồn sang trái và để trống 1/3 không gian bên phải.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/premium` với kích thước viewport `1440x900` hoặc `1024x768`.
2. Quan sát bố cục của 2 thẻ gói Premium.

## Hành vi hiện tại (Current Behavior)

- Ở `1440x900`: Grid chia 3 cột (`432px` x 3), chỉ có 2 thẻ nên cột bên phải trống hoàn toàn.
- Ở `1024x768`: Grid chia 3 cột (`288px` x 3), cột bên phải trống.
- Ở `768x1024`: Grid chuyển sang 2 cột (`349px` x 2), cân đối.

## Hành vi mong đợi (Expected Behavior)

Khi chỉ có 2 gói, bố cục trên desktop nên chia 2 cột hoặc căn giữa hợp lý để không bị lệch trái và dư khoảng trắng bên phải.

## Screenshot

Đã ghi nhận trong phiên kiểm thử Responsive (`1440x900` và `1024x768`).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Cosmetic**.
- Ảnh hưởng thẩm mỹ giao diện trên màn hình desktop và laptop phổ thông.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP)
- Viewport: 1440x900, 1024x768
- Ngôn ngữ: vi
- Theme: Light / Dark
- Tài khoản QA: `qapayment` (`id=94`)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/premium
