---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Modal Tạo/Sửa bộ từ không đóng bằng phím Escape và không trả focus khi đóng"
labels: bug
assignees: ""
---

## Mô tả

Modal `Tạo bộ từ hệ thống` và `Chỉnh sửa thông tin` không hỗ trợ đóng bằng phím `Escape`, và khi đóng modal thì focus không quay trở lại nút đã mở modal mà rơi về `document.body`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks`.
2. Nhấn nút `Tạo bộ từ hệ thống` (hoặc nút `Chỉnh sửa thông tin` trên một dòng).
3. Nhấn phím `Escape` trên bàn phím.
4. Bấm nút `Hủy bỏ` để đóng modal, sau đó kiểm tra `document.activeElement`.

## Hành vi hiện tại (Current Behavior)

- Nhấn `Escape` không đóng được modal (`modalOpen: true`).
- Sau khi bấm `Hủy bỏ`, `document.activeElement` rơi về thẻ `BODY`.

## Hành vi mong đợi (Expected Behavior)

- Nhấn `Escape` đóng modal (nếu có dữ liệu chưa lưu nên cân nhắc hiển thị xác nhận).
- Khi đóng modal, focus phải quay trở lại phần tử đã mở modal trước đó để đảm bảo khả năng truy cập bằng bàn phím (Accessibility).

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Ảnh hưởng đến người dùng thao tác bằng bàn phím hoặc trình đọc màn hình.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
