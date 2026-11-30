---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Còn nhãn enum và thuật ngữ tiếng Anh chưa được bản địa hóa ở tab Học tập và Cộng đồng"
labels: bug
assignees: ""
---

## Mô tả

Ở chế độ ngôn ngữ Tiếng Việt (`vi`), một số nhãn phân loại trả về từ backend (enum) và tên kỹ năng ở tab **Học tập** và tab **Cộng đồng** vẫn hiển thị nguyên văn tiếng Anh/mã enum thô thay vì được dịch thông qua từ điển `admin` i18n.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `http://localhost:5173/admin` ở ngôn ngữ Tiếng Việt (`vi`), viewport 1440x900.
2. Chuyển sang tab **Học tập**, quan sát các thẻ KPI (`Chép chính tả & Nhại giọng`, `Đấu trường & Điểm danh`) và chú thích biểu đồ `Phân bổ hoạt động học tập theo nguồn`.
3. Chuyển sang tab **Cộng đồng**, quan sát 2 card **Phân loại kiểm duyệt AI** và **Báo cáo theo đối tượng**.

## Hành vi hiện tại (Current Behavior)

- Tab **Học tập** (ngôn ngữ `vi`): hiển thị `Dictation: 1 · Shadowing: 0`, `Battle: 1 · CheckIn: 8` (viết dính `CheckIn` ngay cả ở tiếng Anh), và legend biểu đồ `Flashcard`, `Dictation`, `Shadowing`, `Battle`, `Check-in`.
- Tab **Cộng đồng** (ngôn ngữ `vi` và `en`):
  - Card `Phân loại kiểm duyệt AI` hiển thị nguyên mã chữ thường `clean`, `offensive`, `hate`, `sexual`.
  - Card `Báo cáo theo đối tượng` hiển thị nguyên mã chữ in hoa `DECK`, `POST`.

## Hành vi mong đợi (Expected Behavior)

- Toàn bộ nhãn enum và tên kỹ năng cần được ánh xạ qua `useTranslation('admin')` sang tiếng Việt tự nhiên (ví dụ: `Sạch / An toàn`, `Xúc phạm`, `Thù ghét`, `Nhạy cảm`, `Bộ thẻ`, `Bài viết`, `Điểm danh`, `Đấu trường`...) và viết hoa/định dạng đẹp ở tiếng Anh (`Check-in`, `Deck`, `Post`...).

## Screenshot

![Nhãn enum thô clean, offensive, hate, sexual, DECK, POST ở tab Cộng đồng](screenshots/community-vi-light-1440x900.png)

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Làm lẫn ngôn ngữ Việt/Anh và lộ tên enum kỹ thuật trên giao diện quản trị.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Google Chrome (DevTools)
- Viewport: 1440x900
- Ngôn ngữ: Tiếng Việt (`vi`) và Tiếng Anh (`en`)
- Theme: Sáng (`light`)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/admin`
