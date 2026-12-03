---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Chuyển sang tab Orphaned Cards trên trang Bộ từ không dọn các tham số lọc của Decks List khỏi URL"
labels: bug
assignees: ""
---

## Mô tả

Tại trang Quản lý Bộ từ (`/admin/decks`), khi người dùng đang áp dụng các bộ lọc trên tab `Decks List` (`ownerType`, `keyword`, `status`, `isPremium`, `tagId`, `cefrId`) rồi bấm chuyển sang tab `Orphaned Cards`, các tham số lọc vốn chỉ dành cho `Decks List` vẫn dính nguyên trên URL dù tab `Orphaned Cards` không có các điều khiển lọc này.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin/decks`.
2. Chọn tab con `Learner Created` (`USER`) và chọn các bộ lọc: `keyword=test`, `status=PUBLISHED`, `isPremium=false`, `tagId=1`, `cefrId=1`.
3. Bấm chuyển sang tab chính `Orphaned Cards`.
4. Quan sát URL trên thanh địa chỉ và giao diện tab `Orphaned Cards`.

## Hành vi hiện tại (Current Behavior)

- **URL:** `/admin/decks?tab=orphanedCards&ownerType=USER&keyword=test&status=PUBLISHED&isPremium=false&tagId=1&cefrId=1`
- **UI:** Tab `Orphaned Cards` đang hiển thị, trên UI không có ô tìm kiếm, tab con `SYSTEM/USER` hay các bộ lọc `status/isPremium/tagId/cefrId`.
- **Request API:** `GET /api/v1/admin/orphaned-cards?page=1&size=20&sort=id,desc` (không dùng các tham số kia).

## Hành vi mong đợi (Expected Behavior)

- **Kỳ vọng:** Khi chuyển sang `tab=orphanedCards`, các tham số không còn hiệu lực ở tab này (`ownerType`, `keyword`, `status`, `isPremium`, `tagId`, `cefrId`) cần được dọn sạch khỏi URL (chỉ giữ `?tab=orphanedCards` hoặc kèm `page` nếu đang phân trang ở tab này).

## Screenshot

![Tham số của Decks List rò sang URL khi mở tab Orphaned Cards](./screenshots/decks-f5-tab-switch-param-leak.png)

## Mức độ ảnh hưởng (Impact)

- **Mức độ:** Minor
- Gây URL dài, chứa tham số thừa không phản ánh trạng thái thực tế của tab `Orphaned Cards` khi chia sẻ link hoặc reload.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (qua Chrome DevTools MCP), viewport `1280x800`
- Môi trường: Dev server (`http://localhost:5173`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin/decks?tab=orphanedCards&ownerType=USER&keyword=test&status=PUBLISHED&isPremium=false&tagId=1&cefrId=1`
