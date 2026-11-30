---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Ô tìm kiếm không có debounce và bị race condition khi xóa nhanh"
labels: bug
assignees: ""
---

## Mô tả

Ô tìm kiếm tại trang Quản lý Bộ từ gửi API request ngay lập tức sau mỗi lần gõ phím (0ms debounce) và không hủy request cũ (thiếu `AbortController` hoặc kiểm tra thứ tự response), dẫn đến tình trạng hiển thị sai kết quả khi xóa ô tìm kiếm.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks` và theo dõi tab Network.
2. Gõ nhanh từ khóa `superman` vào ô tìm kiếm.
3. Nhập một chuỗi rất dài (210 ký tự `a`), sau đó xóa sạch toàn bộ nội dung ô tìm kiếm về rỗng (`""`).

## Hành vi hiện tại (Current Behavior)

- Khi gõ `superman`, trình duyệt bắn liên tiếp 8 API requests (`keyword=s`, `su`, `sup`, `supe`, `super`, `superm`, `superma`, `superman`).
- Sau khi nhập chuỗi 210 ký tự rồi xóa sạch về rỗng (`""`), bảng bị kẹt ở trạng thái `"Không có bản ghi nào"` do response của request chuỗi dài trả về sau ghi đè response của request rỗng. Phải gõ thêm 1 ký tự rồi xóa lại mới tải lại đủ 23 mục.

## Hành vi mong đợi (Expected Behavior)

- Có debounce hợp lý (ví dụ 300ms–500ms) trước khi gọi API.
- Sử dụng `AbortController` (hoặc bỏ qua response cũ) để kết quả hiển thị luôn khớp với giá trị hiện tại trong ô tìm kiếm.

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP); đã kiểm chứng qua DOM và Network response.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Gây lãng phí tài nguyên máy chủ và làm hiển thị sai dữ liệu (báo không có bản ghi dù ô tìm kiếm đang trống).

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
