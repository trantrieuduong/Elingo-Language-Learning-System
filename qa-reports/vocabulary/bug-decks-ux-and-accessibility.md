---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Lỗi khả năng truy cập (Accessibility) và UX trên trang /decks và màn học thẻ"
labels: bug
assignees: ""
---

## Mô tả

Một số thành phần điều khiển trên trang `/decks`, Header và màn hình học thẻ chưa đáp ứng đầy đủ tiêu chuẩn điều hướng bàn phím, nhãn `aria-label` đa ngôn ngữ và kích thước vùng chạm (touch target) trên mobile.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Tại `/decks` (giao diện `vi`, đã đăng nhập): bấm nút `"..."` trên một thẻ bộ từ để mở menu `Tùy chọn bộ từ`, sau đó nhấn phím `Escape`.
2. Kiểm tra thuộc tính `aria-label` / `title` của nút `"..."` và các nút icon trên Header (`dark_mode`, `notifications`, `account_circle`).
3. Chuyển viewport sang `375x812` và đo chiều cao các chip lọc `Cấp độ` / `Chủ đề`.
4. Vào màn học thẻ (`http://localhost:5173/decks/lunar-new-year`), dùng phím `Tab` để di chuyển focus và thử lật thẻ bằng `Enter` / `Space`.

## Hành vi hiện tại (Current Behavior)

- Nhấn phím `Escape` **không đóng được** menu `"Tùy chọn bộ từ"` (chỉ đóng khi click ra ngoài).
- Nút `"..."` có `aria-label="More options"` viết cứng bằng tiếng Anh dù đang chọn ngôn ngữ Tiếng Việt (`vi`).
- Các nút chỉ có icon trên Header (`dark_mode`/`light_mode`, `notifications`, `account_circle`) thiếu cả `aria-label` lẫn `title` (`null`).
- Trên mobile `375x812`, các chip lọc Cấp độ/Chủ đề có chiều cao `34.2px` (nhỏ hơn ngưỡng khuyến nghị `44px`).
- Trên màn học thẻ, khung thẻ lật có `tabIndex="-1"` và không có `role="button"`, nên người dùng **không thể `Tab` tới thẻ để lật bằng bàn phím**.

## Hành vi mong đợi (Expected Behavior)

- Menu popover đóng được bằng phím `Escape`.
- Tất cả icon-only button có `aria-label` được dịch theo ngôn ngữ hiện tại.
- Khung lật thẻ hỗ trợ focus bằng `Tab` và lật bằng `Enter`/`Space`.
- Chip lọc trên mobile có vùng chạm tối thiểu ~`44px`.

## Screenshot

![Màn hình học thẻ trên mobile 375x812](./screenshots/study-vi-light-375.png)

## Mức độ ảnh hưởng (Impact)

- Ảnh hưởng đến người dùng bàn phím, trình đọc màn hình (screen reader) và thao tác chạm trên thiết bị di động.
- Mức độ: **Minor**

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP), viewport `1440x900` và `375x812`
- Ngôn ngữ / Theme: `vi` / `Light`
- Tài khoản QA: `qapremium` (Premium)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/decks`, `http://localhost:5173/decks/lunar-new-year`
