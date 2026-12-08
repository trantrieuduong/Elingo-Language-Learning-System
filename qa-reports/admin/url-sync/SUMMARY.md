# Báo cáo tổng hợp kiểm thử đồng bộ trạng thái lọc/phân trang với URL (`useAdminQuerySync`)

- **Môi trường đã kiểm thử:** Dev server (`http://localhost:5173/admin`, React StrictMode bật), Google Chrome qua Chrome DevTools MCP, tài khoản admin test (`Triều Dương Trần`).
- **Chế độ kiểm thử:** Chỉ đọc (không lưu/xóa/tạo mới/đổi trạng thái dữ liệu).

---

## 1. Bảng kết quả 16 trang × các kịch bản

### Nhóm 1 (Kiểm thử đầy đủ)

| Trang | A (Cơ bản) | B (Boolean/Enum) | C (Reset page/Debounce) | D (History/Back) | E (Tham số bẩn/XSS) | F (Ngày/Tab) | G (UI/Mobile/Tabs) |
|---|---|---|---|---|---|---|---|
| **1. Người dùng** (`/admin/users`) | **FAIL** (A3, A4 mất `page=2`; A1, A2, A5, A6 PASS) | **PASS** (`isVerified`, `isActive` tri-state; `vi↔en` PASS) | **FAIL** (C1 `?page=3` reset về 1; C2..C6 PASS) | **FAIL** (D2 Back mất `page=2`; D1, D3..D6 PASS) | **FAIL** (E3 `role=FOO_BAR`, E4 ngày sai gây 400; E5 XSS PASS) | N/A | **PASS** (G1, G2, G3, G4, G5) |
| **2. Bộ từ** (`/admin/decks`) | **FAIL** (A3 `?page=2` reset về 1) | **PASS** (`isPremium=false`, `vi↔en`) | **FAIL** (C1 `?page=2` reset về 1) | **PASS** (replaceState; chi tiết → Back PASS) | **FAIL** (`status=FOO` gây 400; `tab/ownerType/isPremium/page` bẩn PASS) | **FAIL** (F.5 đổi sang `Orphaned Cards` rò tham số `Decks List`) | PASS |
| **3. Bảng điều khiển** (`/admin`) | **PASS** | **PASS** | N/A | **PASS** (replaceState, Back/Forward tab PASS) | **FAIL** (`from=2026-02-31`, `from > to` gây 400; `tab/granularity` bẩn PASS) | **FAIL** (F.2 mất highlight `Last 7 days` sau F5; F.1, F.3, F.4 PASS) | **PASS** (G1, G4) |

### Nhóm 2 (Kiểm thử nhanh 8 bước)

| STT | Trang | (1) Đổi lọc → URL | (2) Reload F5 | (3) Link trực tiếp | (4) Sidebar/Back | (5) Trang 2+ đổi lọc → 1 | (6) Mở thẳng `?page=2+` | (7) Tham số sai/XSS | (8) Console sạch |
|---|---|---|---|---|---|---|---|---|---|
| 4 | `/admin/lessons` | PASS | PASS | PASS* | PASS | PASS | **FAIL** (reset về 1) | **FAIL** (`status=FOO` → 400) | PASS |
| 5 | `/admin/tags` | PASS | PASS | PASS | PASS | N/A | N/A | PASS | PASS |
| 6 | `/admin/levels` | PASS | PASS | PASS | PASS | N/A | N/A | PASS (XSS an toàn) | PASS |
| 7 | `/admin/badges` | PASS | PASS | PASS | PASS | N/A | N/A | PASS | PASS |
| 8 | `/admin/user-xp` | PASS | PASS | PASS* | PASS | PASS | **FAIL** (reset về 1) | PASS | **FAIL** (`useEffect` deps size mismatch) |
| 9 | `/admin/plans` | PASS | PASS | PASS | PASS | N/A | N/A | PASS (`status=FOO` tự bỏ) | PASS |
| 10 | `/admin/transactions` | PASS | PASS | PASS* | PASS | PASS | **FAIL** (reset về 1) | **FAIL** (`status=FOO` → 400) | PASS |
| 11 | `/admin/webhook-logs` | PASS | PASS | PASS* | PASS | PASS | **FAIL** (reset về 1) | **FAIL** (`status=FOO` → 400) | PASS |
| 12 | `/admin/posts` | PASS | PASS | PASS | **FAIL** (rò param sang `logs`) | N/A | N/A | **FAIL** (`status=FOO` → 400) | PASS |
| 13 | `/admin/reports` | PASS | PASS | PASS | PASS | N/A | N/A | **FAIL** (`status=FOO` → 400) | PASS |
| 14 | `/admin/groups` | PASS | PASS | PASS | PASS | N/A | N/A | **FAIL** (`sort=FOO` → 400) | PASS |
| 15 | `/admin/settings/configs` | PASS | PASS | PASS | PASS | N/A | N/A | Cần xác nhận (`module=FOO` giữ URL) | PASS |
| 16 | `/admin/settings/audit-logs` | PASS | PASS | PASS* | PASS | PASS | **FAIL** (reset về 1) | **FAIL** (`action=FOO` → 400) | PASS |

*(Ghi chú: `PASS*` ở cột 3 là pass với tham số bộ lọc; riêng tham số `page >= 2` bị reset về 1 ở cột 6).*

---

## 2. Danh sách lỗi theo mức độ

### Major (3 lỗi)
1. [Mở thẳng URL hoặc Back về trang có page > 1 bị tự động reset về page=1 trên dev server](./bug-mount-reset-page-strictmode.md) — Ảnh hưởng 7/7 trang có đủ dữ liệu phân trang (`/admin/users`, `/admin/decks`, `/admin/lessons`, `/admin/user-xp`, `/admin/transactions`, `/admin/webhook-logs`, `/admin/settings/audit-logs`).
2. [Tham số enum, sort và ngày tháng không hợp lệ trên URL không được lọc bỏ, gây lỗi HTTP 400](./bug-invalid-enum-and-date-params-400.md) — Ảnh hưởng 10 trang (`/admin/users`, `/admin/decks`, `/admin`, `/admin/lessons`, `/admin/transactions`, `/admin/webhook-logs`, `/admin/posts`, `/admin/reports`, `/admin/groups`, `/admin/settings/audit-logs`).
3. [Lỗi React useEffect dependency array đổi kích thước khi chuyển giữa /admin/user-xp và /admin/user-xp/:id](./bug-user-xp-useeffect-deps-size-mismatch.md) — Lỗi Console React khi chuyển từ danh sách XP sang chi tiết XP và ngược lại.

### Minor (3 lỗi)
4. [Chuyển sang tab Orphaned Cards trên trang Bộ từ không dọn các tham số lọc của Decks List khỏi URL](./bug-decks-orphaned-tab-param-leak.md)
5. [Chuyển từ tab Post Moderation sang Moderation Logs trên /admin/posts làm rò tham số giữa hai tab](./bug-posts-logs-tab-param-leak.md)
6. [Bảng điều khiển (/admin) mất trạng thái tô sáng nút preset ngày (Last 7 days / 90 days) sau khi F5 reload](./bug-dashboard-preset-highlight-lost-after-reload.md)

---

## 3. Chính sách thực tế của 16 trang và các điều khiển chưa đồng bộ

- **Chính sách cập nhật lịch sử:** Tất cả 16 trang đều dùng `window.history.replaceState` khi đổi bộ lọc/tab/phân trang (`history.length` không tăng, `history.state` được giữ nguyên) và `window.history.pushState` khi chuyển trang qua sidebar (`App.jsx`).
- **Chính sách tham số mặc định:** Tất cả 16 trang đều áp dụng **URL sạch** (bỏ qua giá trị rỗng hoặc trùng `defaultValue`, không để dấu `?` thừa, giữ nguyên `#hash`).
- **Các điều khiển chưa đồng bộ / khác biệt:**
  - `size` (số dòng mỗi trang): Không có điều khiển `size` trên giao diện của các trang danh sách (mặc định cố định `size=20`).
  - Nút preset ngày (`Last 7 days`, `Last 90 days`) trên `/admin`: Không lưu tham số preset riêng (chỉ lưu `from`/`to` tuyệt đối), dẫn tới mất trạng thái tô sáng sau F5.
  - Modal chi tiết trên `/admin/users` (`View Details`): Không đồng bộ URL (F5 sẽ đóng modal và giữ nguyên bộ lọc danh sách). Ngược lại, modal chi tiết trên `/admin/posts` có đồng bộ `postId` lên URL và khôi phục được sau F5.

---

## 4. Cần xác nhận & Phần chưa kiểm tra được

1. **Bản preview build (`npm run build && npm run preview` trên cổng `4173`):** Đã build thành công `frontend/dist`, nhưng khi chạy `vite preview --port 4173`, backend (`http://localhost:8080/api/v1/auth/refresh`) từ chối CORS preflight cho origin `http://localhost:4173` và chuyển hướng về `/login`. Do đó chưa xác nhận được lỗi reset `page > 1` khi mount có biến mất trên bản build production (tắt StrictMode) hay không.
2. **Phần E.8 (Link trực tiếp khi chưa đăng nhập & tài khoản không phải admin):** Chưa thực thi trực tiếp trên trình duyệt để tránh làm mất phiên đăng nhập admin test hiện có. *(Ghi nhận thêm từ mã nguồn [App.jsx](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/frontend/src/App.jsx#L135-L157): `currentPath` chỉ đọc `window.location.pathname` nên `returnTo` không kèm query string và tài khoản `ADMIN` sau khi đăng nhập luôn được điều hướng về `/admin`).*
3. **Trang `/admin/settings/configs` với `?module=FOO`:** `module=FOO` không gây lỗi HTTP 400 (vì lọc phía client), nhưng vẫn giữ trên URL trong khi select hiển thị `All Modules` và bảng trả 0 dòng — cần xác nhận có cần thêm `allowedValues` cho `module` không.
4. **Chuỗi tìm kiếm > 500 ký tự trên `/admin/users`:** Round-trip URL/UI bình thường nhưng backend trả HTTP 400 — cần xác nhận giới hạn độ dài tối đa từ backend.
