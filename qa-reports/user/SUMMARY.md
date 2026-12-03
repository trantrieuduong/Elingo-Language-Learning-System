# Tổng hợp Kết quả Kiểm thử User Profile & Account (Production: `https://elingo.pro`)

Ngày kiểm thử: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP  
Tài khoản sử dụng: Tài khoản QA A (`phien0689@...`) — tên hiển thị đã được khôi phục nguyên trạng (`Phú Hiền Văn`).

---

## 1. Bảng tổng hợp các vấn đề phát hiện

| Mã | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| USR-01 | UserProfilePage | Truy cập `/profile/abc` (`userId` sai định dạng) hiển thị lỗi thô từ backend `"Parameter 'id' should be of type 'Long'"` | Trung bình | Mở | [profile-userid-khong-hop-le-lo-loi-tho-backend.md](./profile-userid-khong-hop-le-lo-loi-tho-backend.md) |
| USR-02 | Routing | Route `/users/:userId` trả về `Không tìm thấy trang` (khác thiết kế; route thật là `/profile/:userId`) | Thấp | Cần xác nhận | [route-users-userid-page-not-found.md](./route-users-userid-page-not-found.md) |
| USR-03 | i18n / A11y | `"1 DAYS STREAK"` chưa dịch ở chế độ Tiếng Việt; Tiếng Anh hiển thị `"1 days"`, `"1 badges earned"`; nút `close`/`visibility` trong modal thiếu `aria-label` | Thấp | Mở | [i18n-streak-so-it-nhieu-va-aria-label-modal.md](./i18n-streak-so-it-nhieu-va-aria-label-modal.md) |

---

## 2. Thống kê theo từng Phần

| Phần | Nội dung | Đã chạy | Đạt | Lỗi / Khác thiết kế | Chưa test được |
|---|---|---|---|---|---|
| Bước 0 | Khám phá route, API `/users/me`, `/users/{id}`, 3 modal | 1 | 1 | 0 | 0 |
| Phần A | `MyProfilePage` & `ProfileCard` (chưa đăng nhập chặn về `/login`, F5) | 4 | 4 | 0 | 0 |
| Phần B | `UserProfilePage` (`/profile/1` ẩn dữ liệu nhạy cảm, `/profile/999999999`, `/profile/abc`, `/profile/5`) | 4 | 2 | 2 (`USR-01`, `USR-02`) | 0 |
| Phần C | `UpdateProfileModal` (validation khoảng trắng, escape XSS, Hủy, Lưu & F5, khôi phục) | 4 | 4 | 0 | 1 *(upload file avatar bị chặn bởi workspace root của MCP `upload_file`; chưa đổi `username` do giới hạn 1 lần/tháng)* |
| Phần D | `UpdateEmailModal` (validation rỗng/sai định dạng/trùng email hiện tại/email đã tồn tại/sai mật khẩu/sai OTP) | 5 | 5 | 0 | 1 *(hoàn tất đổi email thật bằng OTP cần hộp thư email mới)* |
| Phần E | `SetPasswordModal` (validation rỗng/mật khẩu yếu/không khớp/sai mật khẩu cũ) | 4 | 4 | 0 | 2 *(đổi mật khẩu thành công & luồng đặt mật khẩu lần đầu cho tài khoản OAuth chưa có mật khẩu)* |
| Phần F | `ProfileGamificationOverview` (đối chiếu khớp với `/gamification`) & `ProfilePosts` (empty state & click bài viết tới `/community/posts/:id`) | 4 | 4 | 0 | 0 |
| Phần G | Đa ngôn ngữ (`vi`/`en`), Theme sáng/tối (F5 giữ theme), Responsive (`375x812`, `768x1024`, `1440x900`), A11y (`Escape` đóng modal) | 4 | 3 | 1 (`USR-03`) | 0 |
| Phần H | Console & Network (không lỗi JS, không cảnh báo React, không 5xx) | 2 | 2 | 0 | 0 |
| **Tổng** | | **32** | **29** | **3** | **4** |

---

## 3. Screenshots đã lưu
- [profile-my-profile-vi-light-1440x900.png](./screenshots/profile-my-profile-vi-light-1440x900.png)
- [profile-my-profile-en-dark-1440x900.png](./screenshots/profile-my-profile-en-dark-1440x900.png)
- [profile-mobile-en-dark-375x812.png](./screenshots/profile-mobile-en-dark-375x812.png)

---

## 4. Cần xác nhận / Chưa test được trên Production
1. **Route `/users/:userId` vs `/profile/:userId`**: Cần xác nhận tài liệu thiết kế dùng `/profile/:userId`.
2. **Hoàn tất đổi email thật (`PATCH /users/me/email`)**: Chưa có hộp thư email phụ để nhận mã OTP thật; đã kiểm tra đầy đủ luồng validation và thông báo lỗi khi sai OTP/sai mật khẩu.
3. **Đặt mật khẩu lần đầu cho tài khoản OAuth (`POST /users/me/password`)**: Tài khoản kiểm thử đều đã có mật khẩu (`hasPassword: true`), chưa có tài khoản OAuth chưa đặt mật khẩu để test luồng này.
4. **Upload ảnh đại diện (`UpdateProfileModal`)**: Chưa test upload file nhị phân từ máy do giới hạn `workspace roots` của công cụ `upload_file` trong Chrome DevTools MCP; đồng thời chưa test đổi `username` trên production do chính sách *"Username chỉ có thể thay đổi 1 lần mỗi tháng."*
5. **Trường `bio`, `email`, gói `Free/Premium`, ngày tham gia trên `ProfileCard`**: Hiện tại trên production `ProfileCard` chỉ hiển thị avatar, `fullName`, `@username` và nút `Tùy chọn người dùng` (không có `bio` hay thông tin gói/ngày tham gia).
