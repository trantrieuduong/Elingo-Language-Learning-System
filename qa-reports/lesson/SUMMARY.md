# Báo cáo QA Production – Module Bài học (`https://elingo.pro/lessons`)

- **Ngày kiểm thử:** 03/12/2026 (UTC+7)
- **Môi trường:** Production (`https://elingo.pro/lessons`, API `https://api.elingo.pro/api/v1`, WS `wss://api.elingo.pro/api/v1/ws`, bundle `/assets/index-BLvxaIHM.js`)
- **Trình duyệt:** Chrome 158 (Windows 11, Chrome DevTools MCP)

---

## 1. Bảng Test Case theo từng phần

| Mã | Mô tả | Kết quả | Ghi chú |
|---|---|---|---|
| LES-A-01 | Danh sách bài PUBLISHED, 9 bài/trang, 29 bài / 4 trang, không trùng/sót | Pass | API & UI khớp 100% |
| LES-A-02 | Tìm kiếm `<b>x</b>` (không XSS), chuỗi dài 300 ký tự, Clear filters | Pass (khác thiết kế nhẹ) | Chuỗi 300 ký tự FE không gửi lên server; `<b>x</b>` hiện `No lessons found` |
| LES-A-03 | Lọc CEFR/Topic khi đang ở trang 2 → đổi bộ lọc | **Fail** (Minor) | Gửi 2 request liên tiếp (`page=2` rồi `page=1`) — `bug-lesson-filter-duplicate-request-on-page-change.md` |
| LES-A-04 | Guest không hiện tiến độ & không có nút `...` báo cáo | Pass | Đã sửa so với lỗi cũ ở vocab |
| LES-A-05 | Bộ lọc/trang lưu trên URL khi F5 | Khác thiết kế (Thấp) | Không lưu lên URL query; F5 reset về trang 1 |
| LES-A-06 | Menu `...` báo cáo: đóng bằng Escape, `Cancel` không gửi | **Fail** (Minor) | `Escape` không đóng modal `Lesson options`; không focus trap |
| LES-B-01 | Guest vào bài học → chuyển `/login` → login xong quay về đúng bài | Pass | Trước đó có gọi `GET /lessons/slug/...` bị `403` trước khi redirect `/login` |
| LES-B-02 | Free vào bài Premium (`/lessons/dictation/english-in-a-minute-play-up`) | Pass | API `403 PREMIUM_REQUIRED`, UI hiện đúng thông báo cần Premium |
| LES-B-03 | Slug không tồn tại (`non-existent-slug-qa-999`) | Pass | API `404`, UI thân thiện có nút `Back to lessons` |
| LES-C-01 | Modal chọn chế độ, sidebar tuần tự, F5 mở đúng đoạn chưa làm đầu tiên | Pass | Các đoạn sau bị khóa tuần tự đến khi hoàn thành đoạn trước |
| LES-D-01 | Dictation: không phân biệt hoa/thường, gợi ý từng từ, cảnh báo dùng gợi ý | Pass | Đạt 100 (0 gợi ý), 40 (6 gợi ý, lần 1), 75 (2 gợi ý, lần 2), 90 (0 gợi ý, lần 3) — khớp 100% công thức |
| LES-D-02 | Dictation: Offline lúc nộp bài | **Fail** (Minor) | Có chặn & hiện lỗi, nhưng sai nội dung (`"Unable to load lesson..."`) — `bug-dictation-offline-submit-wrong-error-message.md` |
| LES-D-03 | Dictation: Race condition bấm nộp (Slow 3G) rồi chuyển sang đoạn 02 | **Fail** (Major) | Kết quả đoạn 03 (`100`) hiện đè lên màn hình đoạn 02 (`90`) — `bug-dictation-race-segment-switch.md` |
| LES-D2-01 | Shadowing: tự tải model AI không modal, nạp từ cache khi F5 | Pass | Bấm ghi âm khi đang tải hiện `"Preparing speech recognition model..."`; F5 nạp cache không tải lại |
| LES-D2-02 | Shadowing: từ chối quyền mic (`NotAllowedError`) | Pass | Hiện thông báo thân thiện, không crash |
| LES-D2-03 | Shadowing: luồng im lặng (WebAudio giả lập) & "Nghe lại đoạn" | **Fail** (Minor) | Whisper chấm `3/100` và nộp luôn; "Nghe lại đoạn" trừ điểm không cảnh báo — `bug-shadowing-silence-hallucination-and-status.md` |
| LES-D3-01 | API Contract: `ATTEMPT_COUNT_INVALID`, `HINT_COUNT_INVALID`, `SHADOWING_SCORE_INVALID`, `AUDIO_RECORDING_REQUIRED`, `FILE_ACCESS_DENIED`, `KEYWORD_INVALID`, `405` | Pass | Không có `500` hay `UNCATEGORIZED_EXCEPTION`; `page=0/-1` trả `200` (kẹp về 1) |
| LES-E-01 | WebSocket `wss://`, header `Authorization: Bearer`, idle proxy timeout | **Fail** (Minor) | Server `heart-beat:0,0` → bị proxy ngắt mỗi ~125s (`1006`), client tự nối lại — `bug-ws-idle-disconnect-125s-no-server-heartbeat.md` |
| LES-E-02 | Luồng XP thật: lần đầu đạt, chưa đạt, làm lại, `DAILY_CHECKIN` | Pass | Xem mục 3 bên dưới (`SEGMENT_DICTATION = +3 XP`, `DAILY_CHECKIN = +5 XP`) |
| LES-E-03 | `level:up` & `BADGE_EARNED` qua WebSocket | Pass | `BADGE_EARNED` hiện chuông đúng; `level:up` (Level 3→4) hoạt động bình thường |
| LES-E-04 | Cô lập người dùng (Free vs Premium) & reject token sai (`ERROR Unauthorized`, `1002`) | Pass | Hoàn toàn cô lập giữa 2 tab/tài khoản |
| LES-F-01 | Đổi ngôn ngữ `EN ↔ VI` khi đang học | **Fail** (Major) | Tải lại bài học và tự nhảy sang đoạn kế tiếp — `bug-lesson-language-switch-reloads-and-jumps-segment.md` |
| LES-G-01 | Responsive `375x812`, Dark mode, A11y (`aria-label`, chip touch) | **Fail** (Minor) | `scrollWidth=375` không tràn ngang, nhưng chip `34px < 44px`, `More options` cứng EN, icon header thiếu `aria-label` — `bug-lesson-a11y-i18n-and-mobile-touch.md` |

**Tổng kết:** 23 kịch bản đã thực thi: **15 Pass / 7 Fail / 1 Khác thiết kế nhẹ** (+ một số ca cần xác nhận bên ngoài phạm vi trình duyệt ở Mục 6).

---

## 2. Danh sách lỗi theo mức độ
- **Major (2):**
  1. [bug-dictation-race-segment-switch.md](bug-dictation-race-segment-switch.md) — Kết quả nộp đoạn hiện nhầm sang đoạn khác khi chuyển đoạn lúc mạng chậm.
  2. [bug-lesson-language-switch-reloads-and-jumps-segment.md](bug-lesson-language-switch-reloads-and-jumps-segment.md) — Đổi ngôn ngữ `EN ↔ VI` làm tải lại bài và nhảy đoạn.
- **Minor (5):**
  3. [bug-ws-idle-disconnect-125s-no-server-heartbeat.md](bug-ws-idle-disconnect-125s-no-server-heartbeat.md) — WebSocket bị proxy ngắt mỗi ~125s (`1006`) do server `heart-beat:0,0`.
  4. [bug-lesson-filter-duplicate-request-on-page-change.md](bug-lesson-filter-duplicate-request-on-page-change.md) — Đổi bộ lọc ở trang > 1 gửi 2 request liên tiếp.
  5. [bug-dictation-offline-submit-wrong-error-message.md](bug-dictation-offline-submit-wrong-error-message.md) — Mất mạng lúc nộp Dictation báo nhầm `"Unable to load lesson..."`.
  6. [bug-lesson-a11y-i18n-and-mobile-touch.md](bug-lesson-a11y-i18n-and-mobile-touch.md) — `More options` cứng EN, Escape không đóng modal, chip mobile `34px`, icon header thiếu `aria-label`.
  7. [bug-shadowing-silence-hallucination-and-status.md](bug-shadowing-silence-hallucination-and-status.md) — Whisper chấm im lặng `3/100` và nộp luôn; "Nghe lại đoạn" trừ điểm không cảnh báo.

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
