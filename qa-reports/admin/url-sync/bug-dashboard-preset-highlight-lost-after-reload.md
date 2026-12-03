---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Bảng điều khiển (/admin) mất trạng thái tô sáng nút preset ngày (Last 7 days / 90 days) sau khi F5 reload"
labels: bug
assignees: ""
---

## Mô tả

Tại trang Bảng điều khiển (`/admin`), khi chọn nút preset `Last 7 days` (hoặc `Last 90 days`), URL lưu dạng ngày tuyệt đối (ví dụ `?from=2026-11-26`). Khi bấm reload (F5), giá trị trong 2 ô ngày `From`/`To` và dữ liệu API vẫn khôi phục đúng 7 ngày, nhưng nút preset trên giao diện lại tô sáng nhầm về nút mặc định `Last 30 days`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin`.
2. Bấm nút preset `Last 7 days` (nút `Last 7 days` được tô sáng, URL thành `/admin?from=2026-11-26`).
3. Bấm F5 (reload trang).
4. Quan sát nút preset đang được tô sáng trên giao diện.

## Hành vi hiện tại (Current Behavior)

- **URL:** `/admin?from=2026-11-26` (giữ đúng).
- **UI:** Hai ô ngày hiển thị đúng `2026-11-26` → `2026-12-02`, nhưng nút `Last 30 days` lại có class active (`_activePreset`) thay vì `Last 7 days`.
- **Request API:** Gọi đúng khoảng ngày `from=2026-11-26&to=2026-12-02`.

## Hành vi mong đợi (Expected Behavior)

- **Kỳ vọng:** Sau khi reload hoặc mở link `/admin?from=2026-11-26`, nếu khoảng `from`–`to` khớp với một preset (7 ngày / 30 ngày / 90 ngày tính đến hôm nay) thì nút preset tương ứng phải được tô sáng đúng (hoặc không tô sáng nhầm `Last 30 days`).

## Screenshot

![Sau F5 tại /admin?from=2026-11-26 nút Last 30 days bị tô sáng nhầm](./screenshots/dashboard-f2-preset-highlight-lost.png)

## Mức độ ảnh hưởng (Impact)

- **Mức độ:** Minor
- Gây hiểu nhầm về mặt hiển thị cho admin khi mở lại link thống kê 7 ngày hoặc 90 ngày (số liệu là 7 ngày nhưng nút active lại báo 30 ngày).

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (qua Chrome DevTools MCP), viewport `1280x800`
- Môi trường: Dev server (`http://localhost:5173`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin?from=2026-11-26`
