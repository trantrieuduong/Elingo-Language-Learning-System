---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Gọi trùng lặp API 2 lần khi mount/chuyển tab và gọi lại API breakdown không phụ thuộc ngày khi đổi bộ lọc"
labels: bug
assignees: ""
---

## Mô tả

Khi tải trang `/admin` hoặc chuyển qua lại giữa các tab, mỗi endpoint `/admin/stats/*` bị gọi trùng lặp 2 lần giống hệt nhau liên tiếp. Đồng thời, khi người dùng thay đổi bộ lọc ngày (ví dụ đổi `7 ngày qua` sang `30 ngày qua` hoặc đổi `Theo ngày/tuần/tháng`), các API tổng hợp không nhận tham số ngày (như `/api/v1/admin/stats/users/breakdown`) vẫn bị gọi lại không cần thiết.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin`, bật DevTools tab Network (lọc theo `/admin/stats/`).
2. Tải lại trang hoặc chuyển qua các tab **Doanh thu**, **Học tập**, **Cộng đồng**, **Người dùng**.
3. Ở tab **Người dùng**, bấm chuyển bộ lọc giữa `7 ngày qua` và `30 ngày qua` hoặc đổi `Theo ngày` sang `Theo tuần`.

## Hành vi hiện tại (Current Behavior)

- Mỗi lần mount tab hoặc đổi bộ lọc, các request `/admin/stats/*` bắn 2 lần giống nhau (có khả năng do React `StrictMode` ở môi trường dev).
- Khi đổi bộ lọc ngày/granularity, request `GET /api/v1/admin/stats/users/breakdown` (không chứa query param `from`/`to`/`granularity`) vẫn bị gọi lại cùng với `/users/growth` và `/users/activity`.

## Hành vi mong đợi (Expected Behavior)

- Không gọi lại các API thống kê tĩnh/toàn thời gian (không nhận tham số ngày) khi người dùng chỉ đổi bộ lọc thời gian.
- Có cơ chế chống gọi trùng / cache ngắn hạn (hoặc kiểm chứng lại trên bản build production để đảm bảo không bị double-fetch ngoài môi trường StrictMode).

## Screenshot

Ghi nhận qua DevTools Network tab (không cần screenshot UI).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Tăng tải không cần thiết lên backend khi quản trị viên thao tác lọc ngày liên tục.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
Lưu ý: Cần xác nhận thêm trên bản production build (không có React StrictMode) đối với hiện tượng double-fetch khi mount.
