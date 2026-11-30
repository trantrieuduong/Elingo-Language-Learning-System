---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Hộp thoại xác nhận xóa chủ đề không nêu rõ hậu quả đối với các card bên trong"
labels: bug
assignees: ""
---

## Mô tả

Khi admin bấm xóa một Chủ đề (Topic) trong trang chi tiết bộ từ hệ thống, hộp thoại xác nhận chỉ hỏi chung chung mà không giải thích rõ rằng các thẻ từ vựng (card) thuộc chủ đề đó sẽ bị gỡ liên kết và chuyển thành card mồ côi.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang chi tiết của một bộ từ hệ thống `[QA]` có chứa chủ đề và từ vựng (`/admin/decks/29`).
2. Bấm icon `Xóa chủ đề` trên một chủ đề.
3. Đọc nội dung hộp thoại xác nhận hiển thị.

## Hành vi hiện tại (Current Behavior)

Modal `Xóa chủ đề` chỉ hiển thị: `"Bạn có chắc chắn muốn xóa chủ đề này? [QA] Topic Xoa"`, không đề cập đến số phận của các từ vựng (card) nằm trong chủ đề đó.

## Hành vi mong đợi (Expected Behavior)

Hộp thoại xác nhận cần nêu rõ hậu quả nghiệp vụ: chủ đề sẽ bị xóa và các thẻ từ vựng bên trong sẽ bị gỡ liên kết (chuyển sang danh sách Card mồ côi), tương tự cách giải thích rõ ràng ở hộp thoại `Xóa card mồ côi an toàn`.

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Admin có thể hiểu nhầm rằng xóa chủ đề là xóa vĩnh viễn toàn bộ từ vựng hoặc không biết chúng sẽ chuyển sang trạng thái card mồ côi.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks/29
