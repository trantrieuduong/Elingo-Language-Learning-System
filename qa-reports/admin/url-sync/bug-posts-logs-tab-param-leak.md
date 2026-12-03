---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Chuyển từ tab Post Moderation sang Moderation Logs trên /admin/posts làm rò tham số giữa hai tab"
labels: bug
assignees: ""
---

## Mô tả

Tại trang Quản lý Bài viết (`/admin/posts`), khi đang ở tab `Post Moderation` (có `postId=7` hoặc bộ lọc `status=`) rồi chuyển sang tab `Moderation Logs` (`tab=logs`), các tham số riêng của tab `Post Moderation` vẫn giữ nguyên trên URL.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin/posts`.
2. Đổi trạng thái `status` về tất cả (`""`) và bấm `View details` một bài viết (ví dụ `postId=7`), sau đó đóng modal hoặc chuyển thẳng sang tab `Moderation Logs`.
3. Quan sát URL trên thanh địa chỉ.

## Hành vi hiện tại (Current Behavior)

- **URL:** `/admin/posts?tab=logs&postId=7&status=` (mang theo `postId=7` và `status=` của tab `Post Moderation` sang tab `Moderation Logs`).
- **UI:** Đang hiển thị bảng `Moderation Logs` với bộ lọc riêng của logs (`logPostId`, `logActorType`, `logAction`, ...).
- **Request API:** Gọi API logs, không dùng `status=` của tab bài viết.

## Hành vi mong đợi (Expected Behavior)

- **Kỳ vọng:** Khi chuyển tab sang `Moderation Logs` (`tab=logs`), các tham số chỉ thuộc tab `Post Moderation` (`postId`, `keyword`, `status`, `groupId`, `userId`, `createdFrom`, `createdTo`, `sort`, `postPage`) không còn hiệu lực nên được dọn khỏi URL (và ngược lại khi chuyển từ `logs` về `posts`).

## Screenshot

<!-- Chưa chụp ảnh riêng cho lỗi này; đã ghi nhận trực tiếp URL /admin/posts?tab=logs&postId=7&status= trong quá trình kiểm thử. -->

## Mức độ ảnh hưởng (Impact)

- **Mức độ:** Minor
- Gây rò rỉ tham số giữa hai tab trên URL, làm URL lộn xộn và dễ gây nhầm lẫn khi chia sẻ liên kết.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (qua Chrome DevTools MCP), viewport `1280x800`
- Môi trường: Dev server (`http://localhost:5173`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin/posts?tab=logs&postId=7&status=`
