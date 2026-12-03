---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Lỗi React useEffect dependency array đổi kích thước khi chuyển giữa /admin/user-xp và /admin/user-xp/:id"
labels: bug
assignees: ""
---

## Mô tả

Tại trang Quản lý XP người dùng (`/admin/user-xp`), `UserXpManagementPage` dùng chung một lời gọi `useAdminQuerySync` cho cả chế độ danh sách (`USER_XP_LIST_SCHEMA`, `resetDeps` có 1 phần tử) và chế độ chi tiết (`/admin/user-xp/:id`, `USER_XP_DETAIL_SCHEMA`, `resetDeps` có 4 phần tử). Khi chuyển từ danh sách vào chi tiết hoặc bấm Back ngược lại, React báo lỗi nghiêm trọng trong Console do kích thước mảng dependency của `useEffect` thay đổi giữa các lần render.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin/user-xp`.
2. Bấm `View XP` trên một dòng người dùng để chuyển sang `/admin/user-xp/94`.
3. Quan sát tab Console trong Chrome DevTools.
4. Bấm nút Back của trình duyệt quay lại `/admin/user-xp`.

## Hành vi hiện tại (Current Behavior)

- **URL:** `/admin/user-xp/94` (khi vào chi tiết) và `/admin/user-xp` (khi Back).
- **UI:** Trang vẫn render được nhưng phá vỡ quy tắc Hooks của React.
- **Console:** Phát sinh lỗi React (`msgid=340, 342`): `The final argument passed to useEffect changed size between renders. The order and size of this array must remain constant. Previous: [an] Incoming: [, , , createdAt,desc]` (và ngược lại khi Back).

## Hành vi mong đợi (Expected Behavior)

- **Kỳ vọng:** Không phát sinh lỗi/cảnh báo React trong Console khi chuyển đổi giữa màn hình danh sách `/admin/user-xp` và màn hình chi tiết `/admin/user-xp/:id` (cần giữ cố định kích thước `resetDeps` hoặc tách component/hook riêng cho 2 chế độ).

## Screenshot

<!-- Lỗi xảy ra trong Console (msgid=340, 342), không có ảnh chụp riêng. -->

## Mức độ ảnh hưởng (Impact)

- **Mức độ:** Major
- Vi phạm quy tắc React Hook (`useEffect` dependency array size mismatch), có thể gây lỗi đồng bộ state/reset page khó lường trong các bản cập nhật React.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (qua Chrome DevTools MCP), viewport `1280x800`
- Môi trường: Dev server (`http://localhost:5173`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin/user-xp` và `http://localhost:5173/admin/user-xp/94`
