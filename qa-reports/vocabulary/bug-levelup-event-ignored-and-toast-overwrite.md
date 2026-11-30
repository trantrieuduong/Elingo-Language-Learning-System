---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Sự kiện level:up qua WebSocket bị bỏ qua trên UI và Toast XP bị ghi đè khi học nhanh"
labels: bug
assignees: ""
---

## Mô tả

Khi người dùng đạt đủ XP để lên cấp, backend đã đẩy sự kiện `level:up` qua WebSocket STOMP (`/user/queue/xp-event`), nhưng frontend bỏ qua hoàn toàn sự kiện này nên không có thông báo lên cấp hiển thị realtime. Đồng thời, khi đánh giá liên tiếp nhiều thẻ nhanh, Toast `+2 XP` bị ghi đè liên tục vì không có hàng đợi (queue).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Đăng nhập tài khoản `qa0001` (đang có `17 XP`, ngưỡng lên Cấp 2 là `45 XP`).
2. Vào học bộ `Essential Words for the TOEFL` tại `http://localhost:5173/decks/toefl-essential`.
3. Đánh giá liên tiếp 14 thẻ nhanh (mỗi thẻ `+2 XP`, tổng `45 XP`).
4. Quan sát frame WebSocket trên `/user/queue/xp-event` và các Toast xuất hiện trên DOM qua `MutationObserver`.

## Hành vi hiện tại (Current Behavior)

- Frame nhận được qua WebSocket: 14 frame `xp:gained` (`+2 XP`) và 1 frame `level:up`:
  `{"event":"level:up","data":{"newLevel":2,"title":"Beginner","unlockedAt":"2026-11-28T17:26:50.1141165"}}`
- UI không hiển thị bất kỳ Toast hay modal chúc mừng lên Cấp 2 (`Beginner`) nào.
- Trong 14 lần nhận `xp:gained` liên tiếp, Toast `+2 XP` chỉ xuất hiện 2 lần trên DOM do state `toastMessage` trong `XpContext.jsx` lưu 1 chuỗi duy nhất (chuỗi giống nhau bị ghi đè, không xếp hàng), thiếu `aria-live` và không đóng được bằng bàn phím.
- Trên `/gamification` sau đó xác nhận tài khoản đã lên `Beginner (Cấp 2)` với `45 XP`.

## Hành vi mong đợi (Expected Behavior)

- Khi nhận frame `level:up`, UI hiển thị thông báo/toast chúc mừng lên cấp kèm tên cấp độ mới (`Beginner - Cấp 2`).
- Khi nhiều sự kiện XP/thông báo đến liên tiếp, các Toast phải được xếp hàng gọn gàng, có `aria-live`, tự tắt và đóng được bằng bàn phím.

## Screenshot

Không áp dụng (quan sát trực tiếp qua WebSocket log và `MutationObserver`).

## Mức độ ảnh hưởng (Impact)

- Người dùng bỏ lỡ phản hồi lên cấp realtime trong lúc học, giảm trải nghiệm gamification.
- Mức độ: **Major**

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP), viewport `1440x900`
- Ngôn ngữ / Theme: `vi` / `Light`
- Tài khoản QA: `qa0001` (Free)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/decks/toefl-essential`
WebSocket Log: `./ws-logs/part-d-levelup-14cards.log`
Frame liên quan: `{"event":"level:up","data":{"newLevel":2,"title":"Beginner","unlockedAt":"2026-11-28T17:26:50.1141165"}}`
