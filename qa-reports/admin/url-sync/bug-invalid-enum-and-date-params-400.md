---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Tham số enum, sort và ngày tháng không hợp lệ trên URL không được lọc bỏ, gây lỗi HTTP 400"
labels: bug
assignees: ""
---

## Mô tả

Khi truyền giá trị không hợp lệ cho các tham số enum (`role`, `status`, `action`, `sort`) hoặc tham số ngày tháng (`createdFrom`, `createdTo`, `from`, `to`, bao gồm ngày không tồn tại hoặc `from > to`) qua URL, `readAdminQueryParams` không kiểm tra `allowedValues` hoặc định dạng/khoảng ngày hợp lệ. Hệ quả là giá trị rác vẫn giữ nguyên trên URL và gửi thẳng lên API backend gây lỗi HTTP 400 và bảng dữ liệu trống.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Đăng nhập tài khoản admin trên `http://localhost:5173`.
2. Mở một trong các URL sau:
   - `http://localhost:5173/admin/users?role=FOO_BAR`
   - `http://localhost:5173/admin/users?createdFrom=2026-02-31` hoặc `?createdFrom=2026-12-10&createdTo=2026-12-01`
   - `http://localhost:5173/admin/decks?status=FOO`
   - `http://localhost:5173/admin?from=2026-12-10&to=2026-12-01`
   - Tương tự với `status=FOO` trên `/admin/lessons`, `/admin/transactions`, `/admin/webhook-logs`, `/admin/posts`, `/admin/reports`; `sort=FOO` trên `/admin/groups`; `action=FOO` trên `/admin/settings/audit-logs`.
3. Quan sát URL, giao diện bảng/biểu đồ, tab Network và Console.

## Hành vi hiện tại (Current Behavior)

- **URL:** Giữ nguyên tham số sai (ví dụ `/admin/users?role=FOO_BAR`, `/admin/decks?status=FOO`, `/admin?from=2026-12-10&to=2026-12-01`).
- **UI:** Select hiển thị giá trị mặc định (ví dụ `All Roles`, `All Statuses`) hoặc ô ngày rỗng (với `2026-02-31`), nhưng bảng dữ liệu hiển thị trống (`rows: 0`) hoặc lỗi tải dữ liệu.
- **Request API:** Gửi nguyên tham số sai lên backend (ví dụ `GET /api/v1/admin/users?role=FOO_BAR&page=1...`, `GET /api/v1/admin/decks?ownerType=SYSTEM&status=FOO&page=1...`, `GET /api/v1/admin/stats/users/growth?from=2026-12-10&to=2026-12-01...`), backend trả **HTTP 400** và Console ghi nhận lỗi network 400.

## Hành vi mong đợi (Expected Behavior)

- **Kỳ vọng:** Frontend phải validate các tham số enum/sort theo danh sách giá trị hợp lệ (`allowedValues`), kiểm tra định dạng ngày `YYYY-MM-DD` hợp lệ và xử lý trường hợp `from > to` trước khi đưa vào state/gọi API; giá trị không hợp lệ phải bị bỏ qua về mặc định và xóa khỏi URL (tương tự cách `/admin/plans` đã làm với `status=FOO` hoặc `isVerified=maybe` trên `/admin/users`).

## Screenshot

![Lỗi role=FOO_BAR trên /admin/users gây HTTP 400](./screenshots/users-e3-invalid-role-400.png)

![Lỗi status=FOO trên /admin/decks gây HTTP 400](./screenshots/decks-e3-invalid-status-400.png)

## Mức độ ảnh hưởng (Impact)

- **Mức độ:** Major
- Ảnh hưởng đến độ ổn định của 10 trang admin khi người dùng hoặc liên kết ngoài truyền tham số sai/cũ: UI hiển thị sai lệch với URL (select hiện `All` nhưng bảng báo trống/lỗi), phát sinh lỗi HTTP 400.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (qua Chrome DevTools MCP), viewport `1280x800`
- Môi trường: Dev server (`http://localhost:5173`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin/users?role=FOO_BAR`
Các trang tái hiện: `/admin/users`, `/admin/decks`, `/admin`, `/admin/lessons`, `/admin/transactions`, `/admin/webhook-logs`, `/admin/posts`, `/admin/reports`, `/admin/groups`, `/admin/settings/audit-logs`.
