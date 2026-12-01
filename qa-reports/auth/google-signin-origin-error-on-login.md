---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Console báo lỗi cấu hình origin Google Sign-In trên màn hình Đăng nhập"
labels: bug
assignees: ""
---

## Mô tả

Khi truy cập màn hình Đăng nhập (`/login`), Console của trình duyệt ghi nhận thông báo lỗi từ Google Sign-In SDK (`[GSI_LOGGER]: The given origin is not allowed for the given client ID.`).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở DevTools (tab Console).
2. Truy cập `http://localhost:5173/login`.

## Hành vi hiện tại (Current Behavior)

- Console xuất hiện thông báo lỗi: `[GSI_LOGGER]: The given origin is not allowed for the given client ID.`

## Hành vi mong đợi (Expected Behavior)

- Origin `http://localhost:5173` cần được cấu hình hợp lệ trong Google Cloud Console cho Client ID đang dùng (hoặc tắt/xử lý phù hợp trên môi trường dev) để không phát sinh lỗi `[GSI_LOGGER]` và đảm bảo nút đăng nhập Google hoạt động.

## Screenshot

![Màn hình Đăng nhập desktop](screenshots/10-login-desktop.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Gây lỗi console và khiến chức năng đăng nhập bằng Google không thể sử dụng trên `http://localhost:5173`.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (Chrome DevTools MCP)
- Viewport: `1440x900`

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/login`
