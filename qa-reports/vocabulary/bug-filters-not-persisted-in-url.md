---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Không giữ bộ lọc và trang hiện tại trên URL khi F5 hoặc quay lại trang /decks"
labels: bug
assignees: ""
---

## Mô tả

Trang danh sách bộ từ `/decks` không đồng bộ trạng thái tìm kiếm, chip lọc (Cấp độ, Chủ đề) và số trang hiện tại lên URL query parameters, khiến người dùng bị mất toàn bộ trạng thái lọc khi F5 hoặc bấm nút Back từ trang chi tiết.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/decks`.
2. Chọn trang `2` (hoặc trang `3`), hoặc chọn chip lọc `A1`.
3. Thực hiện F5 (tải lại trang), hoặc bấm mở một bộ từ rồi bấm nút Back của trình duyệt.

## Hành vi hiện tại (Current Behavior)

- URL luôn giữ nguyên `http://localhost:5173/decks` (không có `?page=2&cefr=A1...`).
- Sau khi F5 hoặc Back về `/decks`, danh sách tự động reset về trang 1 và xóa sạch các chip lọc đang chọn.

## Hành vi mong đợi (Expected Behavior)

- Lưu trạng thái trang, từ khóa tìm kiếm và bộ lọc vào URL query params để giữ nguyên vị trí khi F5 hoặc quay lại.

## Screenshot

![Danh sách bộ từ với chip lọc và phân trang](./screenshots/decks-en-dark-1440.png)

## Mức độ ảnh hưởng (Impact)

- Người dùng phải chọn lại bộ lọc và lật lại trang mỗi khi xem chi tiết một bộ từ rồi quay ra danh sách.
- Mức độ: **Minor**

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP), viewport `1440x900`
- Ngôn ngữ / Theme: `vi` / `Light` & `en` / `Dark`
- Tài khoản QA: `qa0001` (Free)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/decks`
