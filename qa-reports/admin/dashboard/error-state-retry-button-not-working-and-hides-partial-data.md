---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Nút Thử lại trên màn hình lỗi không hoạt động và lỗi 1 API làm ẩn toàn bộ dữ liệu các API thành công"
labels: bug
assignees: ""
---

## Mô tả

Khi một request `/admin/stats/*` thất bại (do lỗi mạng, mất kết nối hoặc API trả lỗi), hệ thống hiển thị card lỗi `Không thể tải dữ liệu` kèm nút **Thử lại**. Tuy nhiên, việc bấm nút **Thử lại** không hề gửi lại request nào. Ngoài ra, chỉ cần 1 trong 3 API của tab bị lỗi, toàn bộ nội dung tab (bao gồm dữ liệu của các API đã trả về `200 OK`) đều bị ẩn đi.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin` (tab **Người dùng**, 1440x900, Tiếng Việt, Theme sáng).
2. Mở DevTools Network, chặn request khớp mẫu `**/admin/stats/users/activity*`.
3. Bấm nút **Làm mới dữ liệu** trên thanh bộ lọc.
4. Quan sát giao diện khi `/users/activity` thất bại nhưng `/users/growth` và `/users/breakdown` vẫn trả về `200 OK`.
5. Bỏ chặn request `/users/activity*`, sau đó bấm nút **Thử lại** trên card lỗi.

## Hành vi hiện tại (Current Behavior)

- Dù `/users/growth` và `/users/breakdown` thành công (`200 OK`), toàn bộ KPI cards, biểu đồ tăng trưởng và các card phân bổ bị ẩn hoàn toàn, thay bằng 1 card lỗi chung: `"Không thể tải dữ liệu"` / `"Đã xảy ra lỗi từ phía máy chủ. Vui lòng thử lại sau."`.
- Khi bỏ chặn (hoặc chuyển từ Offline sang Online) và bấm nút **Thử lại** (đã bấm thử 2 lần), tab Network không ghi nhận bất kỳ request mới nào; màn hình giữ nguyên trạng thái lỗi. Chỉ khi bấm nút icon **Làm mới dữ liệu** trên thanh bộ lọc thì dữ liệu mới tải lại được.

## Hành vi mong đợi (Expected Behavior)

- Bấm nút **Thử lại** phải kích hoạt gọi lại các API bị lỗi để khôi phục dữ liệu tab.
- Chỉ hiển thị trạng thái lỗi ở khối dữ liệu phụ thuộc API bị lỗi (hoặc giữ lại dữ liệu các khối có API thành công), không làm mất toàn bộ thông tin trên dashboard.
- Phân biệt thông báo lỗi mất kết nối mạng (Offline) với lỗi từ máy chủ.

## Screenshot

![Lỗi chặn API và nút Thử lại không hoạt động](screenshots/users-vi-light-1440x900-error.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Khi xảy ra sự cố mạng tạm thời hoặc 1 endpoint gặp trục trặc, quản trị viên bị mất toàn bộ thông tin dashboard và nút khôi phục chính (**Thử lại**) không có tác dụng.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
Các kịch bản đã kiểm chứng: Chặn `/api/v1/admin/stats/users/activity*` và chuyển trình duyệt sang chế độ Offline (`screenshots/users-vi-light-1440x900-offline.png`).
