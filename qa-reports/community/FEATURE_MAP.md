# Feature Map – Community (Production: `https://elingo.pro`)

Ngày khảo sát: 2026-12-01  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`)

## 1. Routes FE thực tế
- `/community`: Bảng tin chung (Feed) + sidebar lọc theo nhóm (`Post groups`) + nút `Create Post`.
  - Khi **chưa đăng nhập**: truy cập `/community` tự động điều hướng (redirect) về `/login` (yêu cầu đăng nhập).
- `/community/my-posts`: Bài viết của tôi (My Feed) + sidebar lọc theo trạng thái (`All statuses`, `Public`, `Pending`, `Needs Review`, `Rejected`).
  - Lưu ý: `/community/me` trả về trang `Page not found`.
- `/community/posts/:postId`: Trang chi tiết bài viết (hiển thị 1 PostCard + nút `Back`, danh sách bình luận mặc định thu gọn cho đến khi bấm vào số bình luận hoặc nút `Comment`).
- `/community/groups/:groupId`: **Không tồn tại** trên production (`Page not found`). Việc lọc theo nhóm hiện thực hiện trực tiếp tại `/community` qua sidebar.

## 2. REST API thực tế (`/api/v1`)
- Nhóm bài viết:
  - `GET /post-groups` → `{ success: true, requestId, data: [{ id, groupName, description }] }`
  - Các nhóm hiện có trên production (10 nhóm):
    1. `1`: `Giải Trí`
    2. `2`: `Phim Ảnh`
    3. `3`: `Học Tập`
    4. `4`: `Giao Tiếp`
    5. `5`: `Kinh Nghiệm`
    6. `6`: `Chứng Chỉ`
    7. `7`: `TOEIC`
    8. `8`: `Ielts`
    9. `9`: `THPTQG`
    10. `10`: `Khác`
- Bài viết:
  - `GET /posts?limit=20[&cursor=...][&groupId=...]` → `{ success: true, requestId, data: { items: [...], ... } }`
  - `GET /users/{userId}/posts?limit=20[&cursor=...]`
  - `GET /posts/{postId}`
  - Cấu trúc dữ liệu bài viết thực tế:
    ```json
    {
      "id": 202,
      "groupId": 3,
      "title": "...",
      "content": "...",
      "status": "PUBLISHED",
      "likeCount": 2,
      "commentCount": 2,
      "likedByMe": true,
      "author": { "id": 1, "username": "Lucamoha", "fullName": "Triều Dương Trần", "avatarUrl": "..." },
      "medias": [{ "order": 0, "mediaType": "IMAGE", "mediaUrl": "https://cdn.elingo.pro/uploads/..." }],
      "createdAt": "2026-12-01T16:53:38.243641",
      "updatedAt": "2026-12-01T16:53:38.243642"
    }
    ```
    *(Lưu ý: trường boolean là `likedByMe` chứ không phải `likedByCurrentUser`; media là mảng `medias` với `{ order, mediaType, mediaUrl }`.)*

## 3. Tạo bài viết & Upload Media
- Modal `Create New Post`:
  - Trường `Group *` (`<select>`, bắt buộc chọn nhóm trong 10 nhóm).
  - Trường `Title *` (`<input type="text">`, không có thuộc tính `maxLength` ở HTML).
  - Trường `Content *` (`<textarea>`, không có thuộc tính `maxLength` ở HTML).
  - Trường `Photos & videos`: `<input type="file" accept="image/*,video/*" multiple>` — upload file từ thiết bị (`Choose from device`), giới hạn hiển thị `Max 5 files`.
- Trạng thái bài viết hỗ trợ trên UI My Feed: `Public`, `Pending`, `Needs Review`, `Rejected`.
