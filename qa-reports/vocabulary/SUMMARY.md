# Báo cáo Tổng hợp Kiểm thử QA — Học tập > Từ vựng (Phía Người học)

- **Ngày kiểm thử**: 2026-11-28 (UTC+7)
- **URL**: `http://localhost:5173/decks`
- **Tài khoản QA sử dụng**: `qa0001` (Free, user-name `92`), `qapremium` (Premium, user-name `93`)
- **Môi trường**: Windows, Chrome (DevTools MCP), các viewport `1440x900`, `1024x768`, `768x1024`, `375x812`
- **Tài liệu liên quan**:
  - [FEATURE_MAP.md](./FEATURE_MAP.md)
  - WebSocket logs (đã che token): [step0-connect.log](./ws-logs/step0-connect.log), [part-c-xp-study.log](./ws-logs/part-c-xp-study.log), [part-d-levelup-14cards.log](./ws-logs/part-d-levelup-14cards.log), [part-d-isolation-reconnect.log](./ws-logs/part-d-isolation-reconnect.log)

---

## 1. Bảng kết quả Test Case theo phần

| Phần | Hạng mục kiểm thử | Trạng thái | Ghi chú chính |
|---|---|---|---|
| **A.1** | Tab Hệ thống: chỉ hiện bộ ĐÃ XUẤT BẢN, khớp số chủ đề/thẻ/Cao cấp | **PASS** | 21 bộ từ (3 trang), không lộ `Superman` (nháp) hay `Test` (lưu trữ) |
| **A.2** | Tìm kiếm (hoa/thường, trim, HTML/XSS, nút xóa, empty state, chuỗi dài) | **FAIL** | Chuỗi 120 ký tự gây HTTP `400`, vùng danh sách trắng không có thông báo |
| **A.3** | Chip Cấp độ (`A1..C2`) & Chip Chủ đề (`Daily`, `Movie`, `Entertainment`) | **PASS (Ghi nhận)** | Hỗ trợ multi-select; `C2`, `Movie`, `Entertainment` trả về **0 kết quả (rỗng)** |
| **A.4** | Phân trang & Giữ bộ lọc khi F5 / Back | **FAIL** | Không lưu query param lên URL; F5/Back reset về trang 1 |
| **A.5** | Tab Cộng đồng, Bộ từ của tôi | **PASS** | Empty state rõ ràng, không hiện nhãn Premium |
| **A.6** | Menu `"..."` trên thẻ bộ từ | **FAIL** | Có hành động `Báo cáo`, click ngoài đóng được nhưng **phím `Escape` không đóng** |
| **A.7** | Tiến độ học trên thẻ bộ từ (đã đăng nhập vs chưa đăng nhập) | **FAIL** | Đã đăng nhập cập nhật đúng (`7/529`), nhưng **chưa đăng nhập vẫn hiện `0/102 (0%)`** |
| **A.8** | Ảnh cover (không méo, lazy load, alt text) | **PASS** | 9/9 ảnh tải đủ, `loading="lazy"`, `alt` khớp tên bộ, `object-fit: cover` |
| **B.1** | Chưa đăng nhập bấm học -> đăng nhập xong quay về chỗ cũ | **FAIL** | Gọi `/topics` lỗi `403` trước khi sang `/login`; đăng nhập xong về `/dashboard` (placeholder) |
| **B.2** | Tài khoản Free bấm bộ Cao cấp & `qapremium` học được | **PASS** | Free bị chặn `403 PREMIUM_REQUIRED`; `qapremium` học & cộng XP bình thường |
| **B.3** | Truy cập thẳng slug bộ nháp (`superman-23285eff`) & lưu trữ (`test-7904c09d`) | **PASS** | Trả `404 DECK_NOT_FOUND`, không lộ thông tin |
| **B.4** | Slug không tồn tại & slug ký tự lạ | **PASS** | Trang lỗi thân thiện, không crash |
| **C.1** | Học thẻ: lật thẻ, ảnh, audio UK/US (đổi audio dừng audio cũ) | **PASS** | Dùng 1 instance `Audio`, chuyển UK->US dừng audio cũ ngay |
| **C.2** | 4 nút đánh giá SRS (`grade 0..3`) | **Khác thiết kế** | Gửi đúng `grade 0..3`, nhưng `POST /srs` không trả `srsNextReviewAt`, UI không hiện nhãn mốc thời gian; nhãn VI là `Học lại/Khó/Dễ/Quá dễ` |
| **C.3** | Gắn sao & Ẩn thẻ (`Đánh dấu đã thuộc`) | **PASS (Ghi nhận)** | Sao & ẩn hoạt động đúng; phía learner không có UI xem lại/bỏ ẩn thẻ đã ẩn |
| **C.4** | Hàng đợi thẻ cần ôn (`/review`, `GET /flashcards/due`) | **PASS** | Không chứa thẻ đã ẩn, có màn hình hoàn thành |
| **C.6** | Double-click đánh giá & Mất mạng giữa lúc gửi | **FAIL** | Double-click chỉ gửi 1 request (PASS); nhưng **Offline không hiện thông báo lỗi trên UI** (FAIL) |
| **D.1** | Kết nối STOMP, 1 kết nối/tab, xác thực header CONNECT, đóng khi logout | **PASS** | `ws://localhost:8080/api/v1/ws`, token trong header `CONNECT`, logout `DISCONNECT` sạch |
| **D.2** | Luồng XP chuẩn & đánh giá liên tiếp 14 thẻ nhanh | **PASS** | Nhận đủ 14/14 frame `xp:gained` (`+2 XP`), không mất/trùng |
| **D.3** | Điểm danh lần đầu trong ngày, Streak, Lên cấp, Huy hiệu | **FAIL** | Check-in (`+5 XP`), Streak `1`, Huy hiệu `Word Seeker` hoạt động đúng; **nhưng event `level:up` bị frontend bỏ qua** |
| **D.4** | Nhất quán trạng thái live (WS) vs sau F5 (REST) | **PASS** | Khớp 100% (`45 XP`, `Beginner Cấp 2`, `1 DAYS STREAK`, `1 huy hiệu`) |
| **D.5** | Cô lập người dùng khi chuyển tài khoản (`qa0001` -> `qapremium`) | **PASS** | `user-name` đổi từ `92` -> `93`, không lẫn sự kiện phiên cũ |
| **D.6** | Độ bền kết nối (2 tab cùng tài khoản & Auto-reconnect) | **PASS (Ghi nhận)** | 2 tab cùng nhận frame, XP cộng 1 lần; auto-reconnect sau `~3.0s`; không có chỉ báo mất kết nối trên UI |
| **D.7** | Thông báo đa ngôn ngữ (`vi` <-> `en`) & Toast | **FAIL** | Chuông thông báo dịch đúng cả `vi`/`en` khi đổi ngôn ngữ; nhưng **Toast XP bị ghi đè khi học nhanh, thiếu `aria-live`, không đóng bằng phím** |
| **D.8** | Bảo mật WebSocket (token sai / thiếu header `Authorization`) | **PASS** | Server trả `ERROR Unauthorized` và đóng kết nối (`code=1002`) |
| **E** | Đa ngôn ngữ `vi` / `en` | **PASS (Minor)** | Dịch tốt; nút `...` có `aria-label="More options"` viết cứng EN; tag `Daily/Movie/Entertainment` là dữ liệu EN |
| **F** | Theme Sáng / Tối | **PASS (Ghi nhận)** | Theme tối tương phản tốt, giữ theme sau F5; theme sáng chip chọn/chưa chọn tương phản còn nhẹ |
| **G** | Responsive (`1440`, `1024`, `768`, `375`) & Accessibility | **FAIL** | Không cuộn ngang, lưới `3->2->1` đúng; nhưng **chip mobile cao `34.2px` (<44px)**, **khung lật thẻ không focus được bằng `Tab`**, **3 nút Header thiếu `aria-label`** |

---

## 2. Danh sách lỗi theo mức độ

### Major (3 lỗi)
1. **[bug-unauth-progress-and-redirect.md](./bug-unauth-progress-and-redirect.md)** — Thẻ bộ từ vẫn hiển thị tiến độ `0 / N (0%)` khi chưa đăng nhập; bấm học lúc chưa đăng nhập gọi API `403` rồi sau khi đăng nhập chuyển về `/dashboard` (placeholder) thay vì quay lại bộ từ đã chọn.
2. **[bug-levelup-event-ignored-and-toast-overwrite.md](./bug-levelup-event-ignored-and-toast-overwrite.md)** — Frontend bỏ qua frame `level:up` từ `/user/queue/xp-event` nên không thông báo lên cấp realtime; Toast XP bị ghi đè khi đánh giá nhanh liên tiếp, thiếu `aria-live` và không đóng được bằng bàn phím.
3. **[bug-offline-review-no-error-feedback.md](./bug-offline-review-no-error-feedback.md)** — Khi mất mạng lúc bấm đánh giá thẻ (`POST /flashcards/{id}/srs` lỗi mạng), UI không hiển thị bất kỳ thông báo lỗi nào cho người dùng.

### Minor (3 lỗi)
4. **[bug-search-long-query-400-blank-state.md](./bug-search-long-query-400-blank-state.md)** — Nhập chuỗi tìm kiếm dài (120 ký tự) gây lỗi HTTP `400` và vùng danh sách trống trắng không có thông báo.
5. **[bug-filters-not-persisted-in-url.md](./bug-filters-not-persisted-in-url.md)** — Không lưu bộ lọc và trang hiện tại vào URL query params, F5 hoặc Back bị reset về trang 1.
6. **[bug-decks-ux-and-accessibility.md](./bug-decks-ux-and-accessibility.md)** — Phím `Escape` không đóng menu `"..."`, khung lật thẻ không `Tab` tới được (`tabIndex="-1"`), các nút icon trên Header thiếu `aria-label`, `aria-label="More options"` chưa dịch sang `vi`, chip lọc trên mobile cao `34.2px` (< `44px`).

---

## 3. Các điểm khác thiết kế / Cần xác nhận

1. **Nhãn nút SRS & dữ liệu trả về của `POST /flashcards/{cardId}/srs`**:
   - Tài liệu thiết kế nêu `grade 0..3 = lại/khó/tốt/dễ` và kiểm tra mốc `10 phút / 1 / 3 / 5 ngày`.
   - Thực tế: 4 nút ở tiếng Việt hiển thị `Học lại / Khó / Dễ / Quá dễ` (bản EN là `Again / Hard / Good / Easy`). API `POST /flashcards/{cardId}/srs` chỉ trả `{"success":true,"requestId":"..."}` (không trả `srsNextReviewAt`), và UI không hiển thị nhãn thời gian ôn lại trên nút.
2. **Ẩn thẻ (`Đánh dấu đã thuộc`)**:
   - Nút `check_circle` (`Đánh dấu đã thuộc`) gọi `PUT /flashcards/hidden` với `{ hidden: true }`. Phía người học hiện chưa có màn hình/bộ lọc để xem lại hoặc bỏ ẩn thẻ đã ẩn.
3. **Chip lọc rỗng**:
   - Chip Cấp độ `C2` và chip Chủ đề `Movie`, `Entertainment` đều trả về `0` bộ từ công khai (cần xác nhận do tag chỉ gắn với bộ nháp/lưu trữ hay chưa có dữ liệu).
4. **Thuật ngữ `"Chủ đề"`**:
   - Đang dùng đồng thời cho nhóm chip lọc tag (`Chủ đề` / `Topic`) và số topic trên thẻ (`6 chủ đề - 102 thẻ` / `6 topics - 102 cards`), dễ gây nhầm lẫn với khái niệm Tag.
5. **Gọi trùng API `GET` khi mount**:
   - Do `React.StrictMode` trong `main.jsx`, các API `GET` (`/decks`, `/tags`, `/cefr-levels`, `/topics`, `/flashcards/due`, `/gamification`) đều gọi 2 lần liên tiếp ở môi trường dev.

---

## 4. Chính sách XP thực tế đã quan sát

- **Điểm danh lần đầu trong ngày (`DAILY_CHECKIN`)**: Tự động kích hoạt ngay ở lượt học thẻ đầu tiên trong ngày, cộng **`+5 XP`** (đã quan sát trên cả `qa0001` và `qapremium`), cập nhật `1 DAYS STREAK`. Các lượt học tiếp theo trong cùng ngày không cộng lại `+5 XP` check-in.
- **Đánh giá flashcard (`FLASHCARD_REVIEW`)**: Mỗi lượt đánh giá thẻ mới cộng **`+2 XP`**, **không phân biệt** mức `grade` (`0` Học lại, `1` Khó, `2` Dễ, `3` Quá dễ đều cộng `+2 XP`).
- **Ngưỡng cấp độ & Huy hiệu đã quan sát**:
  - `qa0001` bắt đầu `0 XP` (Cấp 1 `Newbie`), đạt `45 XP` mở khóa **Cấp 2 (`Beginner`)** (server đẩy `level:up` qua `/user/queue/xp-event`).
  - Đạt mốc 10 từ mới mở khóa huy hiệu **`Word Seeker`** (server đẩy `notification:new` qua `/user/queue/notifications`).
- **Đa tab cùng tài khoản**: Mở 2 tab cùng `qa0001` -> cả 2 tab cùng nhận frame `xp:gained` `+2 XP`, server chỉ cộng `+2 XP` một lần duy nhất.

---

## 5. Sơ đồ chuỗi sự kiện (REST -> Event -> Socket -> UI)

```text
[User bấm đánh giá (grade 0..3)]
        │
        ▼
POST /api/v1/flashcards/{cardId}/srs  ──(200 OK)──► UI chuyển thẻ kế tiếp & tăng tiến độ deck
        │
        ▼ (Server nội bộ: Gamification & Notification)
   ┌────┴────────────────────────────────────────┐
   ▼                                             ▼
STOMP /user/queue/xp-event               STOMP /user/queue/notifications
   ├─ {"event":"xp:gained","data":{"xpGained":5}}   └─ {"event":"notification:new",
   ├─ {"event":"xp:gained","data":{"xpGained":2}}      "type":"BADGE_EARNED", "titleKey":...}
   └─ {"event":"level:up","data":{"newLevel":2}}            │
   │                                                        ▼
   ├─► XpContext xử lý `xp:gained` -> Toast (+2 XP)     NotificationContext tăng unreadCount
   └─► XpContext BỎ QUA `level:up` (Bug)                & dịch titleKey theo ngôn ngữ (vi/en)
```

---

## 6. Phần chưa kiểm tra được trong phiên này

1. **Đối chiếu trực tiếp MySQL DB (`xp_events`, `user_xp`, `daily_checkins`, `learning_streaks`, `user_card_states`) và log backend JSON lines**: Không có CLI/kết nối MySQL trong môi trường chạy kiểm thử hiện tại.
2. **Điểm danh qua đêm (`00:00` giờ VN UTC+7)**: Không thể chờ qua mốc nửa đêm trong phiên kiểm thử này.
3. **Đánh giá lại cùng một thẻ sau mốc 10 phút (`grade 0`) / hết hạn token JWT khi socket đang mở**: Chưa kiểm tra trong phiên này (cần rút ngắn TTL token ở dev hoặc đợi đủ thời gian).
4. **Kiểm tra WebSocket qua proxy production (nginx / Cloudflare)**: Môi trường hiện tại chạy trực tiếp `localhost:5173` -> `localhost:8080`.
