# Ma trận các trang Admin đồng bộ URL (`useAdminQuerySync`)

> Tài liệu khám phá Bước 0 (chỉ đọc, không sửa code).
> Chính sách chung theo hook `useAdminQuerySync`:
> - **Cập nhật bộ lọc / phân trang:** dùng `window.history.replaceState(window.history.state, '', nextUrl)` (không làm tăng `history.length`, giữ nguyên `history.state`).
> - **Chuyển trang qua sidebar / `onNavigate`:** dùng `window.history.pushState` trong `App.jsx`.
> - **Hiển thị tham số mặc định:** **URL sạch** (`buildAdminQueryString` bỏ qua giá trị `undefined`, `null`, hoặc bằng `defaultValue`).

## Phân nhóm kiểm thử
- **Nhóm 1 (kiểm thử đầy đủ - 3 trang):**
  1. Người dùng (`/admin/users`)
  2. Bộ từ (`/admin/decks`)
  3. Bảng điều khiển (`/admin`, `/admin/dashboard`)
- **Nhóm 2 (kiểm thử nhanh - 13 trang):**
  4. Bài học (`/admin/lessons`)
  5. Quản lý Thẻ (`/admin/tags`)
  6. Cấp độ (`/admin/levels`)
  7. Huy hiệu (`/admin/badges`)
  8. Quản lý XP người dùng (`/admin/user-xp`)
  9. Gói đăng ký (`/admin/plans`)
  10. Lịch sử giao dịch (`/admin/transactions`)
  11. Nhật ký Webhook (`/admin/webhook-logs`)
  12. Bài viết (`/admin/posts`)
  13. Báo cáo vi phạm (`/admin/reports`)
  14. Nhóm học tập (`/admin/groups`)
  15. Cấu hình hệ thống (`/admin/settings/configs`, `/admin/settings`)
  16. Nhật ký hoạt động (`/admin/settings/audit-logs`)

---

## Chi tiết 16 trang Admin

### Nhóm 1 (Kiểm thử đầy đủ)

#### 1. Người dùng (`/admin/users`)
- **Chính sách:** `replaceState` khi đổi bộ lọc/trang; URL sạch (ẩn mặc định).
- **Bảng ánh xạ:**
  | Điều khiển UI | Tham số URL | Kiểu / Giá trị hợp lệ | Mặc định | Ghi chú |
  |---|---|---|---|---|
  | Ô tìm kiếm (debounce 400ms) | `keyword` | string | `""` | Reset page về 1 |
  | Select Vai trò | `role` | string (`USER`, `ADMIN`, ...) | `""` | Reset page về 1 |
  | Select Xác thực | `isVerified` | `""`, `"true"`, `"false"` | `""` | Tri-state boolean; reset page về 1 |
  | Select Trạng thái hoạt động | `isActive` | `""`, `"true"`, `"false"` | `""` | Tri-state boolean; reset page về 1 |
  | Ngày tạo từ | `createdFrom` | `YYYY-MM-DD` | `""` | Reset page về 1 |
  | Ngày tạo đến | `createdTo` | `YYYY-MM-DD` | `""` | Reset page về 1 |
  | Phân trang | `page` | integer >= 1 | `1` | |
- **Chưa đồng bộ / Thừa:** Kiểm tra thực tế `size` (page size) nếu có trên UI, modal chi tiết người dùng.

#### 2. Bộ từ (`/admin/decks`)
- **Chính sách:** `replaceState` khi đổi bộ lọc/trang/tab; URL sạch (ẩn mặc định).
- **Bảng ánh xạ:**
  | Điều khiển UI | Tham số URL | Kiểu / Giá trị hợp lệ | Mặc định | Ghi chú |
  |---|---|---|---|---|
  | Tab chính (Danh sách bộ từ / Card mồ côi) | `tab` | `decks`, `orphanedCards` | `decks` | |
  | Tab con (Hệ thống / Người dùng) | `ownerType` | `SYSTEM`, `USER` | `SYSTEM` | |
  | Ô tìm kiếm (debounce 400ms) | `keyword` | string | `""` | `resetDeps: [debouncedKeyword]` |
  | Select Trạng thái | `status` | string | `""` | Cần kiểm tra reset page khi đổi |
  | Select Gói / Premium | `isPremium` | `""`, `"true"`, `"false"` | `""` | Cần kiểm tra reset page khi đổi |
  | Select Tag | `tagId` | string | `""` | Cần kiểm tra reset page khi đổi |
  | Select CEFR | `cefrId` | string | `""` | Cần kiểm tra reset page khi đổi |
  | Phân trang | `page` | integer >= 1 | `1` | |
- **Chưa đồng bộ / Thừa:** Cần kiểm tra thêm các điều khiển ở tab `orphanedCards` và nút reset page khi đổi `status`, `isPremium`, `tagId`, `cefrId`, `ownerType`, `tab`.

#### 3. Bảng điều khiển (`/admin`, `/admin/dashboard`)
- **Chính sách:** `replaceState` khi đổi tab/ngày/độ chi tiết; URL sạch (ẩn mặc định).
- **Bảng ánh xạ:**
  | Điều khiển UI | Tham số URL | Kiểu / Giá trị hợp lệ | Mặc định | Ghi chú |
  |---|---|---|---|---|
  | Tab chính (Người dùng / Doanh thu / Học tập / Cộng đồng) | `tab` | `users`, `revenue`, `learning`, `community` (kiểm tra thực tế) | `users` (hoặc tab đầu) | |
  | Ngày bắt đầu | `from` | `YYYY-MM-DD` | Mặc định 30 ngày gần nhất | |
  | Ngày kết thúc | `to` | `YYYY-MM-DD` | Hôm nay | |
  | Độ chi tiết (ngày/tuần/tháng) | `granularity` | `DAY`, `WEEK`, `MONTH` (kiểm tra thực tế) | `DAY` | |
- **Chưa đồng bộ / Thừa:** Cần kiểm tra preset 7/30/90 ngày, nút Áp dụng, và các bộ lọc riêng trong từng tab.

---

### Nhóm 2 (Kiểm thử nhanh - 13 trang còn lại)

| STT | Trang | Đường dẫn | Tham số URL & Mặc định | Chính sách | Kết quả 8 bước | Chưa đồng bộ / Ghi chú |
|---|---|---|---|---|---|---|
| 4 | Bài học | `/admin/lessons` | `keyword` (`""`), `status` (`""`), `isPremium` (`""`), `tagId` (`""`), `cefrId` (`""`), `page` (`1`) | replaceState, URL sạch | PASS: 1,2,3*,4,5,8; FAIL: 6 (`?page=2` reset về 1), 7 (`status=FOO` gây 400) | Không có `size` trên UI |
| 5 | Quản lý Thẻ | `/admin/tags` | `q` (`""`) | replaceState, URL sạch | PASS: 1,2,3,4,7,8; N/A: 5,6 (không phân trang) | Không có điều khiển chưa đồng bộ |
| 6 | Cấp độ | `/admin/levels` | `q` (`""`) | replaceState, URL sạch | PASS: 1,2,3,4,7,8; N/A: 5,6 (không phân trang) | Không có điều khiển chưa đồng bộ |
| 7 | Huy hiệu | `/admin/badges` | `condition` (`""`), `q` (`""`) | replaceState, URL sạch | PASS: 1,2,3,4,7,8; N/A: 5,6 (không phân trang) | Không có điều khiển chưa đồng bộ |
| 8 | Quản lý XP người dùng | `/admin/user-xp` | List: `keyword` (`""`), `page` (`1`). Detail (`/admin/user-xp/:id`): `source` (`""`), `fromDate` (`""`), `toDate` (`""`), `sort` (`desc`), `page` (`1`) | replaceState, URL sạch | PASS: 1,2,3*,4,5,7; FAIL: 6 (`?page=2` reset về 1), 8 (lỗi React `useEffect` deps size mismatch) | Lỗi console khi chuyển List ↔ Detail |
| 9 | Gói đăng ký | `/admin/plans` | `q` (`""`), `status` (`ALL`) | replaceState, URL sạch | PASS: 1,2,3,4,7,8; N/A: 5,6 (không phân trang) | Validate `status` tốt (`status=FOO` tự bỏ) |
| 10 | Lịch sử giao dịch | `/admin/transactions` | `keyword` (`""`), `status` (`""`), `planId` (`""`), `userId` (`""`), `createdFrom` (`""`), `createdTo` (`""`), `sort` (`createdAt,desc`), `page` (`1`) | replaceState, URL sạch | PASS: 1,2,3*,4,5,8; FAIL: 6 (`?page=2` reset về 1), 7 (`status=FOO` gây 400) | Không có `size` trên UI |
| 11 | Nhật ký Webhook | `/admin/webhook-logs` | `providerId` (`""`), `transactionId` (`""`), `status` (`""`), `signatureValid` (`""`), `receivedFrom` (`""`), `receivedTo` (`""`), `sort` (`receivedAt,desc`), `page` (`1`) | replaceState, URL sạch | PASS: 1,2,3*,4,5,8; FAIL: 6 (`?page=2` reset về 1), 7 (`status=FOO` gây 400) | Không có `size` trên UI |
| 12 | Bài viết | `/admin/posts` | `tab` (`posts`/`logs`), `postId` (`""`), `keyword` (`""`), `status`, `groupId`, `userId`, `createdFrom`, `createdTo`, `sort` (`createdAt,desc`), `postPage` (`1`), `logPostId`, `logActorType`, `logAction`, `logAiLabel`, `logCreatedFrom`, `logCreatedTo`, `logSort` (`createdAt,desc`), `logPage` (`1`) | replaceState, URL sạch | PASS: 1,2,3,8; FAIL: 4 (rò `postId`/`status` sang `tab=logs`), 7 (`status=FOO` gây 400); N/A: 5,6 (1 trang) | Cần dọn tham số tab cũ khi đổi tab |
| 13 | Báo cáo vi phạm | `/admin/reports` | `status` (mặc định), `targetType` (`""`), `reporterId` (`""`), `targetId` (`""`), `createdFrom` (`""`), `createdTo` (`""`), `sort` (`createdAt,desc`), `page` (`1`) | replaceState, URL sạch | PASS: 1,2,3,4,8; FAIL: 7 (`status=FOO` gây 400); N/A: 5,6 (1 trang) | |
| 14 | Nhóm học tập | `/admin/groups` | `keyword` (`""`), `sort` (`createdAt,desc`), `page` (`1`) | replaceState, URL sạch | PASS: 1,2,3,4,8; FAIL: 7 (`sort=FOO` gây 400); N/A: 5,6 (1 trang) | |
| 15 | Cấu hình hệ thống | `/admin/settings/configs` | `module` (`""`), `q` (`""`) | replaceState, URL sạch | PASS: 1,2,3,4,8; Cần xác nhận: 7 (`module=FOO` giữ trên URL, lọc client 0 dòng); N/A: 5,6 | |
| 16 | Nhật ký hoạt động | `/admin/settings/audit-logs` | `action` (`""`), `targetType` (`""`), `adminId` (`""`), `targetId` (`""`), `fromDate` (`""`), `toDate` (`""`), `page` (`1`) | replaceState, URL sạch | PASS: 1,2,3*,4,5,8; FAIL: 6 (`?page=2` reset về 1), 7 (`action=FOO` gây 400) | |
