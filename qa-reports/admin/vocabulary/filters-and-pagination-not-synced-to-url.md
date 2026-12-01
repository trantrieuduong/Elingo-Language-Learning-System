---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Bộ lọc và số trang không đồng bộ với URL và bị giữ chéo giữa hai tab con"
labels: bug
assignees: ""
---

## Mô tả

Trạng thái bộ lọc và số trang hiện tại không được đồng bộ lên URL query params, khiến việc tải lại trang (F5) hoặc chia sẻ link làm mất ngữ cảnh đang xem. Ngoài ra, bộ lọc đang dùng chung state giữa tab con `Hệ thống` và `Người dùng`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks`.
2. Chọn bộ lọc `TRÌNH ĐỘ CEFR` = `C1` (hoặc chuyển sang trang 2).
3. Nhấn F5 để tải lại trang -> quan sát URL và kết quả.
4. Chọn lại `TRÌNH ĐỘ CEFR` = `C1` ở tab `Hệ thống`, sau đó chuyển sang tab con `Người dùng`.

## Hành vi hiện tại (Current Behavior)

- URL luôn giữ nguyên là `http://localhost:5173/admin/decks`. Khi nhấn F5, toàn bộ bộ lọc bị mất và danh sách quay về trang 1.
- Khi chuyển từ `Hệ thống` sang `Người dùng`, bộ lọc `C1` vẫn được giữ lại và áp dụng cho tab `Người dùng`, khiến tab `Người dùng` hiển thị `"Không có bản ghi nào"`.

## Hành vi mong đợi (Expected Behavior)

- Đồng bộ bộ lọc và số trang vào URL query params (giữ nguyên khi F5 hoặc mở link trực tiếp).
- Reset hoặc tách biệt state bộ lọc khi chuyển giữa tab con `Hệ thống` và `Người dùng`.

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Gây bất tiện khi admin xem chi tiết rồi quay lại hoặc chuyển đổi giữa tab `Hệ thống` và `Người dùng`.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
