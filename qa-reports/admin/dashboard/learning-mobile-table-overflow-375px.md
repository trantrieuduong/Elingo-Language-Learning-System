---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Bảng dữ liệu ở tab Học tập bị tràn ngang và làm vỡ chiều rộng viewport trên mobile 375px"
labels: bug
assignees: ""
---

## Mô tả

Trên màn hình di động `375x812`, khi mở tab **Học tập**, các bảng dữ liệu (`Top bộ thẻ có lượt học cao`, `Top bài học có tỷ lệ hoàn thành cao`) không bị giới hạn trong khung chứa mà kéo giãn toàn bộ chiều rộng tài liệu vượt quá `375px`, gây ra thanh cuộn ngang ở cấp trang và lộ khoảng nền trắng bên phải khi đang dùng chế độ Dark mode.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin`.
2. Chuyển kích thước viewport về `375x812`.
3. Chuyển sang tab **Học tập** (kiểm tra ở cả `(vi, light)` và `(en, dark)`).
4. Cuộn xuống khu vực các bảng Top bộ thẻ / Top bài học và thử cuộn ngang trang.

## Hành vi hiện tại (Current Behavior)

- Bảng dữ liệu có chiều rộng thực tế khoảng `414px`, khiến `window.innerWidth` / `document.documentElement.scrollWidth` bị kéo giãn lên `441px` (VI Light) và `431px` (EN Dark).
- Ở chế độ Dark mode (`en, dark, 375x812`), phần bị tràn bên phải (từ `375px` đến `431px`) lộ nền trắng sáng tương phản lệch với nền tối của giao diện.

## Hành vi mong đợi (Expected Behavior)

- Tài liệu giữ nguyên chiều rộng `375px` (`scrollWidth <= innerWidth`), không xuất hiện thanh cuộn ngang ở `body`.
- Các bảng rộng được bọc trong vùng chứa có `min-width: 0` và `overflow-x: auto` để cuộn ngang độc lập bên trong thẻ.

## Screenshot

![Bảng tab Học tập tràn ngang ở 375px Light](screenshots/learning-vi-light-375x812.png)

![Bảng tab Học tập tràn ngang và lộ nền trắng ở 375px Dark](screenshots/learning-en-dark-375x812.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Major**
- Phá vỡ bố cục responsive trên điện thoại, gây khó thao tác và làm lỗi hiển thị nền ở Dark mode.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 375x812
- Ngôn ngữ: Tiếng Việt (`vi`) và Tiếng Anh (`en`)
- Theme: Sáng (`light`) và Tối (`dark`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
