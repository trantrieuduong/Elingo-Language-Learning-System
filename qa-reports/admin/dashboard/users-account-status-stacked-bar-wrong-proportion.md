---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Thanh phân bổ Tình trạng tài khoản ở tab Người dùng ghép hai chỉ số không loại trừ nhau vào cùng stacked bar"
labels: bug
assignees: ""
---

## Mô tả

Tại tab **Người dùng** trên Admin Dashboard, card **Tình trạng tài khoản** sử dụng một thanh stacked bar 100% để biểu diễn đồng thời hai chỉ số không loại trừ lẫn nhau: `Hoạt động bình thường` (87 tài khoản, 97.8% trên tổng 89) và `Chưa xác thực email` (81 tài khoản, 91.0% trên tổng 89). Vì tổng hai phần là 168 (> 89), thanh stacked bar tự động chia tỷ lệ theo mẫu số 87 + 81 = 168, làm sai lệch hoàn toàn tỷ lệ trực quan so với con số phần trăm hiển thị bên cạnh.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trình duyệt và truy cập `http://localhost:5173/admin`.
2. Ở tab mặc định **Người dùng**, cuộn xuống card **Tình trạng tài khoản**.
3. Quan sát độ dài phần màu xanh lá (`Hoạt động bình thường`) và màu cam (`Chưa xác thực email`) trên thanh phân bổ so với các con số `87 (97.8%)` và `81 (91.0%)`.

## Hành vi hiện tại (Current Behavior)

- UI hiển thị: `Hoạt động bình thường: 87 (97.8%)` (màu xanh lá) và `Chưa xác thực email: 81 (91.0%)` (màu cam) trên cùng một thanh stacked bar, khiến phần xanh lá chỉ chiếm khoảng 51.8% (`87 / 168`) và phần cam chiếm khoảng 48.2% (`81 / 168`).
- API `/api/v1/admin/stats/users/breakdown` trả về: `totalUsers: 89`, `activeCount: 87` (`97.75%`), `verifiedCount: 8` (`8.99%`), suy ra chưa xác thực là `81` (`91.01%`).

## Hành vi mong đợi (Expected Behavior)

- Kỳ vọng: Hai chỉ số thuộc hai chiều phân loại độc lập (trạng thái khóa/hoạt động và trạng thái xác thực email) không được ghép chung vào một thanh stacked bar 100%. Cần tách thành 2 thanh tiến độ độc lập so với `totalUsers = 89` (hoặc 2 cặp stacked bar riêng: Hoạt động/Bị khóa và Đã xác thực/Chưa xác thực).

## Screenshot

![Thanh phân bổ Tình trạng tài khoản hiển thị sai tỷ lệ](screenshots/users-vi-light-1440x900.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major** (sai lệch trực quan dữ liệu phân bổ trên màn hình quản trị).
- Quản trị viên nhìn nhanh vào thanh phân bổ dễ hiểu nhầm rằng chỉ có khoảng một nửa số tài khoản đang hoạt động bình thường.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
Endpoint liên quan: `GET /api/v1/admin/stats/users/breakdown`
