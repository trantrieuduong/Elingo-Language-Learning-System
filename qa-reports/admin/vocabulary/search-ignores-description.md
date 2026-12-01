---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Tìm kiếm bộ từ không tìm theo mô tả như nhãn và placeholder"
labels: bug
assignees: ""
---

## Mô tả

Ô tìm kiếm ở trang Quản lý Bộ từ hiển thị nhãn `TÌM THEO TÊN BỘ TỪ HOẶC MÔ TẢ...` và placeholder `Tìm theo tên bộ từ hoặc mô tả...`, nhưng thực tế khi nhập từ khóa chỉ xuất hiện trong phần mô tả của bộ từ thì hệ thống không trả về kết quả nào.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks` (tab `Danh sách bộ từ` -> `Hệ thống`).
2. Quan sát bộ từ `Test` có phần mô tả là `"test 123 456"`.
3. Nhập `123 456` vào ô tìm kiếm `Tìm theo tên bộ từ hoặc mô tả...`.
4. Quan sát kết quả bảng và response từ API.

## Hành vi hiện tại (Current Behavior)

- UI hiển thị: `"Không có bản ghi nào"`.
- API trả về: 0 bản ghi (`totalElements: 0`) cho `keyword=123 456`.
- Kỳ vọng: Trả về bộ từ `Test` vì chuỗi `123 456` nằm trong trường mô tả của bộ từ này.

## Hành vi mong đợi (Expected Behavior)

Tìm kiếm phải khớp cả tên bộ từ lẫn mô tả (hoặc cập nhật lại nhãn/placeholder nếu chỉ hỗ trợ tìm theo tên).

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP); đã kiểm chứng qua DOM và Network response.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Admin không thể tìm kiếm bộ từ theo nội dung mô tả dù giao diện hướng dẫn rõ có thể tìm theo mô tả.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
