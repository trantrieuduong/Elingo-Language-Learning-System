# Tổng hợp Kết quả Kiểm thử Community (Production: `https://elingo.pro/community`)

Ngày kiểm thử: 2026-12-01 – 2026-12-02  
Môi trường: Production (`https://elingo.pro`, API `https://api.elingo.pro/api/v1`)  
Trình duyệt: Chrome 158 (Windows 11) qua Chrome DevTools MCP  
Tài khoản sử dụng: Tài khoản QA A (`phien0689@...`) và B (`vanh6730@...`) — dữ liệu test đã được dọn dẹp sau khi kiểm thử.

---

## 1. Bảng tổng hợp Test Case

| ID | Nhóm chức năng | Kịch bản kiểm thử | Kết quả | Ghi chú |
|---|---|---|---|---|
| COM-01 | Khám phá & Guard | Truy cập `/community` khi chưa đăng nhập | Pass | Tự động redirect về `/login` |
| COM-02 | Khám phá & API | Khám phá route (`/community`, `/community/my-posts`, `/community/posts/:postId`), `GET /post-groups` (10 nhóm), `GET /posts?limit=20` | Pass | Xác nhận trường `likedByMe`, mảng `medias` |
| COM-03 | Feed & Lọc nhóm | Hiển thị Feed chung mặc định, cuộn vô hạn (infinite scroll) tải trang tiếp theo bằng `cursor` | Pass | Không trùng/sót bài viết |
| COM-04 | Feed & Lọc nhóm | Lọc bài viết theo nhóm trên sidebar (`Post groups`) tại `/community` | Pass | Gọi `GET /posts?limit=20&groupId=...` đúng nhóm |
| COM-05 | Feed & Lọc nhóm | Truy cập trực tiếp route `/community/groups/:groupId` | Fail (Cần xác nhận) | Trả về `Page not found` (khác thiết kế; lọc nhóm thực hiện tại `/community`) |
| COM-06 | Feed & Lọc nhóm | Kiểm tra trạng thái Offline khi tải Feed | Pass | Hiển thị thông báo lỗi và nút thử lại |
| COM-07 | Tạo/Sửa/Xóa bài | Mở modal `Create New Post`, kiểm tra validation bỏ trống `Group *` / `Title *` / `Content *` | Pass | Chặn submit khi thiếu trường bắt buộc |
| COM-08 | Tạo/Sửa/Xóa bài | Tạo bài viết mới hợp lệ (có chọn nhóm) và kiểm tra kiểm duyệt tự động | Pass | Tạo ở `PENDING` rồi chuyển sang `PUBLISHED` (`Public`) |
| COM-09 | Tạo/Sửa/Xóa bài | Nhập chuỗi XSS (`<b>x</b>`, `<img src=x>`) vào tiêu đề và nội dung bài viết | Pass | Render nguyên văn dạng text, không thực thi script |
| COM-10 | Tạo/Sửa/Xóa bài | Chỉnh sửa bài viết của chính mình (`Edit Post`) | Pass | Cập nhật thành công và chuyển về trạng thái chờ duyệt theo luồng |
| COM-11 | Tạo/Sửa/Xóa bài | Xóa bài viết của chính mình (`Delete Post`) | Pass | Xác nhận xóa và biến mất khỏi danh sách |
| COM-12 | Phân quyền | Tài khoản B thử sửa/xóa bài viết của tài khoản A | Pass | Không có nút sửa/xóa trên UI; gọi API bị chặn `403` |
| COM-13 | My Feed & Chi tiết | Truy cập `/community/my-posts` và lọc theo trạng thái (`All statuses`, `Public`, `Pending`, `Needs Review`, `Rejected`) | Pass | Hiển thị đúng bài theo trạng thái (kiểm tra cả empty state khi không có bài) |
| COM-14 | My Feed & Chi tiết | Mở trang chi tiết `/community/posts/:postId` và quay lại bằng nút `Back` | Pass | Hiển thị đúng bài viết; bình luận mặc định thu gọn đến khi bấm mở |
| COM-15 | MediaLightbox | Mở ảnh bài viết bằng `MediaLightbox`, thử chuyển ảnh Next/Prev và nhấn `Escape` để đóng | Fail | Không có nút Next/Prev cho bài nhiều ảnh và không đóng khi nhấn `Escape` |
| COM-16 | Tương tác (Like) | Thích bài viết trên Feed/Chi tiết | Pass | `likeCount` tăng 1, `likedByMe: true` |
| COM-17 | Tương tác (Like) | Bỏ thích bài viết đã thích | Pass | `likeCount` giảm 1, `likedByMe: false` |
| COM-18 | Tương tác (Like) | Bấm Thích / Bỏ thích nhanh liên tục nhiều lần | Pass | Không lệch số đếm, đồng bộ đúng trạng thái cuối |
| COM-19 | Tương tác (Like) | Đồng bộ lượt thích và bài viết giữa tài khoản A và B | Pass | B tải lại thấy đúng trạng thái bài và số lượt thích từ A |
| COM-20 | Bình luận | Tạo bình luận mới trên bài viết (kể cả nội dung XSS) | Pass | Hiển thị ngay, escape XSS, `commentCount` tăng |
| COM-21 | Bình luận | Tạo bình luận trả lời lồng nhau (Nested Replies) | Pass | Hiển thị đúng cấp trả lời dưới bình luận cha |
| COM-22 | Bình luận | Thích / Bỏ thích bình luận | Pass | Cập nhật số lượt thích bình luận chính xác |
| COM-23 | Bình luận | Sửa / Xóa bình luận của chính mình và kiểm tra phân quyền với người khác | Pass | Chỉ chủ sở hữu sửa/xóa được; người khác bị chặn `403` |
| COM-24 | Bình luận / Lightbox | Bấm vào ảnh đính kèm trong bình luận để phóng to | Fail | Không mở `MediaLightbox` phóng to |
| COM-25 | Đa ngôn ngữ (`vi`/`en`) | Chuyển đổi `vi` ↔ `en` trên Feed, My Feed, Chi tiết, Modal tạo bài, thời gian tương đối | Pass | Không lộ i18n key; thời gian tương đối đổi theo ngôn ngữ |
| COM-26 | Đa ngôn ngữ / A11y | Kiểm tra `aria-label` nút `...` ở Tiếng Việt và dạng số ít Tiếng Anh (`1 like` / `1 comment`) | Fail | `aria-label="More options"` chưa dịch ở `VI`; Tiếng Anh hiển thị `"1 likes"`, `"1 comments"` |
| COM-27 | Theme sáng/tối | Chuyển đổi Light ↔ Dark mode và F5 kiểm tra giữ theme | Pass | F5 giữ đúng theme, tương phản ổn định |
| COM-28 | Responsive | Kiểm tra bố cục tại `1440x900`, `768x1024`, `375x812` | Pass | Không tràn ngang, bố cục co giãn hợp lý |
| COM-29 | Accessibility | Kiểm tra điều hướng bàn phím, đóng modal/lightbox bằng `Escape`, `aria-label` | Fail | `MediaLightbox` không đóng bằng `Escape` và `More options` thiếu bản dịch |
| COM-30 | Kỹ thuật | Kiểm tra Console trong các luồng Feed, Tạo/Sửa/Xóa bài, Bình luận, Like | Pass | Không có lỗi đỏ JS hay cảnh báo React `key` |
| COM-31 | Kỹ thuật | Kiểm tra Network trong suốt quá trình kiểm thử | Pass | Không có lỗi `5xx` từ server |

**Tổng kết:** 31 test case đã thực thi (**26 Pass / 5 Fail** *(4 issue)*), còn 2 phần chưa test được (upload file media qua MCP và phân trang >20 bình luận).

---

## 2. Bảng tổng hợp các vấn đề phát hiện (Test Case Fail)

| Mã TC | Khu vực | Mô tả | Mức độ | Trạng thái | Chi tiết |
|---|---|---|---|---|---|
| COM-15, COM-29 | MediaLightbox | Lightbox không có nút Next/Prev cho bài nhiều ảnh và không đóng khi nhấn phím `Escape` | Trung bình | Mở | [lightbox-khong-ho-tro-next-prev-va-escape.md](./lightbox-khong-ho-tro-next-prev-va-escape.md) |
| COM-05 | Lọc nhóm / Routing | Route `/community/groups/:groupId` trả về `Page not found` (khác thiết kế; lọc nhóm thực hiện tại `/community`) | Trung bình | Cần xác nhận | [route-nhom-bai-viet-page-not-found.md](./route-nhom-bai-viet-page-not-found.md) |
| COM-24 | Bình luận / Lightbox | Bấm vào ảnh đính kèm trong bình luận không mở `MediaLightbox` phóng to | Thấp | Mở | [anh-binh-luan-khong-mo-lightbox.md](./anh-binh-luan-khong-mo-lightbox.md) |
| COM-26 | Đa ngôn ngữ / A11y | `aria-label="More options"` chưa dịch ở chế độ Tiếng Việt (`VI`); tiếng Anh hiển thị `"1 likes"`, `"1 comments"` | Thấp | Mở | [i18n-aria-label-va-so-it-so-nhieu.md](./i18n-aria-label-va-so-it-so-nhieu.md) |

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
