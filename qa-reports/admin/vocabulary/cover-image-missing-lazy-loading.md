---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Ảnh cover trong bảng danh sách bộ từ thiếu thuộc tính loading=\"lazy\""
labels: bug
assignees: ""
---

## Mô tả

Các thẻ `<img>` hiển thị ảnh bìa (cover) trong bảng danh sách bộ từ (20 dòng/trang) không có thuộc tính `loading="lazy"`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks`.
2. Kiểm tra thuộc tính của các thẻ `<img>` ảnh bìa trong bảng.

## Hành vi hiện tại (Current Behavior)

Tất cả 20 thẻ `<img>` ở trang 1 đều có `loading: null` (tải ngay lập tức khi render), `alt=""`.

## Hành vi mong đợi (Expected Behavior)

Bổ sung thuộc tính `loading="lazy"` cho ảnh bìa trong bảng để tối ưu băng thông và thời gian tải trang khi danh sách có nhiều ảnh.

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Cosmetic**
- Ảnh hưởng nhẹ đến hiệu năng tải ảnh ban đầu trên các kết nối mạng chậm.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
