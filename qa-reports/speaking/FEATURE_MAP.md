# Feature Map – Speaking Rooms (Production: `https://elingo.pro/speaking`)

Ngày khảo sát: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`, WebSocket `wss://api.elingo.pro/api/v1/ws`)

## 1. Routes FE thực tế
- `/speaking`: Sảnh phòng nói (`SpeakingLobbyPage`) — yêu cầu đăng nhập (chưa đăng nhập chuyển về `/login`).
- `/speaking/room/:roomCode`: Phòng luyện nói (`SpeakingRoomPage`, số ít `room`, `roomCode` gồm 6 ký tự).
- `/speaking/history`: Lịch sử luyện nói (`SpeakingHistoryPage`).

## 2. REST API thực tế (`/api/v1`)
- `GET /speaking-rooms?page=1&size=10[&keyword=...&maxParticipants=...]` (chưa đăng nhập trả `403`).
- `GET /speaking-rooms/ice-config` → `{ iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }], ttlSeconds: 0 }` (STUN-only, không có TURN; chưa đăng nhập trả `403`).
- `GET /speaking-rooms/history?page=1&size=10[&keyword=...&maxParticipants=...]` (chưa đăng nhập trả `403`).
- `GET /speaking-rooms/history/summary` → `{ totalSeconds, roomCount, sessionCount }` (chưa đăng nhập trả `403`).
- `GET /speaking-rooms/{roomCode}/bans` (chưa đăng nhập trả `403`).

## 3. WebSocket STOMP thực tế
- URL: `wss://api.elingo.pro/api/v1/ws` (xác thực qua header `Authorization: Bearer ***` trong frame `CONNECT`).
- `SUBSCRIBE` khi vào `/speaking`: `sub-3` → `/user/queue/speaking`.
- Gửi khi vào sảnh: `SEND /app/speaking/active-room` `{}` → nhận `{"event":"room:active","data":{"roomCode":null}}`.

## 4. `CreateRoomModal` & Sức chứa
- `Chủ đề (tùy chọn)` (không bắt buộc, tối đa 255 ký tự).
- `Số người tối đa`: `2`, `3`, `4` (mặc định `4`).
- `Phòng riêng tư`: công tắc `role="switch"`.
- Quyền micro trên trình duyệt kiểm thử: `getUserMedia({ audio: true })` hoạt động (`granted:1`).
