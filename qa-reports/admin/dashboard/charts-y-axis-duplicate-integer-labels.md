---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Nhãn trục Y trên các biểu đồ bị lặp giá trị số nguyên khi giá trị lớn nhất nhỏ"
labels: bug
assignees: ""
---

## Mô tả

Các biểu đồ SVG (`Nhịp độ hoạt động hàng ngày (DAU)` ở tab Người dùng, `Phân bổ hoạt động học tập theo nguồn` ở tab Học tập, `Xu hướng tương tác` ở tab Cộng đồng) chia trục Y cố định thành 5 mốc và làm tròn thành số nguyên, dẫn đến hiện tượng lặp lại cùng một giá trị trên nhiều vạch trục Y khi giá trị max trong khoảng lọc nhỏ (max = 1, 2 hoặc 3).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin` (1440x900, Tiếng Việt, Theme sáng).
2. Ở tab **Người dùng** với bộ lọc `30 ngày qua` (DAU max = 2), quan sát trục Y của biểu đồ `Nhịp độ hoạt động hàng ngày (DAU)`. Sau đó đổi sang `7 ngày qua` (DAU max = 1).
3. Chuyển sang tab **Học tập** với bộ lọc `7 ngày qua` (max = 2).
4. Chuyển sang tab **Cộng đồng** với bộ lọc `30 ngày qua` (max = 3).

## Hành vi hiện tại (Current Behavior)

- Tab Người dùng (DAU max = 2): trục Y hiển thị `0, 1, 1, 2, 2`. Khi max = 1: trục Y hiển thị `0, 0, 1, 1, 1`.
- Tab Học tập (7 ngày qua, max = 2): trục Y hiển thị `0, 1, 1, 2, 2`.
- Tab Cộng đồng (30 ngày qua, max = 3): trục Y hiển thị `0, 1, 2, 2, 3`.

## Hành vi mong đợi (Expected Behavior)

- Trục Y chỉ hiển thị các mốc giá trị nguyên duy nhất không trùng lặp (ví dụ: `0, 1, 2` khi max = 2; `0, 1` khi max = 1; `0, 1, 2, 3` khi max = 3), hoặc điều chỉnh số lượng tick phù hợp với miền giá trị.

## Screenshot

![Trục Y biểu đồ DAU lặp số 0, 1, 1, 2, 2](screenshots/users-vi-light-1440x900.png)

![Trục Y biểu đồ Cộng đồng lặp số 0, 1, 2, 2, 3](screenshots/community-vi-light-1440x900.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Gây khó đọc và thiếu chuyên nghiệp khi nhìn thang đo của biểu đồ ở những khoảng thời gian có số liệu thấp.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
