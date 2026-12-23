# Tổng hợp Kết quả Kiểm thử Speaking Rooms (Production: `https://elingo.pro/speaking`)

Ngày kiểm thử: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, WebSocket `wss://api.elingo.pro/api/v1/ws`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP (`getUserMedia` granted)  
Tài khoản sử dụng: A (`phien0689@...`, `userId: 5`), B (`vanh6730@...`, `userId: 10`), C (`gameronline314@...`, `userId: 548`) — tất cả phòng test (`V4XHW3`, `UDHLTK`) đã được đóng gọn sau kiểm thử.

---

## 1. Bảng tổng hợp Test Case

| ID | Nhóm chức năng | Kịch bản kiểm thử | Kết quả | Ghi chú |
|---|---|---|---|---|
| SPE-01 | Khám phá & API | Khám phá route (`/speaking`, `/speaking/room/:roomCode`, `/speaking/history`), STOMP `/user/queue/speaking`, `GET /speaking-rooms/ice-config` | Pass | STUN-only (`stun.l.google.com:19302`) |
| SPE-02 | Sảnh & Guard | Truy cập `/speaking` khi chưa đăng nhập | Pass | Tự động redirect về `/login` |
| SPE-03 | Sảnh | Hiển thị danh sách phòng mở (`RoomCard`), tìm kiếm có debounce và lọc sức chứa (`2/3/4`) | Pass | Gọi API đúng tham số `keyword` & `maxParticipants` |
| SPE-04 | Sảnh | Bấm nút làm mới danh sách phòng | Pass | Tải lại danh sách phòng mới nhất |
| SPE-05 | Sảnh | Vào phòng bằng mã: nhập mã chứa ký tự cấm (`0O1IAB`) và mã không tồn tại (`ZZZZZZ`) | Pass | `0O1IAB` chặn phía client; `ZZZZZZ` báo phòng không tồn tại |
| SPE-06 | Sảnh / Banner phòng | Rời phòng bằng liên kết SPA sang trang khác rồi về `/speaking` trong thời gian chờ 20s | Fail | Không hiện banner `"Quay lại phòng"` và không khóa nút `Tạo phòng` |
| SPE-07 | Tạo phòng | Mở `CreateRoomModal`, kiểm tra giới hạn chủ đề (max 255), sức chứa (`2/3/4`, mặc định `4`), công tắc phòng riêng tư | Pass | Validate và hiển thị đúng mặc định |
| SPE-08 | Tạo phòng | Đóng `CreateRoomModal` bằng `Escape` và kiểm tra reset dữ liệu, escape XSS ở chủ đề | Pass | Đóng và reset form, XSS render dạng text |
| SPE-09 | Trong phòng | Hiển thị `PeerTile`, avatar chữ cái đầu, bật/tắt mic đồng bộ giữa các thành viên | Pass | Trạng thái mic cập nhật realtime |
| SPE-10 | Trong phòng | Chat trong phòng: giới hạn max 500 ký tự, escape XSS, unread badge `2` → `0` khi mở panel chat | Pass | Không thực thi XSS, badge đếm đúng |
| SPE-11 | Trong phòng | Phòng đạt sức chứa tối đa (2/2) → thành viên thứ 3 (C) thử vào | Pass | Chặn C với thông báo `"Phòng đã đầy"` |
| SPE-12 | Trong phòng (`RoomClock`) | Thành viên nhấn `F5` tải lại trang khi phòng đang mở (`UDHLTK`) | Fail | `RoomClock` nhảy về `0:00` (`1:06` ở B vs `0:09` ở C) |
| SPE-13 | Quyền Host | Guest thử gọi API `GET /speaking-rooms/{roomCode}/bans` | Pass | Server trả `403 SPEAKING_NOT_HOST` |
| SPE-14 | Quyền Host | Host tắt mic (mute) thành viên Guest | Pass | Mic Guest bị tắt và đồng bộ UI |
| SPE-15 | Quyền Host | Host Kick/Ban thành viên → kiểm tra `Danh sách người bị chặn (1)` và chặn vào lại | Pass | Thành viên bị đuổi và không vào lại được |
| SPE-16 | Quyền Host | Host bỏ chặn (`Cho vào lại`) → thành viên vào lại phòng thành công | Pass | Vào lại bình thường |
| SPE-17 | Quyền Host | Host chuyển quyền Host cho thành viên khác và kiểm tra `SummaryModal` | Pass | Quyền Host chuyển sang người mới, tổng kết phiên hiển thị đúng |
| SPE-18 | Quyền Host | Host kết thúc/đóng phòng | Pass | Phòng đóng, các thành viên nhận thông báo và rời phòng |
| SPE-19 | Lịch sử (`/speaking/history`) | Xem thẻ tổng kết (`18:15`, `5 phòng`, `6 lượt`), escape XSS tiêu đề phòng | Pass | Khớp dữ liệu `/speaking-rooms/history/summary` |
| SPE-20 | Lịch sử (`/speaking/history`) | Lọc lịch sử theo sức chứa và kiểm tra nút `Vào lại` khi `Phòng đã đóng` | Pass | Nút `Vào lại` bị khóa khi phòng đã đóng |
| SPE-21 | WebRTC | Khởi tạo WebRTC P2P (`OFFER`/`ANSWER`/`ICE`) qua STOMP signaling | Pass | Kết nối P2P thành công |
| SPE-22 | WebRTC | Kiểm tra thẻ `<audio>` gắn stream (`hasSrcObject: true`, `paused: false`) | Pass | Âm thanh phát được |
| SPE-23 | Phòng 3 người (`V4XHW3`) | 3 người A–B–C cùng vào phòng (`Participants (3)`, `Connected`), 2 `<audio>` tracks trên B | Pass | Kết nối đủ 3 người ổn định |
| SPE-24 | Phòng 3 người (`V4XHW3`) | Host kick B trong phòng 3 người → kiểm tra kết nối A–C còn lại, chuyển Host cho B | Pass | Kick B không làm gián đoạn kết nối A–C |
| SPE-25 | Phòng riêng tư (`UDHLTK`) | Tạo phòng riêng tư → kiểm tra ẩn khỏi sảnh & `GET /speaking-rooms` → vào bằng mã | Pass | Ẩn hoàn toàn khỏi danh sách công khai, vào bằng mã thành công |
| SPE-26 | Khôi phục & Mất mạng | Thành viên F5 tại phòng `UDHLTK` → tự khôi phục phòng; đóng tab chờ ~20s → `peer:left` | Pass | Khôi phục được phòng; sau ~20s đóng tab phát `peer:left` |
| SPE-27 | Bảo mật & API | Chưa đăng nhập gọi 5 endpoint Speaking (`/speaking-rooms`, `ice-config`, `history`, `summary`, `bans`) | Pass | Cả 5 endpoint đều trả `403` |
| SPE-28 | Bảo mật & API | Gửi tham số bất thường (`page=0/-1/abc`, `size=0/1000`, `maxParticipants=1/5`, `keyword>100`) & XSS | Pass | Không trả `500`, xử lý/chặn hợp lý |
| SPE-29 | Đa ngôn ngữ (`vi`/`en`) | Chuyển đổi `vi` ↔ `en` trên Sảnh, Phòng, Lịch sử, Modal | Pass | Không lộ i18n key |
| SPE-30 | Theme & Responsive | Kiểm tra Light ↔ Dark mode (F5 giữ theme) và `375x812` (`hasHorizontalOverflow: false`) | Pass | Không tràn ngang, giữ theme |
| SPE-31 | Accessibility | Kiểm tra `role=switch`, `radiogroup`, `aria-label` | Pass | Thuộc tính A11y đúng |
| SPE-32 | Kỹ thuật (Console/Network) | Kiểm tra Console & Network trong suốt quá trình kiểm thử | Pass | Không lỗi JS đỏ, không cảnh báo React `key`/`setState`, không 5xx |

**Tổng kết:** 32 test case đã thực thi (**29 Pass / 3 Fail** *(2 issue)*), còn 10 kịch bản cần điều kiện đặc biệt ở Mục 4 chưa test được.

---

## 2. Bảng tổng hợp các vấn đề phát hiện (Test Case Fail)

| Mã TC | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| SPE-12 | Phòng nói / `RoomClock` | `RoomClock` nhảy về `0:00` khi thành viên `F5` tải lại trang (`1:06` ở B vs `0:09` ở C) | Trung bình | Mở | [room-clock-reset-khi-f5.md](./room-clock-reset-khi-f5.md) |
| SPE-06 | Sảnh / Banner phòng | Rời phòng bằng liên kết SPA sang `/speaking` trong thời gian chờ 20s không hiện banner `"Quay lại phòng"` và không khóa nút `Tạo phòng` | Trung bình | Mở | [banner-quay-lai-phong-khong-hien-o-sanh.md](./banner-quay-lai-phong-khong-hien-o-sanh.md) |

---

## 3. WebSocket Logs & Screenshots đã lưu
- WS Log (`V4XHW3` & `UDHLTK`, gồm `room:active`, `signal`, `peer:disconnected`, `peer:left`): [speaking-rooms-V4XHW3-UDHLTK.log](./ws-logs/speaking-rooms-V4XHW3-UDHLTK.log)
- Screenshots:
  - [sanh-vi-light-1440x900.png](./screenshots/sanh-vi-light-1440x900.png)
  - [sanh-mobile-vi-dark-375x812.png](./screenshots/sanh-mobile-vi-dark-375x812.png)

---

## 4. Cần xác nhận / Chưa test được trên Production
1. **Phòng 4 người**: Chỉ có 3 tài khoản test (A, B, C) nên chưa thể kiểm tra thực tế phòng đủ 4 người.
2. **Phân trang >10 phòng ở Sảnh & Lịch sử**: Hiện tại trên production sảnh chưa có >10 phòng mở và lịch sử tài khoản A có 5 phòng.
3. **Các kịch bản cần điều kiện đặc biệt**: Mất kết nối Host 5 phút / rút quyền mic giữa chừng / 2 người vào chỗ cuối cùng mili-giây / 2 mạng NAT khác nhau (STUN-only) / treo phòng 10–15 phút.
