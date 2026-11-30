---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Nút Theo tháng xuống 2 dòng và thanh tab bị cắt nhẹ ở màn hình mobile 375px"
labels: bug
assignees: ""
---

## Mô tả

Trên màn hình di động `375x812` ở ngôn ngữ Tiếng Việt, nút **Theo tháng** trong nhóm bộ lọc Granularity (`Theo ngày | Theo tuần | Theo tháng`) bị xuống 2 dòng (`Theo` / `tháng`), làm lệch chiều cao nút so với hai nút cùng hàng. Ngoài ra, thanh chứa 4 tab (`Người dùng`, `Doanh thu`, `Học tập`, `Cộng đồng`) ở 375px làm tab cuối cùng (`Cộng đồng` / `Community`) bị cắt nhẹ chữ ở mép phải nếu chưa cuộn ngang.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin`.
2. Đặt viewport về `375x812`, ngôn ngữ Tiếng Việt (`vi`).
3. Quan sát nhóm nút `Theo ngày | Theo tuần | Theo tháng` trên thanh bộ lọc và thanh 4 tab bên dưới.

## Hành vi hiện tại (Current Behavior)

- Nút `Theo tháng` bị ngắt thành 2 dòng (`Theo` ở trên, `tháng` ở dưới) trong khi `Theo ngày` và `Theo tuần` nằm trên 1 dòng (ở tiếng Anh `Daily | Weekly | Monthly` không bị lỗi này).
- Tab cuối (`Cộng đồng` ở VI, `Community` ở EN) bị cắt một phần chữ ở mép phải khung nhìn 375px trước khi cuộn ngang thanh tab.

## Hành vi mong đợi (Expected Behavior)

- Ba nút trong nhóm Granularity có chiều cao đồng nhất, mỗi nút hiển thị trên 1 dòng (`white-space: nowrap` kết hợp cỡ chữ/padding phù hợp cho mobile 375px).
- Thanh tab thể hiện rõ dấu hiệu có thể cuộn ngang (ví dụ khoảng đệm/fade nhẹ) hoặc tự động cuộn để tab đang chọn luôn hiển thị trọn vẹn.

## Screenshot

![Nút Theo tháng xuống 2 dòng trên mobile 375px](screenshots/users-vi-light-375x812.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Ảnh hưởng thẩm mỹ của nhóm Segmented Control trên màn hình điện thoại nhỏ khi dùng Tiếng Việt.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 375x812
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
