# FEATURE MAP — Học tập > Từ vựng (Phía Người học)

- **Ngày khảo sát**: 2026-11-28
- **URL gốc**: `http://localhost:5173/decks`
- **Tài khoản khảo sát**: Chưa đăng nhập & `qa0001` (Free)

---

## 1. Các Route liên quan (Frontend SPA)

| Route | Component | Yêu cầu đăng nhập | Mô tả |
|---|---|---|---|
| `/decks` | `DeckListPage` | Không | Danh sách bộ từ (3 tab: Bộ từ hệ thống, Bộ từ cộng đồng, Bộ từ của tôi khi đã đăng nhập) |
| `/decks/:deckId/topics` | `TopicListPage` | Có (`PRIVATE_USER_PATHS`) | Danh sách chủ đề trong bộ từ |
| `/decks/:deckSlug` | `FlashcardStudyPage` | Có (`PRIVATE_USER_PATHS`) | Màn hình học flashcard theo bộ/chủ đề |
| `/review` | `FlashcardReviewPage` | Có (`PRIVATE_USER_PATHS`) | Hàng đợi thẻ flashcard đến hạn ôn tập (SRS) |
| `/gamification` | `GamificationPage` | Có (`PRIVATE_USER_PATHS`) | Tổng quan XP, Cấp độ, Streak, Huy hiệu, Bảng xếp hạng |
| `/login` | `LoginPage` | Không (auth-only) | Đăng nhập |
| `/dashboard` | `PlaceholderPage` | Có | Trang đích mặc định sau khi đăng nhập (hiện đang là placeholder) |

---

## 2. Các API REST liên quan (Context path: `http://localhost:8080/api/v1`)

### 2.1. Danh sách bộ từ & Bộ lọc
| Method | Endpoint | Tham số | Mô tả |
|---|---|---|---|
| `GET` | `/decks` | `page`, `size`, `sort`, `ownerType` (`SYSTEM` \| `USER`), `tagIds`, `cefrLevelIds`, `q` | Lấy danh sách bộ từ công khai |
| `GET` | `/decks/{deckId}` | `deckId` | Lấy chi tiết bộ từ |
| `GET` | `/users/me/decks` | — | Lấy danh sách bộ từ của tôi (lọc/phân trang ở client) |
| `GET` | `/tags` | — | Lấy danh sách tag (hiển thị dưới nhãn "Chủ đề" trên UI) |
| `GET` | `/cefr-levels` | — | Lấy danh sách cấp độ CEFR (`A1`..`C2`) |

### 2.2. Chủ đề & Học Flashcard
| Method | Endpoint | Tham số / Body | Mô tả |
|---|---|---|---|
| `GET` | `/decks/slug/{deckSlug}/topics` | `deckSlug` | Lấy danh sách chủ đề theo slug bộ từ |
| `GET` | `/decks/{deckId}/topics` | `deckId` | Lấy danh sách chủ đề theo ID bộ từ |
| `GET` | `/topics/{topicId}/cards` | `topicId` | Lấy danh sách thẻ trong chủ đề |
| `POST` | `/flashcards/{cardId}/srs` | Body: `{ grade }` (`0..3`) | Gửi đánh giá ôn tập SRS |
| `PUT` | `/flashcards/stars` | Body: `{ cardId, starred }` | Gắn/bỏ sao thẻ |
| `PUT` | `/flashcards/hidden` | Body: `{ cardId, hidden }` | Ẩn/bỏ ẩn thẻ |
| `GET` | `/flashcards/due` | `limit` (mặc định `100`) | Lấy hàng đợi thẻ đến hạn ôn tập |

### 2.3. Gamification & Thông báo
| Method | Endpoint | Tham số | Mô tả |
|---|---|---|---|
| `GET` | `/users/{userId}/badges` | `userId` | Lấy danh sách huy hiệu |
| `GET` | `/users/me/levels` / `/users/{userId}/levels` | — | Lấy tiến độ cấp độ và XP |
| `GET` | `/users/me/rank` | `periodType` (`WEEKLY` \| `MONTHLY`) | Lấy thứ hạng cá nhân |
| `GET` | `/users/me/streaks` / `/users/{userId}/streaks` | `year`, `month` | Lấy thông tin streak và lịch check-in |
| `GET` | `/notifications` | `page`, `size` | Lấy danh sách thông báo |
| `GET` | `/notifications/unread-count` | — | Lấy số thông báo chưa đọc |
| `PATCH` | `/notifications/{id}/read` | `id` | Đánh dấu đã đọc 1 thông báo |
| `PATCH` | `/notifications/read-all` | — | Đánh dấu đã đọc tất cả |

---

## 3. Kết nối WebSocket (STOMP)

- **URL kết nối**: `ws://localhost:8080/api/v1/ws` (không chứa token trên URL).
- **Xác thực**: Truyền qua STOMP `CONNECT` header: `Authorization: Bearer ***JWT***` (lấy từ `localStorage.getItem('accessToken')`).
- **Heartbeat**: Client gửi `heart-beat:10000,10000`; Server phản hồi `CONNECTED` với `heart-beat:0,0`, `user-name:92`.
- **Các destination đang SUBSCRIBE**:
  1. `sub-0`: `/user/queue/xp-event` — Nhận sự kiện cộng XP (`event: "xp:gained"`, `data.xpGained`).
  2. `sub-1`: `/user/queue/errors` — Nhận lỗi socket chung (`SocketErrorContext`).
  3. `sub-2`: `/user/queue/notifications` — Nhận thông báo realtime (`event: "notification:new"`, `data: { id, ... }`).
- **Vòng đời kết nối**:
  - Chưa đăng nhập: Không mở kết nối WebSocket (`0` kết nối).
  - Sau khi đăng nhập: Mở duy nhất `1` kết nối WebSocket, subscribe mỗi destination `1` lần; giữ nguyên khi điều hướng SPA.
  - Reconnect delay cấu hình ở client: `3000ms` (`reconnectDelay: 3000`).
