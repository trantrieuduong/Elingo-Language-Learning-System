---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Gia hạn cộng dồn bằng gói 1 năm khi đang có gói 1 tháng nhưng trang Gói của tôi vẫn hiển thị tên gói cũ"
labels: bug
assignees: ""
---

## Mô tả

Khi tài khoản đang có gói `Premium 1 month` hoạt động và mua cộng dồn thêm gói `Premium 1 year` (`790.000 VND`), thời hạn sử dụng được cộng dồn đúng `+365 ngày`, nhưng card thông tin gói hiện tại trên trang `/premium/my-subscription` vẫn hiển thị tiêu đề là `Premium 1 month`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Tài khoản `qapayment` mua và thanh toán thành công gói `Premium 1 month` (`#38`, `ELGO80EF130BF4`).
2. Tiếp tục mua và thanh toán thành công gói `Premium 1 year` (`#39`, `ELGO1D502AB338`, `790.000 VND`).
3. Truy cập trang `http://localhost:5173/premium/my-subscription`.

## Hành vi hiện tại (Current Behavior)

- UI: Ngày hết hạn cộng dồn đúng đến `29/01/2028` (`424 ngày`), nhưng tiêu đề gói hiện tại vẫn hiển thị `Premium 1 month`.
- API: `GET /api/v1/premium/subscriptions` trả về tên gói của lần kích hoạt đầu tiên.
- DB: `user_subscriptions` (`id=6`, `user_id=94`) cập nhật `end_at`, nhưng giữ nguyên `plan_id = 1` (`Premium 1 month`) thay vì cập nhật theo gói mới (`plan_id = 2`).

## Hành vi mong đợi (Expected Behavior)

Khi gia hạn/nâng cấp cộng dồn bằng gói mới (đặc biệt là gói dài hạn hơn như `Premium 1 year`), thông tin gói hiện tại nên cập nhật theo gói mới nhất hoặc thể hiện rõ gói đang áp dụng.

## Screenshot

Không chụp riêng; đã đối chiếu trực tiếp trên `/premium/my-subscription` và DB `user_subscriptions.id = 6`.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**.
- Gây hiểu nhầm cho người dùng vừa bỏ 790.000 VND nâng cấp lên gói 1 năm nhưng trang quản lý vẫn ghi gói hiện tại là `Premium 1 month`.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Light
- Tài khoản QA: `qapayment` (`id=94`)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/premium/my-subscription
