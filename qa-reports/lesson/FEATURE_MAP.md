# FEATURE MAP – Lesson Production QA (`https://elingo.pro/lessons`)

## 1. Môi trường Production
- **URL FE:** `https://elingo.pro/lessons` (HTTPS, Cloudflare CDN)
- **Bundle FE:** `/assets/index-BLvxaIHM.js`, `/assets/index-DLPCeZ8e.css`
- **Base API:** `https://api.elingo.pro/api/v1`
- **WebSocket:** `wss://api.elingo.pro/api/v1/ws` (STOMP 1.2)
  - Xác thực: `CONNECT` header `Authorization: Bearer <token>` (không lộ token trên URL).
  - Server `CONNECTED`: `version:1.2`, `heart-beat:0,0`, `user-name:<userId>`. Client gửi `heart-beat:10000,10000`.
  - Subscriptions mặc định: `/user/queue/xp-event`, `/user/queue/errors`, `/user/queue/notifications`.
- **Security headers quan sát được:**
  - `elingo.pro/lessons`: `strict-transport-security: max-age=15552000; includeSubDomains`, `cache-control: public, max-age=0, must-revalidate`. Không thấy `Content-Security-Policy` hay `X-Frame-Options` trên document HTML.
  - `api.elingo.pro`: `access-control-allow-origin: https://elingo.pro`, `access-control-allow-credentials: true`, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `x-request-id`, `strict-transport-security: max-age=15552000; includeSubDomains`.

## 2. Route & API thật (so sánh với tài liệu thiết kế)
- **Route FE:**
  - `/lessons` (danh sách)
  - `/lessons/dictation/:slug`
  - `/lessons/shadowing/:slug`
- **API thật:**
  - `GET /api/v1/cefr-levels`
  - `GET /api/v1/tags`
  - `GET /api/v1/lessons?page=1` (9 bài/trang, tổng 29 bài, 4 trang)
  - `GET /api/v1/lessons/{id}` và `GET /api/v1/lessons/{id}/segments` (theo numeric `lessonId`)
  - `GET /api/v1/lessons/slug/{slug}` và `GET /api/v1/lessons/slug/{slug}/segments` (**Khác tài liệu thiết kế:** tài liệu ghi `GET /lessons/{slug}` nhưng thực tế là `/lessons/slug/{slug}`; gọi `GET /lessons/{slug}` trả `400 PARAM_TYPE_MISMATCH`).
- **Hành vi khác thiết kế / lưu ý đã thấy ở Bước 0:**
  1. Trang `/lessons` khi chưa đăng nhập (guest) vẫn gọi `POST /api/v1/auth/refresh` và nhận `401` gây console error ngay khi tải trang.
  2. Nếu `localStorage` có `user` cũ nhưng refresh token hết hạn, mở thẳng `/lessons` bị redirect về `/`.
  3. Trong Dictation (`english-in-a-minute-zone-out`), các đoạn `02..17` bị khóa (`disabled`) theo thứ tự tuần tự cho đến khi hoàn thành đoạn trước đó.

## 3. Trạng thái ban đầu 2 tài khoản QA (UTC+7, 03/12/2026)
- **Free (`userId: 10`):**
  - Level 1 (`Newbie`), `totalXp: 0`, `xpToNextLevel: 45`
  - Streak: `currentStreak: 0`, `longestStreak: 0`, `checkedInToday: false`
  - Unread notifications: `1`
  - Tiến độ bài học: 29/29 bài `userProgress: null` (chưa làm đoạn nào).
- **Premium (`userId: 5`):**
  - Level 3 (`Explorer`), `totalXp: 87` (cần 13 XP lên Level 4 `Learner`), `progressPercent: 56.7`
  - Streak: `currentStreak: 2`, `longestStreak: 2`, `lastActiveDate: 2026-12-02`, `checkedInToday: false`
  - Unread notifications: `0`
  - Tiến độ bài học: chỉ bài `english-in-a-minute-play-up` (id 32, Premium) có `shadowingProgressPct: 5.56` (đoạn 505 đã làm 1 lần, điểm 5); các bài khác `null`.

## 4. Kế hoạch dùng bài & đoạn chưa đạt
- **Bài Free nhiều đoạn 1:** `english-in-a-minute-zone-out` (id 31, Free, 17 đoạn, `dictationPassScore: 60`, `shadowingPassScore: 55`) → Dùng cho **Phần C, D (Dictation)**:
  - Đoạn 1 (id 488, 6 từ: `"Welcome to English in a minute."`): Test đạt thẳng lần 1 (0 gợi ý → 100 điểm) + XP lần đầu + `DAILY_CHECKIN` cho Free.
  - Đoạn 2 (id 489, 10 từ): Test chưa đạt (40 điểm, 6 gợi ý) → KHÔNG XP → Làm lại đạt (75–95 điểm) → Có XP đúng 1 lần → Làm lại điểm cao hơn → KHÔNG cộng XP thêm.
  - Đoạn 3 (id 490, 2 từ): Test `attemptCount` / làm lại / double-click / mất mạng / race đổi đoạn.
- **Bài Free nhiều đoạn 2:** `english-in-a-minute-pack-rat` (id 30, Free, 15 đoạn) → Dùng cho **Phần D2 (Shadowing)** & **Phần D3 (API contract)** để không đụng tiến độ bài 31.
- **Bài Premium:** `english-in-a-minute-play-up` (id 32, Premium, 18 đoạn, `dictationPassScore: 60`, `shadowingPassScore: 55`):
  - Dùng tài khoản Free test chặn 403 (`LESSON_PREMIUM_REQUIRED`).
  - Dùng tài khoản Premium test Dictation đoạn 1 (id 505) & Shadowing đoạn 2 (id 506) + `DAILY_CHECKIN` cho Premium.
- **Bài tiêu đề/mô tả dài:** `how-to-plant-a-tree-while-two-grown-men-try-to-climb-you-moving-mind-studio` (id 29, Premium) và `how-to-do-wall-runs-tic-tacs-parkour` (id 26, Free).
