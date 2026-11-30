---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Double-click nút Đăng ký gói tạo giao dịch PENDING nhưng tự động đóng modal thanh toán"
labels: bug
assignees: ""
---

## Mô tả

Khi người dùng bấm đúp (double-click) rất nhanh vào nút `Đăng ký gói` trên trang `/premium`, hệ thống vẫn tạo một giao dịch `PENDING` mới nhưng modal thanh toán bị đóng ngay lập tức ở lần click thứ 2, khiến người dùng không thấy mã QR để chuyển khoản.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Truy cập `http://localhost:5173/premium` với tài khoản đã đăng nhập (`qapayment`).
2. Nhấn đúp chuột (2 lần liên tiếp rất nhanh) vào nút `Đăng ký gói` của gói `Premium 1 month`.

## Hành vi hiện tại (Current Behavior)

- UI: Modal thanh toán vừa mở ở click thứ nhất thì lập tức đóng lại ở click thứ hai. Trang `/premium` không có nút mở lại đơn đang chờ.
- API: `POST /api/v1/premium/checkout` vẫn được gọi và trả về `200` với đơn mới `#34` (`ELGOE907A6CE7F`).
- DB: Tạo bản ghi `payment_transactions.id=34` ở trạng thái `PENDING`.

## Hành vi mong đợi (Expected Behavior)

Cú click thứ hai phải bị chặn (disable nút hoặc debounce) khi modal đang mở, hoặc không được làm đóng modal thanh toán vừa tạo.

## Screenshot

Không có (hành vi xảy ra tức thời khi double-click, đã ghi nhận trong recording phiên test Phần A).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**.
- Người dùng bấm đúp theo thói quen sẽ bị mất modal QR và phải bấm lại (sinh thêm đơn `PENDING` rác trong lịch sử).

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Light
- Tài khoản QA: `qapayment` (`id=94`)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/premium
