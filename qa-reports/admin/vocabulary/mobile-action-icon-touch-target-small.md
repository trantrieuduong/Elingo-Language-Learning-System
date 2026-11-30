---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Vùng chạm của các nút icon thao tác trong bảng ở mobile chỉ đạt 32x32px"
labels: bug
assignees: ""
---

## Mô tả

Trên màn hình mobile (`375x812`), 3 nút icon thao tác trong cột `THAO TÁC` của bảng bộ từ có kích thước vùng chạm `32x32px`, nhỏ hơn kích thước tối thiểu khuyến nghị cho thao tác cảm ứng (~`44x44px`).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks` ở viewport `375x812`.
2. Cuộn bảng sang cột `THAO TÁC`.
3. Đo kích thước `getBoundingClientRect()` của các nút `Xem chi tiết`, `Chỉnh sửa thông tin`, `Đổi trạng thái`.

## Hành vi hiện tại (Current Behavior)

Các nút icon thao tác có kích thước `32x32px`.

## Hành vi mong đợi (Expected Behavior)

Tăng vùng chạm trên màn hình mobile lên tối thiểu `44x44px` (hoặc tăng padding/hitbox) để tránh bấm nhầm giữa 3 nút cạnh nhau.

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP); đã đo trực tiếp bằng `getBoundingClientRect()`.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Dễ bấm nhầm thao tác (ví dụ bấm nhầm sang Đổi trạng thái thay vì Xem chi tiết) khi dùng trên điện thoại.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 375x812
- Ngôn ngữ: en / vi
- Theme: Tối / Sáng

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
