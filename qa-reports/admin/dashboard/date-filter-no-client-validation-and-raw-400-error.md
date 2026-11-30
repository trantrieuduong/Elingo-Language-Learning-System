---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Bộ lọc ngày không kiểm tra hợp lệ ở client và hiển thị lỗi kỹ thuật tiếng Anh khi API trả HTTP 400"
labels: bug
assignees: ""
---

## Mô tả

Thanh bộ lọc ngày trên Admin Dashboard không kiểm tra điều kiện `Từ ngày <= Đến ngày` cũng như giới hạn khoảng thời gian tối đa trước khi gọi API. Khi người dùng nhập khoảng ngày không hợp lệ và bấm **Áp dụng**, hệ thống vẫn gửi request, nhận HTTP 400 từ backend và hiển thị thông báo lỗi kỹ thuật tiếng Anh thô (`Request failed with status code 400`), đồng thời ẩn toàn bộ dữ liệu hiện tại của tab.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin` (1440x900, Tiếng Việt, Theme sáng).
2. Ở ô **Từ ngày**, nhập `2026-11-28`; ở ô **Đến ngày**, nhập `2026-11-01` (hoặc nhập khoảng 2 năm `2024-11-28` đến `2026-11-28`).
3. Bấm nút **Áp dụng**.

## Hành vi hiện tại (Current Behavior)

- Frontend vẫn gửi request `GET /api/v1/admin/stats/users/growth?...` và `/users/activity?...`, nhận về HTTP 400 với payload:
  `{"success":false,"errors":[{"code":"INVALID_DATE_RANGE","message":"Invalid date range or exceeds maximum allowed limit"}]}`.
- Toàn bộ nội dung tab biến mất, màn hình chỉ hiển thị `"Không thể tải dữ liệu"` kèm dòng chữ tiếng Anh kỹ thuật `"Request failed with status code 400"`.
- Console ghi nhận: `Failed to load resource: the server responded with a status of 400 ()`.

## Hành vi mong đợi (Expected Behavior)

- Kiểm tra `Từ ngày <= Đến ngày` và giới hạn khoảng ngày hợp lệ ngay trên giao diện (disable nút Áp dụng hoặc hiển thị cảnh báo validation inline bằng tiếng Việt/Anh theo ngôn ngữ đang chọn, không gửi request thừa).
- Nếu API trả về lỗi nghiệp vụ `INVALID_DATE_RANGE`, cần dịch và hiển thị thông báo dễ hiểu theo ngôn ngữ hiện tại thay vì chuỗi lỗi mặc định của Axios.

## Screenshot

Không có screenshot riêng cho trạng thái lỗi 400; hành vi ẩn nội dung tab tương tự trạng thái lỗi tại `screenshots/users-vi-light-1440x900-error.png`.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Gây trải nghiệm xấu, lộ thông báo kỹ thuật tiếng Anh trên giao diện tiếng Việt và làm mất toàn bộ số liệu đang xem chỉ vì thao tác chọn nhầm ngày.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
Console log: `Failed to load resource: the server responded with a status of 400 ()`
