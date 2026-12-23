# Tổng hợp Kết quả Kiểm thử User Profile & Account (Production: `https://elingo.pro`)

Ngày kiểm thử: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP  
Tài khoản sử dụng: Tài khoản QA A (`phien0689@...`) — tên hiển thị đã được khôi phục nguyên trạng (`Phú Hiền Văn`).

---

## 1. Bảng tổng hợp Test Case

| ID | Nhóm chức năng | Kịch bản kiểm thử | Kết quả | Ghi chú |
|---|---|---|---|---|
| USE-01 | Khám phá & API | Khám phá route (`/profile`, `/profile/:userId`), API `GET /users/me`, `GET /users/{id}`, 3 modal thao tác | Pass | Xác nhận `ProfileCard` chỉ có avatar, `fullName`, `@username`, `Tùy chọn người dùng` |
| USE-02 | MyProfilePage | Truy cập `/profile` khi chưa đăng nhập | Pass | Tự động redirect về `/login` |
| USE-03 | MyProfilePage | Hiển thị `ProfileCard` của chính mình sau khi đăng nhập | Pass | Hiển thị đúng `Phú Hiền Văn`, `@u021163e3792b4`, avatar |
| USE-04 | MyProfilePage | F5 (reload) tại `/profile` | Pass | Giữ nguyên phiên và dữ liệu hồ sơ |
| USE-05 | MyProfilePage | Mở menu `Tùy chọn người dùng` trên `MyProfilePage` | Pass | Hiển thị đủ 3 tùy chọn: `Chỉnh sửa hồ sơ`, `Cập nhật email`, `Đổi mật khẩu` |
| USE-06 | UserProfilePage | Truy cập hồ sơ công khai của người khác (`/profile/1`, `/profile/5`) | Pass | Chỉ trả 4 trường công khai (`id`, `username`, `fullName`, `avatarUrl`), ẩn `email`/`role`/`hasPassword`; menu chỉ có `Báo cáo` |
| USE-07 | UserProfilePage | Truy cập `/profile/999999999` (`userId` không tồn tại) | Pass | Hiển thị trạng thái không tìm thấy thân thiện |
| USE-08 | UserProfilePage | Truy cập `/profile/abc` (`userId` sai định dạng) | Fail | Hiển thị lỗi thô từ backend: `"Parameter 'id' should be of type 'Long'"` |
| USE-09 | Routing | Truy cập trực tiếp `/users/:userId` theo tài liệu thiết kế | Fail (Cần xác nhận) | Trả về `Không tìm thấy trang` (route thật là `/profile/:userId`) |
| USE-10 | UpdateProfileModal | Nhập khoảng trắng / bỏ trống `Họ và tên` khi lưu | Pass | Chặn validation hợp lệ |
| USE-11 | UpdateProfileModal | Nhập chuỗi XSS (`<b>x</b>`, `<img src=x>`) vào `Họ và tên` | Pass | Render nguyên văn dạng text, không thực thi script |
| USE-12 | UpdateProfileModal | Bấm `Hủy` / đóng modal khi đã sửa dữ liệu nhưng không lưu | Pass | Không gọi API cập nhật, giữ nguyên tên cũ |
| USE-13 | UpdateProfileModal | Sửa `Họ và tên` hợp lệ → Lưu → F5 → khôi phục lại tên gốc (`Phú Hiền Văn`) | Pass | Cập nhật thành công và bền vững sau F5 |
| USE-14 | UpdateProfileModal | Kiểm tra ghi chú giới hạn đổi `Username` | Pass | Hiển thị rõ: `"Username chỉ có thể thay đổi 1 lần mỗi tháng."` |
| USE-15 | UpdateEmailModal | Bỏ trống / nhập email sai định dạng | Pass | Chặn client-side với thông báo lỗi hợp lệ |
| USE-16 | UpdateEmailModal | Nhập email trùng với email hiện tại | Pass | Báo lỗi không hợp lệ / trùng email |
| USE-17 | UpdateEmailModal | Nhập email đã tồn tại trên hệ thống | Pass | API trả lỗi và UI hiển thị thông báo phù hợp |
| USE-18 | UpdateEmailModal | Nhập sai mật khẩu xác nhận khi gửi OTP đổi email | Pass | API từ chối và báo sai mật khẩu |
| USE-19 | UpdateEmailModal | Nhập sai mã OTP khi xác nhận đổi email | Pass | Báo lỗi mã OTP không đúng |
| USE-20 | SetPasswordModal | Bỏ trống các trường mật khẩu và submit | Pass | Chặn validation trường bắt buộc |
| USE-21 | SetPasswordModal | Nhập mật khẩu mới yếu (không đạt rule độ dài/ký tự) | Pass | Chặn với thông báo rule mật khẩu |
| USE-22 | SetPasswordModal | Mật khẩu mới và xác nhận mật khẩu không khớp | Pass | Báo lỗi không khớp |
| USE-23 | SetPasswordModal | Nhập sai mật khẩu hiện tại | Pass | API trả lỗi sai mật khẩu hiện tại |
| USE-24 | Gamification & Posts | Đối chiếu `ProfileGamificationOverview` (Level, XP, Streak, Badges) với `/gamification` | Pass | Số liệu khớp 100% giữa `/profile` và `/gamification` |
| USE-25 | Gamification & Posts | Kiểm tra tab Bài viết trên hồ sơ khi có bài viết & empty state | Pass | Hiển thị đúng danh sách hoặc empty state |
| USE-26 | Gamification & Posts | Bấm vào bài viết trên hồ sơ để điều hướng chi tiết | Pass | Chuyển đúng sang `/community/posts/:id` |
| USE-27 | Đa ngôn ngữ (`vi`/`en`) | Kiểm tra nhãn, số ít/số nhiều trên `ProfileCard` và Gamification ở `VI` & `EN` | Fail | `"1 DAYS STREAK"` chưa dịch ở `VI`; `EN` hiển thị `"1 days"`, `"1 badges earned"` |
| USE-28 | Theme sáng/tối | Chuyển Light ↔ Dark mode trên `/profile` và F5 kiểm tra giữ theme | Pass | Giữ đúng theme, tương phản tốt |
| USE-29 | Responsive | Kiểm tra giao diện ở `1440x900`, `768x1024`, `375x812` | Pass | Không tràn ngang, bố cục co giãn hợp lý |
| USE-30 | Accessibility | Đóng các modal (`UpdateProfile`, `UpdateEmail`, `SetPassword`) bằng `Escape` và kiểm tra `aria-label` nút `close`/`visibility` | Fail | Đóng bằng `Escape` hoạt động, nhưng nút `close`/`visibility` trong modal thiếu `aria-label` |
| USE-31 | Kỹ thuật | Kiểm tra Console trong các luồng Profile & Modal | Pass | Không có lỗi đỏ JS hay cảnh báo React |
| USE-32 | Kỹ thuật | Kiểm tra Network trong suốt quá trình kiểm thử | Pass | Không có lỗi `5xx` từ server |

**Tổng kết:** 32 test case đã thực thi (**28 Pass / 4 Fail** *(3 issue)*), còn 4 luồng chưa test được trên production (upload avatar, đổi email thật bằng OTP, đổi username, đặt mật khẩu lần đầu OAuth).

---

## 2. Bảng tổng hợp các vấn đề phát hiện (Test Case Fail)

| Mã TC | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| USE-08 | UserProfilePage | Truy cập `/profile/abc` (`userId` sai định dạng) hiển thị lỗi thô từ backend `"Parameter 'id' should be of type 'Long'"` | Trung bình | Mở | [profile-userid-khong-hop-le-lo-loi-tho-backend.md](./profile-userid-khong-hop-le-lo-loi-tho-backend.md) |
| USE-09 | Routing | Route `/users/:userId` trả về `Không tìm thấy trang` (khác thiết kế; route thật là `/profile/:userId`) | Thấp | Cần xác nhận | [route-users-userid-page-not-found.md](./route-users-userid-page-not-found.md) |
| USE-27, USE-30 | i18n / A11y | `"1 DAYS STREAK"` chưa dịch ở chế độ Tiếng Việt; Tiếng Anh hiển thị `"1 days"`, `"1 badges earned"`; nút `close`/`visibility` trong modal thiếu `aria-label` | Thấp | Mở | [i18n-streak-so-it-nhieu-va-aria-label-modal.md](./i18n-streak-so-it-nhieu-va-aria-label-modal.md) |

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
