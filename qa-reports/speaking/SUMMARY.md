# Tổng hợp Kết quả Kiểm thử Speaking Rooms (Production: `https://elingo.pro/speaking`)

Ngày kiểm thử: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, WebSocket `wss://api.elingo.pro/api/v1/ws`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP (`getUserMedia` granted)  
Tài khoản sử dụng: A (`phien0689@...`, `userId: 5`), B (`vanh6730@...`, `userId: 10`), C (`gameronline314@...`, `userId: 548`) — tất cả phòng test (`V4XHW3`, `UDHLTK`) đã được đóng gọn sau kiểm thử.

---

## 1. Bảng tổng hợp các vấn đề phát hiện

| Mã | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| SPK-01 | Phòng nói / `RoomClock` | `RoomClock` nhảy về `0:00` khi thành viên `F5` tải lại trang (`1:06` ở B vs `0:09` ở C) | Trung bình | Mở | [room-clock-reset-khi-f5.md](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/speaking/room-clock-reset-khi-f5.md) |
| SPK-02 | Sảnh / Banner trận dở | Rời phòng bằng liên kết SPA sang `/speaking` trong thời gian chờ 20s không hiện banner `"Quay lại phòng"` và không khóa nút `Tạo phòng` | Trung bình | Mở | [banner-quay-lai-phong-khong-hien-o-sanh.md](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/speaking/banner-quay-lai-phong-khong-hien-o-sanh.md) |

---

## 2. Thống kê theo từng Phần (A → O)

| Phần | Nội dung | Đã chạy | Đạt | Lỗi / Khác thiết kế | Chưa test được |
|---|---|---|---|---|---|
| Bước 0 | Khám phá route `/speaking`, `/speaking/room/:roomCode`, `/speaking/history`, STOMP, `ice-config` (STUN-only) | 1 | 1 | 0 | 0 |
| Phần A | Sảnh `/speaking`, bảo vệ route, `RoomCard`, tìm kiếm debounce, lọc sức chứa, làm mới, vào bằng mã (`0O1IAB` chặn client, `ZZZZZZ` báo không tồn tại) | 9 | 8 | 1 (`SPK-02`) | 1 *(phân trang >10 phòng do production chưa có >10 phòng mở)* |
| Phần B | `CreateRoomModal` (chủ đề max 255, sức chứa 2/3/4 mặc định 4, phòng riêng tư, `Escape` đóng & reset, escape XSS) | 4 | 4 | 0 | 0 |
| Phần C | Trong phòng (`V4XHW3`, `UDHLTK`): `PeerTile`, mic toggle đồng bộ, chat max 500 & escape XSS, unread badge `2` → `0`, phòng đầy 2/2 chặn C (`"Phòng đã đầy"`) | 6 | 5 | 1 (`SPK-01`) | 1 *(rút/từ chối quyền mic giữa chừng)* |
| Phần D | Quyền Host: Guest gọi `/bans` → `403 SPEAKING_NOT_HOST`; Host tắt mic Guest; Kick/Ban (`Danh sách người bị chặn (1)`) & chặn vào lại; Bỏ chặn (`Cho vào lại`) & vào lại thành công; Chuyển Host & `SummaryModal`; Kết thúc phòng | 7 | 7 | 0 | 0 |
| Phần E | Lịch sử `/speaking/history`: thẻ tổng kết (`18:15`, `5 phòng`, `6 lượt`), escape XSS, nút `Vào lại` khóa khi `Phòng đã đóng`, `2 lượt`, lọc sức chứa | 5 | 5 | 0 | 1 *(phân trang >10 dòng)* |
| Phần F | Đa ngôn ngữ `vi`/`en`, Theme sáng/tối (F5 giữ theme), Responsive `375x812` (`hasHorizontalOverflow: false`), A11y (`role=switch`, `radiogroup`, `aria-label`) | 3 | 3 | 0 | 0 |
| Phần G | Độ ổn định & Console: không lỗi JS đỏ, không cảnh báo React `key`/`setState`, không 5xx | 2 | 2 | 0 | 1 *(treo phòng liên tục 10–15 phút)* |
| Phần H | F5 khôi phục phòng (`UDHLTK`), rời SPA sang `/speaking`, đóng tab chờ đúng ~20s → `peer:left` | 4 | 2 | 2 (`SPK-01`, `SPK-02`) | 2 *(Host Offline 30–60s / cả 2 cùng mất mạng)* |
| Phần I | WebRTC: `ice-config` STUN-only (`stun.l.google.com:19302`), `OFFER`/`ANSWER`/`ICE` STOMP signaling, `<audio>` `hasSrcObject: true`, `paused: false` | 4 | 4 | 0 | 1 *(đo `chrome://webrtc-internals` `packetsReceived` khi 2 mạng NAT khác nhau)* |
| Phần J | Phòng 3 người A–B–C (`V4XHW3`): `Participants (3)` `Connected`, 2 `<audio>` tracks trên B, kick B không ảnh hưởng A–C, chuyển Host cho B | 7 | 7 | 0 | 1 *(phòng 4 người — chỉ có 3 tài khoản test)* |
| Phần K | Phòng riêng tư (`UDHLTK`): ẩn khỏi sảnh & `GET /speaking-rooms`, vào bằng mã thành công | 4 | 4 | 0 | 0 |
| Phần L | Bảo mật & API: chưa đăng nhập gọi 5 endpoint đều trả `403`; Guest gọi `/bans` → `403`; tham số bất thường (`page=0/-1/abc`, `size=0/1000`, `maxParticipants=1/5`, `keyword>100`), XSS | 5 | 5 | 0 | 0 |
| Phần M | Đồng thời / Race (một phần: C vào phòng đầy 2/2 sau B/C, kick & rejoin) | 2 | 2 | 0 | 2 *(2 người bấm vào chỗ cuối cùng mili-giây, 2 tab cùng user)* |
| Phần N | Giới hạn đầu vào (chủ đề 255, chat 500, keyword 100) | 2 | 2 | 0 | 1 *(tab nền ≥ 5 phút / khóa màn hình)* |
| Phần O | Trải nghiệm: loading, empty state, toast, đồng hồ, avatar chữ cái đầu | 4 | 4 | 0 | 0 |
| **Tổng** | | **69** | **65** | **4** *(2 issue)* | **10** |

---

## 3. WebSocket Logs & Screenshots đã lưu
- WS Log (`V4XHW3` & `UDHLTK`, gồm `room:active`, `signal`, `peer:disconnected`, `peer:left`): [speaking-rooms-V4XHW3-UDHLTK.log](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/speaking/ws-logs/speaking-rooms-V4XHW3-UDHLTK.log)
- Screenshots:
  - [sanh-vi-light-1440x900.png](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/speaking/screenshots/sanh-vi-light-1440x900.png)
  - [sanh-mobile-vi-dark-375x812.png](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/speaking/screenshots/sanh-mobile-vi-dark-375x812.png)

---

## 4. Cần xác nhận / Chưa test được trên Production
1. **Phòng 4 người**: Chỉ có 3 tài khoản test (A, B, C) nên chưa thể kiểm tra thực tế phòng đủ 4 người.
2. **Phân trang >10 phòng ở Sảnh & Lịch sử**: Hiện tại trên production sảnh chưa có >10 phòng mở và lịch sử tài khoản A có 5 phòng.
3. **Các kịch bản cần điều kiện đặc biệt**: Mất kết nối Host 5 phút / rút quyền mic giữa chừng / 2 người vào chỗ cuối cùng mili-giây / 2 mạng NAT khác nhau (STUN-only) / treo phòng 10–15 phút.
