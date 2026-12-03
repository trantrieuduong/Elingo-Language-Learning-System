# Tổng hợp Kết quả Kiểm thử Community (Production: `https://elingo.pro/community`)

Ngày kiểm thử: 2026-12-01 – 2026-12-02  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP  
Tài khoản sử dụng: Tài khoản QA A (`phien0689@...`) và B (`vanh6730@...`) — dữ liệu test đã được dọn dẹp sau khi kiểm thử.

---

## 1. Bảng tổng hợp các vấn đề phát hiện

| Mã | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| COM-01 | MediaLightbox | Lightbox không có nút Next/Prev cho bài nhiều ảnh và không đóng khi nhấn phím `Escape` | Trung bình | Mở | [lightbox-khong-ho-tro-next-prev-va-escape.md](./lightbox-khong-ho-tro-next-prev-va-escape.md) |
| COM-02 | Lọc nhóm / Routing | Route `/community/groups/:groupId` trả về `Page not found` (khác thiết kế; lọc nhóm thực hiện tại `/community`) | Trung bình | Cần xác nhận | [route-nhom-bai-viet-page-not-found.md](./route-nhom-bai-viet-page-not-found.md) |
| COM-03 | Bình luận / Lightbox | Bấm vào ảnh đính kèm trong bình luận không mở `MediaLightbox` phóng to | Thấp | Mở | [anh-binh-luan-khong-mo-lightbox.md](./anh-binh-luan-khong-mo-lightbox.md) |
| COM-04 | Đa ngôn ngữ / A11y | `aria-label="More options"` chưa dịch ở chế độ Tiếng Việt (`VI`); tiếng Anh hiển thị `"1 likes"`, `"1 comments"` | Thấp | Mở | [i18n-aria-label-va-so-it-so-nhieu.md](./i18n-aria-label-va-so-it-so-nhieu.md) |

---

## 2. Thống kê theo từng Phần

| Phần | Nội dung | Đã chạy | Đạt | Lỗi / Khác thiết kế | Chưa test được |
|---|---|---|---|---|---|
| Bước 0 | Khám phá route, API, post-groups, form tạo bài | 1 | 1 | 0 | 0 |
| Phần A | Feed, lọc nhóm, cuộn vô hạn, trạng thái Offline | 5 | 4 | 1 (`COM-02`) | 0 *(nhóm rỗng trên Feed chưa có trên prod, đã kiểm tra empty state tại My Feed)* |
| Phần B | Tạo, sửa, xóa bài viết, validation, XSS, kiểm duyệt, phân quyền 403 | 6 | 5 | 0 | 1 *(upload file ảnh/video từ máy bị chặn bởi giới hạn workspace root của MCP `upload_file`)* |
| Phần C | My Feed (`/community/my-posts`), Chi tiết bài viết, MediaLightbox | 3 | 2 | 1 (`COM-01`) | 0 |
| Phần D | Thích / Bỏ thích bài viết, bấm nhanh liên tục, đồng bộ A ↔ B | 4 | 4 | 0 | 0 |
| Phần E | Bình luận, Nested Replies, Thích/Sửa/Xóa bình luận & phân quyền | 5 | 4 | 1 (`COM-03`) | 1 *(upload ảnh trong bình luận bị chặn tương tự Phần B; phân trang >20 bình luận chưa có bài >20 bình luận để test)* |
| Phần F | Đa ngôn ngữ (`vi` / `en`), thời gian tương đối, không lộ i18n key | 2 | 1 | 1 (`COM-04`) | 0 |
| Phần G | Theme sáng/tối (F5 giữ theme), Responsive (`375x812`, `768x1024`, `1440x900`), A11y | 3 | 2 | 1 (`COM-01`, `COM-04`) | 0 |
| Phần H | Console & Network (không lỗi đỏ JS, không cảnh báo React key, không 5xx) | 2 | 2 | 0 | 0 |
| **Tổng** | | **31** | **25** | **5** *(4 issue)* | **2** |

---

## 3. Screenshots đã lưu
- [feed-chung-vi-dark-1440x900.png](./screenshots/feed-chung-vi-dark-1440x900.png)
- [feed-chung-vi-light-1440x900.png](./screenshots/feed-chung-vi-light-1440x900.png)
- [feed-mobile-vi-dark-375x812.png](./screenshots/feed-mobile-vi-dark-375x812.png)

---

## 4. Cần xác nhận / Chưa test được trên Production
1. **Route `/community/groups/:groupId`**: Trả về `Page not found` trên production — cần xác nhận thiết kế hiện tại đã bỏ route này (chỉ lọc tại `/community`) hay thiếu route.
2. **Upload ảnh/video trong bài viết và ảnh trong bình luận**: Công cụ `upload_file` của Chrome DevTools MCP báo lỗi `Access denied: not within any of the configured workspace roots`, nên chưa test được luồng upload file nhị phân trực tiếp từ máy lên CDN (`Max 5 files`, preview, xóa ảnh khi sửa bài).
3. **Trang Chi tiết bài viết (`/community/posts/:postId`)**: Danh sách bình luận mặc định thu gọn cho đến khi người dùng bấm vào nút số bình luận hoặc nút `Comment` — cần xác nhận xem hành vi này có đúng thiết kế cho trang chi tiết hay nên tự động mở sẵn.
4. **Nhóm không có bài viết & phân trang bình luận >20**: Trên production hiện tại cả 10 nhóm đều có bài viết và các bài kiểm tra có tối đa 11 bình luận (< `size=20`).
5. **Kiểm duyệt tự động**: Cả bài viết bình thường và bài viết test chứa từ khóa spam nhẹ đều chuyển từ `PENDING` (ngay khi `POST /posts`) sang `PUBLISHED` (`Public`) sau vài giây. Chưa kích hoạt được trạng thái `NEEDS_REVIEW` hoặc `REJECTED` ở mức kiểm thử an toàn trên production.
