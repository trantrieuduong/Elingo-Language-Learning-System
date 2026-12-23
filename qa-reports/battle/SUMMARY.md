# Tổng hợp Kết quả Kiểm thử Battle 1v1 (Production: `https://elingo.pro/battle`)

Ngày kiểm thử: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, WebSocket `wss://api.elingo.pro/api/v1/ws`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP  
Tài khoản sử dụng: A (`phien0689@...`, `userId: 5`), B (`vanh6730@...`, `userId: 10`), C (`gameronline314@...`)

---

## 1. Bảng tổng hợp Test Case

| ID | Nhóm chức năng | Kịch bản kiểm thử | Kết quả | Ghi chú |
|---|---|---|---|---|
| BAT-01 | Khám phá & WS | Khám phá route (`/battle`, `/battle/play/:matchId`, `/battle/history`, `/battle/history/:matchId`), STOMP `wss://api.elingo.pro/api/v1/ws`, `SUBSCRIBE /user/queue/battle` | Pass | Kết nối thành công, `active-match` trả về `NONE` |
| BAT-02 | Sảnh & Guard | Truy cập `/battle` khi chưa đăng nhập | Pass (Khác thiết kế nhẹ) | Tự động chuyển về `/` |
| BAT-03 | Sảnh & Ghép trận | Chọn chế độ `MULTIPLE_CHOICE` / `TYPING` tại sảnh | Pass | Chuyển đổi chế độ hiển thị đúng |
| BAT-04 | Sảnh & Ghép trận | Bấm `Tìm trận` (`queue:joined`) và bấm `Hủy` tìm trận | Pass | Hủy hàng đợi thành công, mở lại nút sảnh |
| BAT-05 | Sảnh & Ghép trận | Hai tài khoản tìm trận ở 2 chế độ khác nhau (`MULTIPLE_CHOICE` vs `TYPING`) | Pass | Không ghép nhầm khác chế độ |
| BAT-06 | Sảnh & Ghép trận | Để hàng đợi tìm trận hết thời gian chờ (`queue:timeout`) | Pass | Server trả `queue:timeout` sau đúng `60.001ms` |
| BAT-07 | Sảnh & Ghép trận | Bấm `Tìm trận` liên tiếp (idempotent) | Pass | Không tạo trùng yêu cầu ghép trận |
| BAT-08 | Sảnh & Ghép trận | Mở 2 tab cùng tài khoản khi tìm trận | Pass | Đồng bộ trạng thái tìm trận, không lỗi |
| BAT-09 | Sảnh & Ghép trận | Đóng tab đang tìm trận (kiểm tra không để lại bóng ma hàng đợi) | Pass | Không bị ghép trận ảo |
| BAT-10 | Sảnh / Banner trận dở | Rời trận sang `/leaderboard` rồi quay lại `/battle` | Pass | Hiện banner `"You have an active match"` và khóa nút sảnh |
| BAT-11 | Sảnh / Banner trận dở | Đang trong trận (`/battle/play/:matchId`) bấm trực tiếp Header về `/battle` | Fail | Không hiện banner `"You have an active match"` để quay lại trận |
| BAT-12 | Phòng riêng | Tạo phòng riêng nhận mã 6 ký tự (không chứa `0 O 1 I`) | Pass | `room:created` trả mã 6 ký tự hợp lệ |
| BAT-13 | Phòng riêng | Bấm sao chép mã phòng (`Copied`) | Pass | Copy thành công và hiện trạng thái `Copied` |
| BAT-14 | Phòng riêng | Nhập mã phòng chữ thường -> kiểm tra tự động viết hoa | Pass | Tự động chuẩn hóa chữ hoa |
| BAT-15 | Phòng riêng | Validation mã phòng: để trống / `< 6` ký tự / mã không tồn tại | Pass | Chặn client khi rỗng/`<6` ký tự; mã sai báo không tìm thấy |
| BAT-16 | Phòng riêng | Chủ phòng bấm hủy phòng riêng khi chưa bắt đầu | Pass | Phòng đóng, trở về trạng thái rảnh |
| BAT-17 | Phòng riêng | Tài khoản thứ 3 (C) thử vào phòng đang có trận bắt đầu | Pass | Bị chặn không cho vào phòng đã bắt đầu |
| BAT-18 | Phòng riêng | Hoàn thành trận `ROOM` (#316) và kiểm tra XP | Pass | Trận `ROOM` không cộng XP (`0 XP`) |
| BAT-19 | Trong trận (`MULTIPLE_CHOICE` & `TYPING`) | Đếm ngược ~3 giây trước câu hỏi đầu (`match:found` → `match:question`) | Pass | Không lộ `correctAnswer` trong payload `match:question` |
| BAT-20 | Trong trận (`MULTIPLE_CHOICE`) | Đồng bộ 4 phương án trả lời và chọn đáp án trên trận `RANDOM` #317 | Pass | Hai bên thấy câu hỏi và phương án đồng bộ |
| BAT-21 | Trong trận (`TYPING`) | Hiển thị gợi ý `firstChar` & `answerPattern` ở trận #316 (`TYPING`/`ROOM`) | Pass | Hiển thị đúng gợi ý theo từng từ |
| BAT-22 | Trong trận (`TYPING`) | Chuẩn hóa hoa/thường/khoảng trắng và escape chuỗi XSS khi gõ đáp án | Pass | Chấm đúng không phân biệt hoa/thường, không thực thi XSS |
| BAT-23 | Trong trận | Hiển thị chip `Answered` khi đối thủ trả lời (`match:opponent-answered`) và kết thúc sớm vòng khi cả 2 trả lời | Pass | Không cần chờ hết 15 giây |
| BAT-24 | Trong trận | Kiểm tra công thức tính điểm vòng (`+113` vs `+105`) | Pass | Điểm tích lũy khớp tốc độ và độ chính xác |
| BAT-25 | Trong trận | Màn hình kết quả sau vòng 10 và bấm `Play Again` | Pass | Hiển thị kết quả chung cuộc, `Play Again` quay lại luồng tìm trận |
| BAT-26 | Mất kết nối & Khôi phục | F5 giữa trận #316 (`TYPING`/`ROOM`) | Pass | Tự khôi phục đúng vòng đang thi đấu |
| BAT-27 | Mất kết nối & Khôi phục | Đối thủ A rời/F5 → B thấy banner mất kết nối (`graceMs: 15000`) rồi tự ẩn khi A vào lại | Pass | Banner ẩn lại khi A kết nối lại kịp |
| BAT-28 | Mất kết nối & Khôi phục | A rời trận quá 15 giây → B thắng `FORFEIT` (#318) và sảnh A tự mở khóa | Pass | `match:finished` (`reason: "FORFEIT"`), sảnh A mở khóa |
| BAT-29 | Mất kết nối & Khôi phục | Mở trực tiếp `/battle/play/318` (trận đã kết thúc) | Pass | Tự động chuyển về `/battle` |
| BAT-30 | Lịch sử (`/battle/history`) | Xem danh sách lịch sử và thẻ thống kê (`7 trận / 5 thắng / 2 thua / 71.4%`) | Pass | Số liệu thống kê khớp API `/battles/stats` |
| BAT-31 | Lịch sử (`/battle/history`) | Lọc theo kết quả `Draw` (trạng thái rỗng) và bấm `Clear Filters` | Pass | Hiện empty state và reset bộ lọc khi bấm `Clear Filters` |
| BAT-32 | Chi tiết trận (`/battle/history/:matchId`) | Xem chi tiết từng vòng trận #317 (thời gian `11.1s`/`13.5s`, đáp án đã chọn) | Pass | Khớp dữ liệu đã thi đấu |
| BAT-33 | Phân quyền & Route lỗi | C (người ngoài) xem `/battle/history/317` và mở `/battle/history/abc` | Pass | API trả `BATTLE_PARTICIPANT_NOT_FOUND`; `/battle/history/abc` hiện `Page not found` |
| BAT-34 | XP & Nhất quán | Trận #316 (`ROOM`) và B thua 2/10 (#317) | Pass | Không cộng XP (`0 XP`) |
| BAT-35 | XP & Nhất quán | A thắng 3/10 trận `RANDOM` #317 → kiểm tra API `totalXp` và hiển thị dòng XP trên màn kết quả | Fail | API `totalXp` tăng từ `30` → `65` (lên Cấp 2 `Beginner`), nhưng màn kết quả không hiển thị dòng `+30 XP` |
| BAT-36 | STOMP & Hợp đồng | Kiểm tra `Authorization: Bearer` trong header `CONNECT`, `xp-event` subscribe 1 lần, `/user/queue/battle` subscribe ở sảnh | Pass | Không lộ token trên URL, không trùng subscription |
| BAT-37 | STOMP & Hợp đồng | Gửi/gọi các ca lỗi: `MALFORMED_JSON`, `BATTLE_PARTICIPANT_NOT_FOUND`, `BATTLE_ROOM_NOT_FOUND`, `leave` khi rảnh | Pass | Session WS giữ nguyên `readyState=1`, lỗi trả về đúng mã |
| BAT-38 | Đa ngôn ngữ (`vi`/`en`) | Chuyển đổi `vi` ↔ `en` trên `/battle`, `/battle/history`, `/battle/history/317` | Pass | Không lộ i18n key hay mã lỗi thô |
| BAT-39 | Theme & Responsive | Kiểm tra Light ↔ Dark mode (F5 giữ theme) và viewport `375x812` | Pass | `scrollWidth=375`, không tràn ngang |
| BAT-40 | Kỹ thuật (Console/Network) | Kiểm tra Console & Network suốt quá trình kiểm thử | Pass | Không lỗi đỏ JS, không cảnh báo React `key`/`setState`, không 5xx |

**Tổng kết:** 40 test case đã thực thi (**38 Pass / 2 Fail**), còn 7 kịch bản cần điều kiện đặc biệt ở Mục 4 chưa test được.

---

## 2. Bảng tổng hợp các vấn đề phát hiện (Test Case Fail)

| Mã TC | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| BAT-11 | Sảnh / Banner trận dở | Đang trong trận (`/battle/play/:matchId`) bấm trực tiếp Header về `/battle` không hiện banner `"You have an active match"` để quay lại trận | Trung bình | Mở | [banner-tran-do-va-offline-lobby.md](./banner-tran-do-va-offline-lobby.md) |
| BAT-35 | Màn kết quả / XP | Thắng trận `RANDOM` #317 đạt `3/10` câu đúng (API `totalXp` đã tăng), nhưng màn hình kết quả không hiển thị dòng `+30 XP` | Trung bình | Mở | [man-ket-qua-khong-hien-dong-xp.md](./man-ket-qua-khong-hien-dong-xp.md) |

---

## 3. WebSocket Logs & Screenshots đã lưu
- WS Log trận 316 (`TYPING`, `ROOM`, `F5` khôi phục): [match-316-typing-room.log](./ws-logs/match-316-typing-room.log)
- WS Log trận 317 (`MULTIPLE_CHOICE`, `RANDOM`), 318 (`FORFEIT`) & hợp đồng STOMP (G2): [match-317-318-and-stomp-contract.log](./ws-logs/match-317-318-and-stomp-contract.log)
- Screenshots:
  - [ket-qua-victory-en-light-1440x900.png](./screenshots/ket-qua-victory-en-light-1440x900.png)
  - [chi-tiet-tran-en-light-1440x900.png](./screenshots/chi-tiet-tran-en-light-1440x900.png)
  - [sanh-mobile-vi-dark-375x812.png](./screenshots/sanh-mobile-vi-dark-375x812.png)

---

## 4. Cần xác nhận / Chưa test được trên Production
1. **Màn kết quả trận #317 phía A (`Victory`, 3/10)**: `totalXp` trên API `/users/5/levels` đã tăng đúng (+30 XP từ trận thắng, tổng `65 XP` lên Cấp 2), nhưng màn kết quả không hiển thị dòng `+30 XP` (cần xác nhận thiết kế hiển thị dòng XP trên `MatchResult` hay chỉ qua toast).
2. **Các kịch bản cần điều kiện đặc biệt**: trận Hòa, cả hai cùng đóng tab (`BOTH_DISCONNECTED`), 2 tab cùng tài khoản trong cùng trận, phân trang lịch sử >10 trận (A hiện có 7 trận), giới hạn 10 lần nhận XP/ngày, và thử `SUBSCRIBE` trái phép bằng STOMP client ngoài.
