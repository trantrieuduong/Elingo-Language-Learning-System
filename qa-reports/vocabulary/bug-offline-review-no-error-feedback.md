---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Không hiển thị thông báo lỗi trên UI khi mất mạng lúc gửi đánh giá flashcard"
labels: bug
assignees: ""
---

## Mô tả

Khi người dùng bị mất kết nối mạng (Offline) và bấm nút đánh giá SRS trên màn hình học flashcard, request `POST /api/v1/flashcards/{cardId}/srs` thất bại nhưng giao diện không hiển thị bất kỳ thông báo lỗi nào cho người dùng.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Đăng nhập `qa0001` và mở màn hình học bộ `Essential Words for the TOEFL` (`http://localhost:5173/decks/toefl-essential`).
2. Bật chế độ Offline trong Chrome DevTools (Network throttling: Offline).
3. Lật thẻ hiện tại (`seller`, ID `2198`) và bấm nút `Dễ` (`grade: 2`).

## Hành vi hiện tại (Current Behavior)

- Request `POST http://localhost:8080/api/v1/flashcards/2198/srs` thất bại với lỗi `net::ERR_INTERNET_DISCONNECTED`.
- Thẻ không bị chuyển sang thẻ tiếp theo, tiến độ giữ nguyên (`7 / 529`), không cộng XP ảo (đúng về mặt dữ liệu).
- Tuy nhiên, trên giao diện không có bất kỳ Toast hoặc thông báo lỗi nào (chỉ ghi lỗi ở console), khiến người dùng tưởng nút bấm bị đơ hoặc không phản hồi.

## Hành vi mong đợi (Expected Behavior)

- Hiển thị thông báo lỗi rõ ràng trên UI (ví dụ: *"Không thể lưu kết quả học. Vui lòng kiểm tra kết nối mạng và thử lại."*) để người dùng biết thao tác chưa được ghi nhận.

## Screenshot

Không áp dụng (quan sát trên DOM `bodyAlerts: []` và Console).

## Mức độ ảnh hưởng (Impact)

- Ảnh hưởng đến mọi người học khi kết nối mạng chập chờn trên di động/wifi, gây hiểu nhầm ứng dụng bị treo.
- Mức độ: **Major**

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP), viewport `1440x900`
- Ngôn ngữ / Theme: `vi` / `Light`
- Tài khoản QA: `qa0001` (Free)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/decks/toefl-essential`
API lỗi: `POST http://localhost:8080/api/v1/flashcards/2198/srs` (`net::ERR_INTERNET_DISCONNECTED`)
