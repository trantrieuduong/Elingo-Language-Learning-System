---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Biểu đồ tab Học tập bị chồng lấn nhãn trục X và thiếu tooltip khi di chuột"
labels: bug
assignees: ""
---

## Mô tả

Biểu đồ cột chồng `Phân bổ hoạt động học tập theo nguồn` tại tab **Học tập** gặp hai vấn đề: (1) hai nhãn ngày cuối cùng trên trục X (`11-27` và `11-28`) bị đè lên nhau khi xem khoảng 30 ngày theo ngày; (2) khi di chuột lên các cột dữ liệu không hiển thị tooltip chi tiết như các biểu đồ ở tab Doanh thu và Cộng đồng.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin` (1440x900, Tiếng Việt, Theme sáng).
2. Chuyển sang tab **Học tập**, giữ bộ lọc mặc định `30 ngày qua` (`2026-10-30` đến `2026-11-28`), `Theo ngày`.
3. Quan sát 2 nhãn ngày ở góc dưới bên phải của trục X biểu đồ `Phân bổ hoạt động học tập theo nguồn`.
4. Di chuột qua các cột (ví dụ cột ngày `2026-11-11` có tổng `24`) để kiểm tra tooltip.

## Hành vi hiện tại (Current Behavior)

- Nhãn `11-27` (`left: 916, right: 942`) và nhãn `11-28` (`left: 936, right: 963`) chồng lấn lên nhau 6px, hiển thị dính chữ thành `11-271-28`.
- Không có tooltip xuất hiện khi di chuột lên các cột của biểu đồ cột chồng, nên quản trị viên không thể xem giá trị chi tiết của từng nguồn học (`Flashcard`, `Dictation`, `Shadowing`, `Battle`, `Check-in`) theo từng ngày.

## Hành vi mong đợi (Expected Behavior)

- Các nhãn trên trục X phải có khoảng cách hợp lý (ẩn bớt nhãn kề cận nếu quá sát), không bị chồng chữ.
- Di chuột lên cột biểu đồ hiển thị tooltip nêu rõ ngày và số liệu chi tiết từng nguồn học (tương tự biểu đồ ở tab Doanh thu và Cộng đồng).

## Screenshot

![Chồng nhãn trục X 11-27 và 11-28 trên biểu đồ tab Học tập](screenshots/learning-vi-light-1440x900.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Làm giảm khả năng đọc ngày ở cuối kỳ và khiến người dùng không thể tra cứu số liệu chi tiết từng ngày trên biểu đồ cột chồng.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
Endpoint liên quan: `GET /api/v1/admin/stats/learning/activity`
