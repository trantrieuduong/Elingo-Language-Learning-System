# Tổng hợp Kết quả Kiểm thử Battle 1v1 (Production: `https://elingo.pro/battle`)

Ngày kiểm thử: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, WebSocket `wss://api.elingo.pro/api/v1/ws`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP  
Tài khoản sử dụng: A (`phien0689@...`, `userId: 5`), B (`vanh6730@...`, `userId: 10`), C (`gameronline314@...`)

---

## 1. Bảng tổng hợp các vấn đề phát hiện

| Mã | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| BTL-01 | Sảnh / Banner trận dở | Bấm trực tiếp Header về `/battle` từ `/battle/play/:matchId` không hiện banner `"You have an active match"`; khi đi vòng qua trang khác về `/battle`, banner không có số giây đếm ngược | Trung bình | Mở | [banner-tran-do-va-offline-lobby.md](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/battle/banner-tran-do-va-offline-lobby.md) |

---

## 2. Thống kê theo từng Phần

| Phần | Nội dung | Đã chạy | Đạt | Lỗi / Khác thiết kế | Chưa test được |
|---|---|---|---|---|---|
| Bước 0 | Khám phá route, STOMP `wss://api.elingo.pro/api/v1/ws`, `SUBSCRIBE`, frame order | 1 | 1 | 0 | 0 |
| Phần A | Sảnh, chọn chế độ, tìm trận/hủy, khác chế độ không ghép, `queue:timeout` (60.001ms), idempotent, 2 tab cùng user, đóng tab không bóng ma, khóa nút khi trận dở | 10 | 9 | 1 (`BTL-01`) | 0 |
| Phần B | Phòng riêng: tạo mã 6 ký tự (không `0 O 1 I`), sao chép (`Copied`), tự viết hoa, validation rỗng/`<6` ký tự/mã sai, hủy phòng, phòng đã bắt đầu với người thứ 3 (C), trận `ROOM` 0 XP | 9 | 9 | 0 | 1 *(quan sát `room-ttl-ms` không tự hết hạn — ghi Cần xác nhận)* |
| Phần C & C2 | Trận #317 (`MULTIPLE_CHOICE`/`RANDOM`) & #316 (`TYPING`/`ROOM`): đếm ngược ~3s, đồng bộ 4 phương án, gợi ý `firstChar` & `answerPattern`, chuẩn hóa hoa/thường/khoảng trắng, escape XSS, chip `Answered`, kết thúc sớm khi cả 2 trả lời, công thức điểm (+113 vs +105), màn kết quả, `Play Again` | 14 | 14 | 0 | 1 *(trận Hòa 10 vòng)* |
| Phần D | Mất kết nối & khôi phục: F5 giữa trận #316 tự khôi phục đúng vòng, đối thủ thấy banner mất kết nối rồi tự ẩn; rời trang sang `/leaderboard` quay lại `/battle` hiện banner trận dở & khóa nút sảnh, hết 15s B thắng `FORFEIT` (#318) và sảnh A tự mở khóa; rời thẳng `/battle/play/:id` về `/battle` qua Header không hiện banner (`BTL-01`); mở `/battle/play/318` đã kết thúc tự về `/battle` | 8 | 7 | 1 (`BTL-01`) | 2 *(cả 2 cùng đóng tab `BOTH_DISCONNECTED`; 2 tab cùng user trong cùng trận)* |
| Phần E | Lịch sử `/battle/history` (thống kê 7 trận / 5 thắng / 2 thua / 71.4%), lọc `Draw` rỗng & `Clear Filters`, chi tiết trận #317 (thời gian `11.1s`/`13.5s`, đáp án đã chọn), phân quyền C xem #317 (`BATTLE_PARTICIPANT_NOT_FOUND`), `/battle/history/abc` (`Page not found`) | 7 | 7 | 0 | 1 *(phân trang >10 trận — tài khoản A hiện có 7 trận)* |
| Phần F | XP & nhất quán: trận #316 (`ROOM`) và B thua 2/10 (#317) không có XP; A thắng 3/10 (#317) tăng `totalXp` từ `30` → `65` (lên Cấp 2 `Beginner`) | 4 | 3 | 0 | 2 *(giới hạn 10 trận/ngày; đối chiếu toast XP live do tab A kết nối WS trước khi gắn hook)* |
| Phần G | STOMP & hợp đồng: `Authorization` trong header `CONNECT`, `xp-event` subscribe 1 lần, `/user/queue/battle` subscribe ở sảnh; test `MALFORMED_JSON`, `BATTLE_PARTICIPANT_NOT_FOUND`, `BATTLE_ROOM_NOT_FOUND`, `leave` khi rảnh (session giữ nguyên `readyState=1`) | 4 | 4 | 0 | 1 *(thử SUBSCRIBE trái phép đích người khác bằng client tùy chỉnh)* |
| Phần H | Đa ngôn ngữ `vi`/`en` trên `/battle`, `/battle/history`, `/battle/history/317` (không lộ i18n key hay mã lỗi thô) | 2 | 2 | 0 | 0 |
| Phần I | Theme sáng/tối (F5 giữ theme), Responsive `375x812` (`scrollWidth=375`, không tràn ngang) | 2 | 2 | 0 | 0 |
| Phần J | Console & Network (không lỗi đỏ JS, không cảnh báo React `key`/`setState`, không 5xx) | 2 | 2 | 0 | 0 |
| **Tổng** | | **63** | **60** | **2** *(1 issue)* | **8** |

---

## 3. WebSocket Logs & Screenshots đã lưu
- WS Log trận 316 (`TYPING`, `ROOM`, `F5` khôi phục): [match-316-typing-room.log](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/battle/ws-logs/match-316-typing-room.log)
- WS Log trận 317 (`MULTIPLE_CHOICE`, `RANDOM`), 318 (`FORFEIT`) & hợp đồng STOMP (G2): [match-317-318-and-stomp-contract.log](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/battle/ws-logs/match-317-318-and-stomp-contract.log)
- Screenshots:
  - [ket-qua-victory-en-light-1440x900.png](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/battle/screenshots/ket-qua-victory-en-light-1440x900.png)
  - [chi-tiet-tran-en-light-1440x900.png](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/battle/screenshots/chi-tiet-tran-en-light-1440x900.png)
  - [sanh-mobile-vi-dark-375x812.png](file:///d:/TLCN/bug%20report%20-%20fix/Elingo-Language-Learning-System/qa-reports/battle/screenshots/sanh-mobile-vi-dark-375x812.png)

---

## 4. Cần xác nhận / Chưa test được trên Production
1. **Chưa đăng nhập vào `/battle` chuyển về `/`**: Khác nhẹ so với kỳ vọng về `/login`.
2. **Màn kết quả trận #317 phía A (`Victory`, 3/10)**: `totalXp` trên API `/users/5/levels` đã tăng đúng (+30 XP từ trận thắng, tổng `65 XP` lên Cấp 2), nhưng màn kết quả không hiển thị dòng `+30 XP` (cần xác nhận thiết kế hiển thị dòng XP trên `MatchResult` hay chỉ qua toast).
3. **Các kịch bản cần điều kiện đặc biệt**: trận Hòa, cả hai cùng đóng tab (`BOTH_DISCONNECTED`), 2 tab cùng tài khoản trong cùng trận, phân trang lịch sử >10 trận (A hiện có 7 trận), giới hạn 10 lần nhận XP/ngày, và thử `SUBSCRIBE` trái phép bằng STOMP client ngoài.
