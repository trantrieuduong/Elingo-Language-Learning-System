---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Hiển thị tiến độ học khi chưa đăng nhập và không quay lại đúng bộ từ sau khi đăng nhập"
labels: bug
assignees: ""
---

## Mô tả

Khi người dùng chưa đăng nhập truy cập trang danh sách bộ từ (`/decks`), các thẻ bộ từ vẫn hiển thị thanh tiến độ `0 / N (0%)`. Ngoài ra, khi bấm vào một bộ từ để học lúc chưa đăng nhập, sau khi hoàn tất đăng nhập hệ thống chuyển hướng về `/dashboard` (hiện đang là trang placeholder) thay vì quay lại đúng bộ từ người dùng vừa chọn.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trình duyệt ở trạng thái chưa đăng nhập tại `http://localhost:5173/decks`.
2. Quan sát các thẻ bộ từ trên trang 1 (ví dụ: `Vietnamese Lunar New Year Vocabulary`, `Essential Words for the TOEFL`).
3. Bấm vào thẻ bộ từ `Essential Words for the TOEFL`.
4. Ở trang `/login`, đăng nhập bằng tài khoản `qa0001` (`Abidsfai71@18`).

## Hành vi hiện tại (Current Behavior)

- Ở bước 2: Dù chưa đăng nhập, mọi thẻ bộ từ vẫn hiển thị dòng `Tiến độ 0 / 102 (0%)` hoặc `0 / 529 (0%)`.
- Ở bước 3: Trình duyệt điều hướng tới `/decks/toefl-essential` và gọi `GET /api/v1/decks/slug/toefl-essential/topics` (bị `403` 2 lần) trước khi chuyển sang `/login` (không có query `returnTo` trên URL, dù `history.state.previousPath` có lưu `/decks/toefl-essential`).
- Ở bước 4: Sau khi `POST /api/v1/auth/login` thành công, hệ thống điều hướng về `http://localhost:5173/dashboard` (hiển thị placeholder *"Dashboard - Tính năng đang được phát triển"*), không quay lại `/decks/toefl-essential`.

## Hành vi mong đợi (Expected Behavior)

- Khi chưa đăng nhập, ẩn thanh tiến độ học trên các thẻ bộ từ ở `/decks`.
- Khi bấm học một bộ từ lúc chưa đăng nhập, điều hướng sạch sang `/login` (không gọi API `/topics` gây lỗi 403), và sau khi đăng nhập thành công phải đưa người dùng quay lại đúng bộ từ đã chọn (`/decks/toefl-essential`).

## Screenshot

![Danh sách bộ từ hiển thị ở màn hình desktop](./screenshots/decks-vi-light-1440.png)

## Mức độ ảnh hưởng (Impact)

- Gây gián đoạn luồng học của người dùng mới/chưa đăng nhập (bị rơi vào trang `/dashboard` chưa hoàn thiện sau khi đăng nhập).
- Mức độ: **Major**

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP), viewport `1440x900`
- Ngôn ngữ / Theme: `vi` / `Light`
- Tài khoản QA: Chưa đăng nhập -> `qa0001` (Free)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/decks`, `http://localhost:5173/login`, `http://localhost:5173/dashboard`
API liên quan: `GET http://localhost:8080/api/v1/decks/slug/toefl-essential/topics` (`403`)
