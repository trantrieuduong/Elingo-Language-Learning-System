# Feature Map – User Profile & Account (Production: `https://elingo.pro`)

Ngày khảo sát: 2026-12-02  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`)

## 1. Routes FE thực tế
- `/profile`: Hồ sơ cá nhân của tôi (`MyProfilePage`).
  - Khi **chưa đăng nhập**: tự động điều hướng về `/login`.
- `/profile/:userId`: Hồ sơ công khai của người dùng khác (`UserProfilePage`), ví dụ `/profile/1`.
  - Lưu ý: `/users/:userId` **không tồn tại** trên FE (trả về `"Không tìm thấy trang"`).

## 2. REST API thực tế (`/api/v1`)
- `GET /users/me` (hồ sơ của chính mình):
  ```json
  {
    "id": 5,
    "username": "u021163e3792b4",
    "email": "phien0689@gmail.com",
    "fullName": "Phú Hiền Văn",
    "avatarUrl": null,
    "role": "USER",
    "isVerified": true,
    "isActive": true,
    "passwordChangedAt": "2026-12-01T20:24:37.476393",
    "usernameChangedAt": null,
    "hasPassword": true,
    "linkedGoogle": true
  }
  ```
- `GET /users/{userId}` (hồ sơ công khai của người dùng khác):
  ```json
  {
    "id": 1,
    "username": "Lucamoha",
    "fullName": "Triều Dương Trần",
    "avatarUrl": "https://cdn.elingo.pro/uploads/1/..."
  }
  ```
  → Chỉ trả về 4 trường công khai (`id`, `username`, `fullName`, `avatarUrl`); ẩn hoàn toàn `email`, `role`, `hasPassword`, `passwordChangedAt`, v.v.
- Gamification & Bài viết trên trang hồ sơ:
  - `GET /users/{userId}/badges`
  - `GET /users/{userId}/levels`
  - `GET /users/{userId}/streaks?year=2026&month=12`
  - `GET /users/{userId}/posts?limit=20`

## 3. Các Modal hành động trên `MyProfilePage` (qua nút `Tùy chọn người dùng`)
- `Chỉnh sửa hồ sơ` (`UpdateProfileModal`):
  - Ảnh đại diện (`JPG, PNG, GIF, WEBP`, tối đa `5MB`)
  - `Họ và tên` (`fullName`)
  - `Username` (`username`, ghi chú: *"Username chỉ có thể thay đổi 1 lần mỗi tháng."*)
  - *(Lưu ý: Không có trường `bio` / mô tả cá nhân; `ProfileCard` cũng không hiển thị `email`, gói `Free/Premium` hay `ngày tham gia`.)*
- `Cập nhật email` (`UpdateEmailModal`)
- `Đổi mật khẩu` (`SetPasswordModal`)
- Trên `UserProfilePage` (`/profile/:userId` của người khác): nút `Tùy chọn người dùng` chỉ có tùy chọn `Báo cáo`.
