---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Thiếu nút Xóa bộ lọc trên thanh lọc và trạng thái rỗng"
labels: bug
assignees: ""
---

## Mô tả

Khi người dùng chọn nhiều bộ lọc hoặc lọc ra trạng thái không có kết quả, giao diện không cung cấp nút "Xóa bộ lọc" (Reset) để quay nhanh về trạng thái mặc định.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks`.
2. Chọn `CHỦ ĐỀ (TAG)` = `#Movie` (hoặc kết hợp nhiều bộ lọc không có kết quả).
3. Quan sát thanh bộ lọc và khu vực hiển thị trạng thái rỗng `"Không có bản ghi nào"`.

## Hành vi hiện tại (Current Behavior)

Không có nút `"Xóa bộ lọc"` / `"Đặt lại"` trên thanh lọc lẫn trong empty state. Người dùng phải tự mở từng dropdown và chọn lại `"Tất cả..."`.

## Hành vi mong đợi (Expected Behavior)

Hiển thị nút `"Xóa bộ lọc"` khi có ít nhất một bộ lọc hoặc từ khóa tìm kiếm đang áp dụng, và trong trạng thái rỗng khi lọc.

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Giảm trải nghiệm thao tác nhanh khi kết hợp nhiều bộ lọc.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
