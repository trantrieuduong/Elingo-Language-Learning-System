---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Tự động gọi API refresh trả về 401 và ghi lỗi Console mỗi lần tải trang khi chưa đăng nhập"
labels: bug
assignees: ""
---

## Mô tả

Mỗi khi người dùng chưa đăng nhập mở hoặc tải lại bất kỳ trang nào của ứng dụng (`/`, `/login`, `/signup`, `/account-verification`, `/reset-password`), ứng dụng tự động gửi request `POST /api/v1/auth/refresh` và nhận về HTTP `401`, gây xuất hiện lỗi trong Console của trình duyệt (`Failed to load resource: the server responded with a status of 401 ()`).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trình duyệt ở trạng thái chưa đăng nhập (không có session/refresh cookie).
2. Mở DevTools (tab Console và Network).
3. Truy cập `http://localhost:5173/` hoặc `http://localhost:5173/login`, hoặc bấm F5 tại `/account-verification`.

## Hành vi hiện tại (Current Behavior)

- Ứng dụng luôn gọi `POST http://localhost:8080/api/v1/auth/refresh` ngay khi khởi tạo, nhận HTTP `401`.
- Console hiển thị lỗi đỏ `Failed to load resource: the server responded with a status of 401 ()`.

## Hành vi mong đợi (Expected Behavior)

- Chỉ nên gọi refresh token khi có dấu hiệu phiên đăng nhập trước đó (hoặc xử lý trạng thái chưa đăng nhập êm đẹp ở tầng client/server) để tránh phát sinh request lỗi `401` và console error liên tục ở trạng thái bình thường của người dùng chưa đăng nhập.

## Screenshot

![Màn hình landing khi chưa đăng nhập](screenshots/01-landing-unauthenticated.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Không chặn thao tác người dùng nhưng gây nhiễu log lỗi Console và phát sinh request 401 không cần thiết trên mỗi lần tải trang khi chưa đăng nhập.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/` (và tất cả các trang auth khi chưa login)
Endpoint: `POST http://localhost:8080/api/v1/auth/refresh` -> `401`
