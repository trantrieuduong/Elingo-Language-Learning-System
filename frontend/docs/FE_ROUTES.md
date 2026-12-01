# FE_ROUTES.md — Elingo Frontend Route Structure

> Tài liệu này định nghĩa toàn bộ route structure của Elingo Frontend.
> Custom router được implement trong `src/App.jsx` (không dùng React Router).
> Cập nhật file này mỗi khi thêm route mới.
>
> **Nguồn kiểm chứng:** route hiện tại được xác định từ `AUTH_PATHS`, `PRIVATE_USER_PATHS` và `renderContent()` trong `src/App.jsx`. Route dự kiến phải ghi rõ là planned, không đưa vào guard trước khi có page.

---

## 1. Route Map Hiện Tại

> **Trạng thái implementation:** Landing, auth routes, `/decks`, `/lessons`, `/premium`, `/premium/my-subscription` ở mục 1.1 đã có page thực. Các private/admin route bên dưới hiện được guard nhưng đa số vẫn render `PlaceholderPage` trong `App.jsx`; tên component trong bảng là target khi module tương ứng được triển khai.

### 1.1 Public Routes (Không cần đăng nhập)

| Path | Component | Module | Ghi chú |
|---|---|---|---|
| `/` | `LandingPage` | `home/pages/` | Trang chủ |
| `/login` | `LoginPage` | `auth/pages/` | Đăng nhập |
| `/signup` | `SignupPage` | `auth/pages/` | Đăng ký |
| `/account-verification` | `AccountVerificationPage` | `auth/pages/` | Xác thực email bằng OTP; nhận email qua history state |
| `/decks` | `DeckListPage` | `vocabulary/pages/` | Trang bộ từ công khai gồm tab bộ từ hệ thống và bộ từ cộng đồng; tab bộ từ của tôi chỉ hiển thị và tải dữ liệu khi đã đăng nhập |
| `/lessons` | `LessonListPage` | `learning/lesson/pages/` | Danh sách bài học công khai |
| `/premium` | `PremiumListPage` | `premium/pages/PremiumListPage/` | Danh sách gói Premium đang hoạt động, xem được khi chưa đăng nhập |
| `/premium/my-subscription` | `MySubscriptionPage` | `premium/pages/MySubscriptionPage/` | Gói Premium đang đăng ký và lịch sử giao dịch của user đang đăng nhập |

**Planned, chưa tạo route/page:** `/forgot-password`, `/reset-password`.

### 1.2 Private User Routes (Cần đăng nhập — role: USER)

| Path | Component | Module | Ghi chú |
|---|---|---|---|
| `/dashboard` | `DashboardPage` | `user/pages/` | Trang chính sau đăng nhập |
| `/lessons` | `LessonListPage` | `learning/lesson/pages/` | Kho bài học (chọn chế độ bằng modal, không có trang chi tiết riêng) |
| `/lessons/dictation/:slug` | `DictationPage` | `learning/dictation/pages/` | Nghe chép chính tả (định danh theo slug) |
| `/lessons/shadowing/:slug` | `ShadowingPage` | `learning/shadowing/pages/` | Luyện nói đuổi (định danh theo slug) |
| `/decks/:deckSlug` | `FlashcardStudyPage` | `learning/flashcard/pages/` | Học flashcard của một bộ từ (bắt buộc đăng nhập) |
| `/decks/:deckId/topics` | `TopicListPage` | `vocabulary/pages/` | Quản lý các chủ đề thuộc bộ từ và các thẻ thuộc chủ đề được chọn, bắt buộc đăng nhập |
| `/flashcards` | `FlashcardListPage` | `learning/flashcard/pages/` | Danh sách flashcard đã star và hidden, hỗ trợ unstar |
| `/review` | `FlashcardReviewPage` | `learning/flashcard/pages/` | Ôn tập flashcard đến hạn (giới hạn 100 flashcard/1 ngày) |
| `/battle` | `BattleLobbyPage` | `battle/pages/` | Sảnh chờ thi đấu |
| `/battle/play/:matchId` | `BattlePlayPage` | `battle/pages/` | Màn hình thi đấu (WebSocket/STOMP: đếm ngược, câu hỏi trắc nghiệm/tự luận, bảng điểm, màn kết thúc) |
| `/battle/history` | `BattleHistoryPage` | `battle/pages/` | Lịch sử đấu & thống kê cá nhân (REST) |
| `/battle/history/:matchId` | `BattleMatchDetailPage` | `battle/pages/` | Chi tiết kết quả từng vòng của một trận đấu (REST) |
| `/speaking` | `SpeakingLobbyPage` | `speaking/pages/` | Sảnh phòng luyện nói: danh sách phòng công khai, tạo phòng, vào bằng mã (REST + WebSocket) |
| `/speaking/history` | `SpeakingHistoryPage` | `speaking/pages/` | Lịch sử phòng luyện nói đã rời: tổng kết, lọc, phân trang và vào lại phòng còn mở |
| `/speaking/room/:code` | `SpeakingRoomPage` | `speaking/pages/` | Phòng luyện nói (WebSocket; WebRTC audio ở FE2) |
| `/community` | `CommunityFeedPage` | `community/pages/` | Feed cộng đồng (Bảng tin) |
| `/community/groups` | `PostGroupPage` | `community/pages/` | Danh sách nhóm bài viết cộng đồng |
| `/community/my-posts` | `CommunityMyPostsPage` | `community/pages/` | Bài viết của tôi |
| `/community/posts/:postId` | `PostDetailPage` | `community/pages/` | Chi tiết bài viết từ Community Feed và My Feed |
| `/gamification` | `GamificationPage` | `gamification/pages/GamificationPage/` | Tổng quan thành tích, streak, huy hiệu & lộ trình cấp độ |
| `/leaderboard` | `LeaderboardPage` | `gamification/pages/LeaderboardPage/` | Bảng xếp hạng & lịch sử |
| `/progress` | `ProgressPage` | `progress/pages/` | Tiến độ học tập cá nhân |
| `/premium/my-subscription` | `MySubscriptionPage` | `premium/pages/` | Gói Premium của tôi |
| `/reports` | `ReportPage` | `report/pages/` | Danh sách báo cáo của tôi |
| `/profile` | `MyProfilePage` | `user/pages/` | Trang cá nhân (own) |
| `/profile/:userId` | `UserProfilePage` | `user/pages/` | Trang cá nhân người dùng khác |

### 1.3 Admin Routes (Cần đăng nhập — role: ADMIN)

| Path | Component | Module | Ghi chú |
|---|---|---|---|
| `/admin` | `AdminDashboardPage` | `admin/pages/dashboard/` | Dashboard admin |
| `/admin/users` | `AdminUserListPage` | `admin/pages/user/` | Quản lý người dùng |
| `/admin/users/:userId` | `AdminUserDetailPage` | `admin/pages/user/` | Chi tiết user |
| `/admin/lessons` | `LessonListPage` | `admin/pages/LessonManagementPage/` | Quản lý bài học (tạo/sửa qua `LessonFormModal`) |
| `/admin/lessons/:lessonId` | `LessonDetailPage` | `admin/pages/LessonManagementPage/` | Chi tiết bài học & quản lý segment (khớp regex trong `modules/admin/routes.jsx`, điều hướng bằng `onNavigate`) |
| `/admin/flashcards` | `AdminFlashcardListPage` | `admin/pages/flashcard/` | Quản lý flashcard |
| `/admin/vocabulary` | `AdminVocabularyListPage` | `admin/pages/vocabulary/` | Quản lý từ vựng |
| `/admin/premium` | `AdminPremiumListPage` | `admin/pages/premium/` | Quản lý gói Premium |
| `/admin/reports` | `AdminReportListPage` | `admin/pages/report/` | Xử lý báo cáo vi phạm |
| `/admin/community` | `AdminCommunityPage` | `admin/pages/community/` | Kiểm duyệt cộng đồng |

>  **Ghi chú module `notification`**: Module này được mô tả trong `frontend-architecture.md` nhưng chưa có folder trong skeleton hiện tại. Khi implement, tạo `src/modules/notification/` với cấu trúc chuẩn.

---

## 2. Route Structure Trong App.jsx

### 2.1 Simple Routes — switch/case

```jsx
switch (path) {
  case '/':      return <LandingPage onNavigate={navigate} />
  case '/login': return <LoginPage onNavigate={navigate} />
  // ...
}
```

### 2.2 Dynamic Routes — regex matching

```jsx
// Pattern: /decks/:deckSlug
const match = path.match(/^\/decks\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)
if (match) {
  return <FlashcardStudyPage deckSlug={match[1]} onNavigate={navigate} />
}
```

### 2.3 Prefix Routes — startsWith

```jsx
if (path.startsWith('/admin')) {
  return <AdminLayout onNavigate={navigate} currentPath={path} />
}
```

---

## 3. Route Guard Logic (trong App.jsx)

```
Loading → hiện app-loading-screen
Không có user + private route → navigate('/login')
User role ADMIN + non-admin path → navigate('/admin')
User role USER + /admin/* → navigate('/dashboard')
```

### 3.1 Public Paths (không redirect khi chưa đăng nhập)

- `AUTH_PATHS` chứa các route xác thực; user đã đăng nhập được chuyển sang dashboard phù hợp role.
- `PRIVATE_USER_PATHS` chứa các route cần đăng nhập role USER.
- Các route khác, bao gồm `/premium`, được truy cập công khai với khách và USER. `/premium/my-subscription` vẫn nằm trong `PRIVATE_USER_PATHS`.
- Guard quản trị chung vẫn chuyển ADMIN khỏi các route không thuộc `/admin/*`.

---

## 4. Query Params Convention

| Route | Query Param | Ví dụ | Dùng cho |
|---|---|---|---|
| Trang list | `?page=&limit=&q=` | `/learning?page=2&q=grammar` | Phân trang + tìm kiếm |

---

## 5. Quy Tắc Thêm Route Mới

### 5.1 Quy trình

1. **Thêm path và render page** vào đúng nhóm trong `renderContent()` của `App.jsx`
2. Với route auth-only, cập nhật `AUTH_PATHS`; route public không thêm vào `PRIVATE_USER_PATHS`
3. **Cập nhật `PRIVATE_USER_PATHS`** nếu là private route (để route guard biết)
4. **Tạo page component** trong đúng module: `modules/moduleName/pages/PageName.jsx`
5. **Tạo CSS file** cùng thư mục: `modules/moduleName/pages/PageName.css`
6. **Cập nhật file này** (FE_ROUTES.md) với route mới

### 5.2 Quy tắc path

- **Lowercase, kebab-case**: `/speaking-rooms` không phải `/SpeakingRooms`
- **Plural nouns** cho list: `/lessons`, `/flashcards`, `/users`
- **:param** cho dynamic segment — ID trong URL là UUID hoặc MongoDB ObjectId
- **Prefix theo domain**: `/admin/*` cho tất cả admin pages

### 5.3 Không được làm

- KHÔNG dùng React Router — thêm route bằng switch/case hoặc regex trong `renderContent()`
- KHÔNG navigate trực tiếp trong component — luôn nhận `onNavigate` prop
- KHÔNG tạo route trùng lặp với route đã có

---

## 6. Layout Mapping

| Route nhóm | Layout | Header | Footer |
|---|---|---|---|
| Public routes (`/`, `/login`...) | Public |  `<Header>` |  `<Footer>` |
| Private user routes (`/dashboard`...) | Public |  `<Header>` |  `<Footer>` |
| Admin routes (`/admin/*`) | Placeholder tạm thời; dùng `<AdminLayout>` khi admin module được triển khai | Admin sidebar riêng |  |

---

## 7. Realtime Routes

Hai module dùng kết nối realtime cần context riêng:

| Route | Protocol | Context |
|---|---|---|
| `/battle/play` | WebSocket (Socket.io) | `BattleSocketContext` |
| `/speaking/:roomId` | WebRTC + WebSocket signaling | `SpeakingRoomContext` _(chưa tạo)_ |

> Context của battle và speaking nên wrap chỉ các route cần dùng, không wrap toàn app.
