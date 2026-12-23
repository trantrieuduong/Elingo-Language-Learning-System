# Báo cáo QA Production – Module Bài học (`https://elingo.pro/lessons`)

- **Ngày kiểm thử:** 03/12/2026 (UTC+7)
- **Môi trường:** Production (`https://elingo.pro/lessons`, API `https://api.elingo.pro/api/v1`, WS `wss://api.elingo.pro/api/v1/ws`, bundle `/assets/index-BLvxaIHM.js`)
- **Trình duyệt:** Chrome 158 (Windows 11, Chrome DevTools MCP)

---

## 1. Bảng tổng hợp Test Case

| ID | Nhóm chức năng | Kịch bản kiểm thử | Kết quả | Ghi chú |
|---|---|---|---|---|
| LES-01 | Danh sách bài học (`/lessons`) | Kiểm tra danh sách bài `PUBLISHED`, 9 bài/trang, tổng 29 bài / 4 trang, không trùng/sót giữa các trang | Pass | API & UI khớp 100% |
| LES-02 | Tìm kiếm & Lọc | Tìm kiếm chuỗi HTML `<b>x</b>`, chuỗi dài 300 ký tự và bấm `Clear filters` | Pass (Khác thiết kế nhẹ) | `<b>x</b>` render text hiện `No lessons found`; chuỗi 300 ký tự FE không gửi lên server |
| LES-03 | Tìm kiếm & Lọc | Đang ở trang 2, bấm chọn chip lọc cấp độ `A2` | Fail | Gửi 2 request liên tiếp (`page=2` rồi `page=1`) |
| LES-04 | Danh sách bài học | Kiểm tra thẻ bài học khi chưa đăng nhập (Guest) | Pass | Không hiện tiến độ và không có nút `...` báo cáo (đã sửa so với vocab) |
| LES-05 | Danh sách bài học | F5 (reload) sau khi chuyển trang hoặc chọn bộ lọc | Pass (Khác thiết kế) | Bộ lọc/trang không lưu trên URL query; F5 reset về trang 1 |
| LES-06 | Báo cáo bài học | Mở menu `...`, nhấn `Escape` để đóng modal `Lesson options`, mở `ReportModal` và bấm `Cancel` | Fail | `Cancel` không gửi báo cáo; nhưng `Escape` không đóng modal `Lesson options` và không focus trap |
| LES-07 | Phân quyền & Điều hướng | Guest bấm vào bài học → chuyển `/login` → đăng nhập xong | Pass | Sau đăng nhập quay về đúng bài học (có gọi `GET /lessons/slug/...` trả `403` trước khi redirect) |
| LES-08 | Phân quyền & Điều hướng | Tài khoản Free truy cập bài Premium (`/lessons/dictation/english-in-a-minute-play-up`) | Pass | API `403 PREMIUM_REQUIRED`, UI hiện đúng thông báo cần Premium |
| LES-09 | Phân quyền & Điều hướng | Truy cập slug không tồn tại (`non-existent-slug-qa-999`) | Pass | API `404`, UI thân thiện có nút `Back to lessons` |
| LES-10 | Chế độ & Sidebar | Mở `LessonModeModal`, kiểm tra sidebar mở khóa tuần tự và F5 giữa bài | Pass | F5 mở lại đúng đoạn chưa làm đầu tiên |
| LES-11 | Dictation | Nhập đáp án không phân biệt hoa/thường (đoạn 01, 0 gợi ý) | Pass | Điểm `100` (khớp công thức) |
| LES-12 | Dictation | Dùng 6 gợi ý "con mắt" + cảnh báo dùng gợi ý (đoạn 02, 10 từ, lần 1) | Pass | Điểm `40` (Chưa đạt, `< 60`), không cộng XP |
| LES-13 | Dictation | Bấm `Retry this segment` (lần 2, 2 gợi ý) và tiếp tục làm lại (lần 3, 0 gợi ý) | Pass | Lần 2 đạt `75`, lần 3 đạt `90`, khớp 100% công thức, `Best score` chỉ tăng |
| LES-14 | Dictation | Bật `Offline` trong DevTools và bấm `Complete segment check` | Fail | Chặn submit nhưng hiện sai thông báo (`"Unable to load lesson. Please try again later."`) |
| LES-15 | Dictation (Race condition) | Bật `Slow 3G`, bấm nộp đoạn 03 rồi chuyển ngay sang đoạn 02 ở sidebar | Fail | Kết quả đoạn 03 (`100`) hiển thị đè lên màn hình đoạn 02 (`Best score: 90`) |
| LES-16 | Shadowing (Whisper) | Mở `/lessons/shadowing/english-in-a-minute-pack-rat` khi chưa có cache: tự tải model AI, bấm ghi âm khi đang tải, F5 nạp từ cache | Pass | Không modal; đang tải hiện `"Preparing speech recognition model..."`; F5 nạp cache |
| LES-17 | Shadowing (Mic) | Từ chối quyền micro (`NotAllowedError` giả lập) và bấm `Press to Speak` | Pass | Hiện thông báo từ chối quyền thân thiện, không crash |
| LES-18 | Shadowing (Whisper) | Ghi âm khoảng lặng ~1.5 giây (WebAudio giả lập) và bấm `"Replay this segment"` | Fail | Whisper chấm `3/100` và tự upload/nộp lên server; `"Replay this segment"` tăng `Attempts` trừ điểm không cảnh báo |
| LES-19 | API Contract (Dictation) | Gọi `PATCH .../dictation-progress` với `attemptCount=0/-1`, `hintUsedCount=-1/10001`, `segmentId=999999`, bài Premium bằng Free | Pass | Trả đúng `400 ATTEMPT_COUNT_INVALID`, `HINT_COUNT_INVALID`, `404 LESSON_SEGMENT_NOT_FOUND`, `403 PREMIUM_REQUIRED` |
| LES-20 | API Contract (Shadowing) | Gọi `PATCH .../shadowing-progress` với `score=-1/101`, thiếu `audioUrl`, sai độ dài `wordsAccuracy`, `audioUrl` của người khác | Pass | Trả đúng `400 SHADOWING_SCORE_INVALID`, `AUDIO_RECORDING_REQUIRED`, `INVALID_REQUEST`, `403 FILE_ACCESS_DENIED` |
| LES-21 | API Contract (List & HTTP) | Gọi `GET /lessons?page=0/-1`, `keyword` >255 ký tự, method `PUT` sai, không token | Pass | `keyword` >255 trả `400 KEYWORD_INVALID`, `PUT` trả `405`, không token `403`; `page=0/-1` trả `200` (kẹp về 1); không `500` |
| LES-22 | WebSocket (Kết nối) | Kiểm tra `wss://api.elingo.pro/api/v1/ws`, token trong header `CONNECT`, để tab nhàn rỗi > 2 phút | Fail | Server `heart-beat:0,0` → proxy ngắt mỗi ~125s (`1006`), client tự nối lại sau ~3.5–4s |
| LES-23 | WebSocket & XP | Đạt đoạn lần đầu (Dictation) trên Free & Premium, chưa đạt (`40`), làm lại đã đạt (`75 → 90`) | Pass | `DAILY_CHECKIN: +5 XP`, `SEGMENT_DICTATION: +3 XP`; chưa đạt & làm lại `0 XP`; khớp REST `GET /users/me/levels` |
| LES-24 | WebSocket (Sự kiện) | Kiểm tra `level:up` (Level 3 → Level 4) và `BADGE_EARNED` qua `/user/queue/xp-event` & `/user/queue/notifications` | Pass | `BADGE_EARNED` hiện chuông đúng; `level:up` hoạt động bình thường |
| LES-25 | WebSocket (Bảo mật) | Cô lập người dùng giữa tab Free & Premium; thử `CONNECT` với token sai | Pass | Không rò frame chéo tài khoản; token sai bị từ chối `ERROR Unauthorized` (`close 1002`) |
| LES-26 | Đa ngôn ngữ (`vi`/`en`) | Bấm đổi ngôn ngữ `EN ↔ VI` khi đang ở màn hình Shadowing | Fail | Tải lại bài học (`"Đang tải bài học..."`), mất màn hình kết quả và nhảy sang đoạn tiếp theo |
| LES-27 | Responsive, Dark mode & A11y | Kiểm tra `/lessons` ở `375x812` (`VI`, Dark mode): tràn ngang, kích thước chip chạm, `aria-label` | Fail | `scrollWidth=375` không tràn ngang, nhưng chip `34px < 44px`, `More options` cứng EN, icon header thiếu `aria-label` |

**Tổng kết:** 27 test case đã thực thi (**19 Pass / 8 Fail** *(gồm 7 issue + 1 khác thiết kế nhẹ)*), còn các ca cần điều kiện ngoài trình duyệt ở Mục 6.

---

## 2. Bảng tổng hợp các vấn đề phát hiện (Test Case Fail)

| Mã TC | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| LES-15 | Dictation / Race | Nộp Dictation lúc mạng chậm (`Slow 3G`) rồi chuyển đoạn ngay làm kết quả đoạn 03 (`100`) hiện đè lên đoạn 02 (`90`) | Nghiêm trọng (Major) | Mở | [bug-dictation-race-segment-switch.md](./bug-dictation-race-segment-switch.md) |
| LES-26 | Học bài / i18n | Đổi ngôn ngữ `EN ↔ VI` khi đang học làm tải lại bài và tự nhảy sang đoạn tiếp theo | Nghiêm trọng (Major) | Mở | [bug-lesson-language-switch-reloads-and-jumps-segment.md](./bug-lesson-language-switch-reloads-and-jumps-segment.md) |
| LES-22 | WebSocket | Server trả `heart-beat:0,0` khiến proxy ngắt WebSocket mỗi ~125s (`1006`) | Thấp (Minor) | Mở | [bug-ws-idle-disconnect-125s-no-server-heartbeat.md](./bug-ws-idle-disconnect-125s-no-server-heartbeat.md) |
| LES-03 | Danh sách / Bộ lọc | Đổi bộ lọc ở trang > 1 gửi 2 request liên tiếp (`page=2` rồi `page=1`) | Thấp (Minor) | Mở | [bug-lesson-filter-duplicate-request-on-page-change.md](./bug-lesson-filter-duplicate-request-on-page-change.md) |
| LES-14 | Dictation / Offline | Offline khi nộp Dictation hiện sai thông báo (`"Unable to load lesson..."`) | Thấp (Minor) | Mở | [bug-dictation-offline-submit-wrong-error-message.md](./bug-dictation-offline-submit-wrong-error-message.md) |
| LES-06, LES-27 | A11y / i18n / Mobile | `More options` cứng EN, `Escape` không đóng modal, chip mobile `34px < 44px`, icon header thiếu `aria-label` | Thấp (Minor) | Mở | [bug-lesson-a11y-i18n-and-mobile-touch.md](./bug-lesson-a11y-i18n-and-mobile-touch.md) |
| LES-18 | Shadowing / Whisper | Whisper chấm khoảng lặng `3/100` và nộp luôn; `"Replay this segment"` tăng `Attempts` trừ điểm không cảnh báo | Thấp (Minor) | Mở | [bug-shadowing-silence-hallucination-and-status.md](./bug-shadowing-silence-hallucination-and-status.md) |

---

## 3. Chính sách XP thực tế đã quan sát
- **Định dạng frame `/user/queue/xp-event`:**
  - Cộng XP: `{"event":"xp:gained","data":{"xpGained":3},"timestamp":...}`
  - Lên cấp: `{"event":"level:up","data":{"newLevel":4,"title":"Learner","unlockedAt":"..."},"timestamp":...}`
- **Giá trị XP thực tế:**
  - `DAILY_CHECKIN` (lần học đạt ngưỡng đầu tiên trong ngày UTC+7): **+5 XP** (đã xác minh trên cả Free và Premium).
  - `SEGMENT_DICTATION` (đoạn vượt ngưỡng đạt lần đầu): **+3 XP** (giải quyết mâu thuẫn tài liệu 3 vs 1 → thực tế là **3 XP**).
  - Đoạn chưa đạt (`40 < 60`): **0 XP**.
  - Làm lại đoạn đã đạt (`75 → 90`): **0 XP**.

---

## 4. Sơ đồ chuỗi sự kiện (REST → Event → Socket → UI)
```text
[Dictation Submit]
  -> PATCH /api/v1/lessons/{lessonId}/segments/{segmentId}/dictation-progress (200 OK)
  -> Server xử lý & phát STOMP frames:
       1) /user/queue/xp-event: {"event":"xp:gained","data":{"xpGained":5}} (nếu chưa check-in hôm nay)
       2) /user/queue/xp-event: {"event":"xp:gained","data":{"xpGained":3}} (nếu đoạn đạt lần đầu)
       3) /user/queue/xp-event: {"event":"level:up",...} (nếu vượt ngưỡng cấp)
       4) /user/queue/notifications: {"event":"notification:new", "type":"BADGE_EARNED",...} (nếu đạt huy hiệu)
  -> FE cập nhật:
       - Toast "+3 XP" (role="status", aria-live="polite", có nút Close)
       - Sidebar % tiến độ & mở khóa đoạn kế tiếp
       - Chuông thông báo tăng badge số chưa đọc
```

---

## 5. Đối chiếu các nghi vấn ban đầu
- **FE đọc sai mã lỗi `response.data.code`:** **Đã sửa** — UI hiển thị đúng thông báo `PREMIUM_REQUIRED` và `404` riêng.
- **Đổi đoạn khi request nộp chưa về:** **Còn tồn tại** (`bug-dictation-race-segment-switch.md`).
- **Toast XP thiếu `aria-live` / nút đóng phím / `level:up`:** **Đã sửa / bình thường** (`aria-live="polite"`, nút `Close`, và `level:up` hoạt động bình thường).
- **Offline lúc nộp không hiện lỗi:** Có hiện lỗi, nhưng sai chữ (`"Unable to load lesson..."`).
- **Bộ lọc/trang không lưu URL:** **Còn tồn tại** (F5 reset về trang 1).
- **Chưa đăng nhập hiện tiến độ / login không về đúng bài:** **Đã sửa** cả hai (guest không hiện tiến độ; login xong quay về đúng bài).
- **Menu `...` không đóng bằng Escape / `aria-label="More options"` cứng EN / chip mobile < 44px / icon header thiếu `aria-label`:** **Còn tồn tại** tất cả.
- **"Nghe lại đoạn" Shadowing trừ điểm không cảnh báo:** **Còn tồn tại**.
- **XP mỗi đoạn (3 hay 1):** Đã xác định là **3 XP**.

---

## 6. Cần xác nhận / chưa kiểm tra được
- **DB (`xp_events`, `daily_checkins`)**: chỉ đối chiếu gián tiếp qua REST (`/users/me/levels`, `/users/me/streaks`, `/lessons/{id}/segments`) và WebSocket frame.
- **Shadowing đọc thật với file `.wav` mẫu (đúng/sai/thiếu/thừa từ):** chưa chạy `--use-file-for-fake-audio-capture` (chỉ kiểm tra bằng `getUserMedia` giả lập luồng im lặng và nhánh từ chối quyền).
- **Điểm danh qua nửa đêm (00:00 VN)**, **hết hạn JWT TTL tự nhiên trên WS**, **trình duyệt khác (Firefox/Safari)**.

---

## 7. Trạng thái cuối của 2 tài khoản QA (sau kiểm thử)
- **Tài khoản Free (`userId: 10`):**
  - Level 1 (`Newbie`), `totalXp: 14` (tăng +14 XP từ 0), `currentStreak: 1`, `checkedInToday: true`, `unread: 1`.
  - Bài `english-in-a-minute-zone-out`: Dictation `18%` (đoạn 1: 100, đoạn 2: 90, đoạn 3: 100).
  - Bài `english-in-a-minute-pack-rat`: Shadowing `7%` (đoạn 1: 3).
- **Tài khoản Premium (`userId: 5`):**
  - Level 4 (`Learner`, lên từ Level 3), `totalXp: 101` (tăng +14 XP từ 87), `currentStreak: 3`, `checkedInToday: true`, `unread: 2` (nhận thêm huy hiệu `Warm Up` & `XP Starter`).
  - Bài `english-in-a-minute-play-up`: Dictation `17%` (đoạn 1: 100, đoạn 2: 100, đoạn 3: 100); Shadowing giữ nguyên `5.56%`.
