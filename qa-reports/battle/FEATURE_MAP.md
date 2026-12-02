# Feature Map – Battle 1v1 (Production: `https://elingo.pro/battle`)

Ngày khảo sát: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`)

## 1. Routes FE thực tế
- `/battle`: Sảnh thi đấu (chọn chế độ `MULTIPLE_CHOICE` / `TYPING`, `Tìm trận`, `Tạo phòng`, `Vào phòng`, `Lịch sử đấu`).
  - Khi **chưa đăng nhập**: truy cập `/battle` tự động điều hướng về `/` (trang chủ, khác nhẹ so với kỳ vọng `/login`).
- `/battle/play/:matchId`: Màn thi đấu (đếm ngược 3s, 10 vòng, kết quả vòng, kết quả cuối trận).
  - Mở `/battle/play/:matchId` của trận đã kết thúc → tự chuyển về `/battle`.
- `/battle/history`: Lịch sử đấu + thẻ thống kê (`Total Matches`, `Wins`, `Losses`, `Draws`, `Win Rate`) + bộ lọc (`Result`, `Mode`, `Match Type`).
- `/battle/history/:matchId`: Chi tiết từng vòng của trận đấu.

## 2. WebSocket STOMP thực tế
- URL: `wss://api.elingo.pro/api/v1/ws` (lưu ý subdomain `api.elingo.pro`).
- Xác thực: header `Authorization: Bearer ***` trong frame `CONNECT` (không lộ token trên URL).
- Heartbeat: client `10000,10000`, server `0,0`.
- `SUBSCRIBE` mặc định sau đăng nhập (giữ nguyên toàn phiên):
  - `sub-0`: `/user/queue/xp-event`
  - `sub-1`: `/user/queue/errors`
  - `sub-2`: `/user/queue/notifications`
- `SUBSCRIBE` khi vào `/battle`:
  - `sub-3`: `/user/queue/battle`
  - Gửi ngay `SEND /app/battle/active-match` → nhận `{ "event": "active-match", "data": { "matchId": null, "status": "NONE" } }`.
- Thứ tự frame đo thực tế (trận 316 `TYPING`/`ROOM`, 317 `MULTIPLE_CHOICE`/`RANDOM`, 318 `FORFEIT`):
  - Tạo phòng: `SEND /app/battle/room/create` → `room:created` `{ roomCode, mode }`.
  - Vào phòng: `SEND /app/battle/room/join` `{ roomCode }` → cả hai nhận `match:found` → đếm ngược ~3s → `match:question` (không có `correctAnswer`).
  - Trả lời: `SEND /app/battle/answer` → đối thủ nhận `match:opponent-answered` → khi cả hai trả lời hoặc hết 15s: `match:round-result` → nghỉ ~2,5s → vòng kế tiếp → sau vòng 10: `match:finished`.
  - Hết hạn hàng đợi: `queue:joined` → `queue:timeout` sau đúng **60,001 ms**.
  - Mất kết nối giữa trận: đối thủ nhận `match:opponent-disconnected` (`graceMs: 15000`) → quá 15s nhận `match:finished` (`reason: "FORFEIT"`).

## 3. REST API thực tế (`/api/v1`)
- `GET /battles/stats` → `{ totalMatches, wins, losses, draws, winRate }`
- `GET /battles/history?page=1&size=10[&result=...&mode=...&matchType=...]`
- `GET /battles/{matchId}` (người ngoài nhận `403/404` `BATTLE_PARTICIPANT_NOT_FOUND`).
