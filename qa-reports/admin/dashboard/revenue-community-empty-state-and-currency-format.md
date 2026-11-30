---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Thiếu empty state ở các card phân bổ khi không có dữ liệu và thiếu đơn vị tiền tệ tại tab Doanh thu"
labels: bug
assignees: ""
---

## Mô tả

Tại tab **Doanh thu** và tab **Cộng đồng**, khi lọc vào khoảng thời gian không có dữ liệu (ví dụ `7 ngày qua` ở tab Doanh thu hoặc `2020-01-01` đến `2020-01-31`), các card phân bổ chỉ hiển thị tiêu đề và để trống hoàn toàn phần nội dung bên dưới thay vì hiện thông báo empty state. Ngoài ra, ở tab **Doanh thu**, card `Cơ cấu doanh thu theo gói thuê bao` hiển thị số tiền mà không kèm đơn vị tiền tệ (`₫` ở Tiếng Việt hoặc `VND` ở Tiếng Anh).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin` (1440x900, Tiếng Việt, Theme sáng).
2. Chọn tab **Doanh thu**, xem card **Cơ cấu doanh thu theo gói thuê bao** ở bộ lọc `30 ngày qua`: quan sát dòng `Tổng doanh thu: 632.000` và `Premium 1 month 632.000 (100.0%)`.
3. Đổi bộ lọc sang `7 ngày qua` (hoặc `2020-01-01` đến `2020-01-31`) và bấm **Áp dụng**. Quan sát lại card **Cơ cấu doanh thu theo gói thuê bao**.
4. Chuyển sang tab **Cộng đồng** với bộ lọc `2020-01-01` đến `2020-01-31`. Quan sát 2 card **Phân loại kiểm duyệt AI** và **Báo cáo theo đối tượng**.

## Hành vi hiện tại (Current Behavior)

- Card **Cơ cấu doanh thu theo gói thuê bao** hiển thị `632.000` không kèm đơn vị tiền tệ (`₫` / `VND`), không đồng nhất với thẻ KPI (`632.000 ₫` / `VND 632,000`) và tooltip biểu đồ.
- Khi mảng dữ liệu phân bổ rỗng (`byPlan: []`, `aiLabelDistribution: []`, `byTargetType: []`), các card chỉ hiển thị phần tiêu đề và khoảng trắng trống trơn bên dưới.

## Hành vi mong đợi (Expected Behavior)

- Hiển thị đơn vị tiền tệ nhất quán ở card **Cơ cấu doanh thu theo gói thuê bao** (`632.000 ₫` / `VND 632,000`).
- Khi không có dữ liệu trong khoảng thời gian lọc, hiển thị component `AdminEmptyState` (ví dụ "Chưa có dữ liệu trong khoảng thời gian này") rõ ràng.

## Screenshot

Không có screenshot riêng cho trạng thái khoảng rỗng 2020; vấn đề định dạng tiền tệ được ghi nhận trực tiếp trên UI tab Doanh thu (1440x900, VI/EN).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Gây cảm giác giao diện bị lỗi/chưa tải xong khi khoảng lọc không có phát sinh doanh thu hoặc dữ liệu kiểm duyệt/báo cáo.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`) và Tiếng Anh (`en`)
- Theme: Sáng (`light`) và Tối (`dark`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
Endpoints liên quan: `GET /api/v1/admin/stats/revenue/breakdown`, `GET /api/v1/admin/stats/community/moderation`, `GET /api/v1/admin/stats/community/reports`
