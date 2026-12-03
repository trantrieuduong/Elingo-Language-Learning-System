Bạn là QA tester. Kiểm thử phía NGƯỜI HỌC trên môi trường **PRODUCTION**: Cộng đồng (Community) tại https://elingo.pro/community,
gồm bảng tin chung (Feed), lọc theo nhóm bài viết (PostGroup), bài viết của tôi (My Feed), trang chi tiết bài viết,
tạo/sửa/xóa bài viết (kèm media ảnh/video & kiểm duyệt nội dung), thích/bỏ thích bài viết, bình luận & trả lời bình luận (nested replies, ảnh trong bình luận, sửa/xóa/thích bình luận),
xem ảnh phóng to (MediaLightbox), và phân trang cuộn vô hạn (infinite scroll).
KHÔNG kiểm thử trang Admin. Dùng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật. KHÔNG sửa code.

## Bối cảnh (theo code hiện tại; nếu hành vi thực tế khác, ghi "khác thiết kế / cần xác nhận")

### Route và API
- Route FE (khám phá lại ở Bước 0):
  - `/community` (bảng tin chung + sidebar lọc theo nhóm)
  - `/community/my-posts` hoặc `/community/me` (bài viết của tôi — xác nhận route thật ở Bước 0)
  - `/community/groups/:groupId` (bảng tin theo nhóm)
  - `/community/posts/:postId` (chi tiết bài viết + bình luận)
- REST (context path `/api/v1`):
  - Nhóm bài viết: `GET /post-groups`
  - Bài viết:
    - `GET /posts?cursor&limit=20&groupId` (lấy danh sách bài đã xuất bản, phân trang bằng cursor)
    - `GET /users/{userId}/posts?cursor&limit=20` (bài viết của người dùng)
    - `GET /posts/{postId}` (chi tiết bài viết)
    - `POST /posts` `{ groupId, title, content, mediaUrls }`
    - `PUT /posts/{postId}` `{ title, content, mediaUrls }`
    - `DELETE /posts/{postId}`
    - `POST /posts/{postId}/like` / `DELETE /posts/{postId}/like`
  - Bình luận:
    - `GET /posts/{postId}/comments?page=1&size=20&sort=createdAt,desc`
    - `GET /comments/{commentId}/replies?page=1&size=20&sort=createdAt,asc`
    - `POST /comments` `{ postId, parentCommentId?, content, imageUrl? }`
    - `PUT /comments/{commentId}` `{ content, imageUrl? }`
    - `DELETE /comments/{commentId}`
    - `POST /comments/{commentId}/like` / `DELETE /comments/{commentId}/like`
- Định dạng lỗi REST: `{ success:false, errors:[{ field?, code, message }] }`. Đọc `errors[0].code`.
  Mọi lỗi hiển thị trên UI phải là câu dịch dễ hiểu (không để lộ mã lỗi thô hoặc key i18n).

## Tài khoản và an toàn dữ liệu (Môi trường Production: elingo.pro)
- Chỉ dùng 3 tài khoản test được cấp:
  - Tài khoản 1 (A): `phien0689@gmail.com` — Password: `VPHien@0603`
  - Tài khoản 2 (B): `vanh6730@gmail.com` — Password: `VPHien@0305`
  - Tài khoản 3 (C): `gameronline314@gmail.com` — Password: `VPHien@060305`
  TUYỆT ĐỐI không dùng tài khoản admin hay tài khoản người dùng thật khác.
- Vì đang test trên **production (`https://elingo.pro`)**:
  - Chỉ tạo/sửa/xóa bài viết và bình luận của chính các tài khoản QA trên; cuối buổi test có thể dọn bớt bài test rác nếu cần, KHÔNG spam tạo hàng loạt bài viết gây nhiễu bảng tin thật.
  - KHÔNG sửa/xóa dữ liệu của người dùng thật.
- Che token JWT, mật khẩu, email nhạy cảm trong mọi log, screenshot, báo cáo.
- Giới hạn đăng nhập của BE: mỗi tài khoản khoảng 5 lần và mỗi IP khoảng 10 lần trong 10 phút. Đăng nhập một lần rồi dùng lại phiên.

## Cách tạo nhiều người dùng tương tác
Mở các ngữ cảnh trình duyệt độc lập (Chrome DevTools MCP: `new_page` với ngữ cảnh/hồ sơ riêng hoặc cửa sổ ẩn danh riêng) để các phiên không dùng chung `localStorage`/cookie:
- Ngữ cảnh 1: Tài khoản A (`phien0689@gmail.com`) — tác giả bài viết / người tương tác chính
- Ngữ cảnh 2: Tài khoản B (`vanh6730@gmail.com`) — người dùng khác (thích, bình luận, trả lời, kiểm tra phân quyền sửa/xóa bài của A)
- Ngữ cảnh 3 (khi cần kiểm tra tương tác nhiều người): Tài khoản C (`gameronline314@gmail.com`)
Thao tác hoàn toàn trên giao diện trình duyệt như người dùng thật, không dùng tool/script ngoài.

## Bước 0 – Khám phá (ghi vào qa-reports/community/FEATURE_MAP.md)
Đi qua: `/community`, sidebar lọc nhóm, tạo bài viết (modal), chi tiết bài viết, bài viết của tôi, trang nhóm, MediaLightbox, bình luận & trả lời.
Ghi lại:
- Các route thật, request/response REST thực tế, cấu trúc dữ liệu bài viết (`status`, `likeCount`, `commentCount`, `likedByCurrentUser`, `mediaUrls`...),
- Các nhóm bài viết (`post-groups`) đang có trên production,
- Cơ chế upload media (nếu có upload file trực tiếp hay dán URL), giới hạn số lượng media/ký tự tiêu đề/nội dung,
- Cơ chế kiểm duyệt bài viết (bài mới tạo lên ngay `PUBLISHED` hay qua `PENDING`/bộ lọc từ khóa).

## Phần A – Bảng tin chung (Feed), Lọc nhóm & Cuộn vô hạn
1. Truy cập `/community` (đã đăng nhập và chưa đăng nhập): xác nhận hành vi (yêu cầu đăng nhập hay cho xem công khai; nếu cho xem công khai thì khi bấm Thích/Bình luận/Tạo bài có điều hướng về đăng nhập không).
2. Hiển thị danh sách bài viết: avatar, tên tác giả, thời gian đăng (tương đối/tuyệt đối theo ngôn ngữ), tên nhóm, tiêu đề, nội dung, media (ảnh/video), số lượt thích, số bình luận.
3. Lọc theo nhóm (`FilterSidebar` / `PostGroupPage`):
   - Chọn từng nhóm → gọi `GET /posts?groupId=...`, chỉ hiển thị bài thuộc nhóm đó; chọn "Tất cả" → hiển thị lại toàn bộ.
   - Chuyển sang `/community/groups/:groupId`: hiển thị đúng tiêu đề/mô tả nhóm và danh sách bài của nhóm đó.
   - Nhóm không có bài viết: hiển thị trạng thái rỗng (empty state) rõ ràng, không lỗi.
4. Cuộn vô hạn (Infinite scroll):
   - Cuộn xuống cuối danh sách → tự động tải trang tiếp theo bằng `cursor` (không trùng bài viết giữa các trang, không gọi API lặp vô tận).
   - Khi hết bài → dừng gọi API và hiển thị thông báo hết danh sách (nếu có).
5. Trạng thái Loading & Lỗi mạng:
   - Khi đang tải: hiện skeleton/spinner mượt.
   - Khi mất mạng (DevTools Offline) lúc tải feed hoặc tải thêm: hiện thông báo lỗi dịch và nút "Thử lại" (nếu có), không crash trang.

## Phần B – Tạo, Sửa, Xóa bài viết (CRUD & Kiểm duyệt)
1. Mở modal tạo bài viết (`PostFormModal`):
   - Kiểm tra các trường: chọn nhóm (`groupId`), tiêu đề (`title`), nội dung (`content`), đính kèm media (`mediaUrls` - ảnh/video).
   - Validation phía client & server: bỏ trống tiêu đề hoặc nội dung, chỉ nhập khoảng trắng, vượt quá độ dài tối đa, chưa chọn nhóm → báo lỗi rõ ràng, không gửi request rác; nút Submit khóa khi đang gửi (chống double-submit khi bấm nhanh nhiều lần).
2. Tạo bài viết hợp lệ (chỉ chữ, có 1 ảnh, nhiều ảnh, có video nếu hỗ trợ):
   - Bài viết xuất hiện trên Feed (hoặc hiển thị trạng thái chờ duyệt nếu hệ thống bật kiểm duyệt), F5 vẫn còn.
   - Kiểm tra hiển thị ký tự đặc biệt / Unicode / emoji / thẻ HTML (`<script>alert(1)</script>`, `<b>test</b>`): phải escape nguyên văn, không XSS.
3. Kiểm duyệt nội dung (nếu hệ thống có auto-moderation):
   - Thử nội dung bình thường vs nội dung có từ ngữ nhạy cảm nhẹ/spam (chỉ mức kiểm thử an toàn): ghi nhận trạng thái trả về (`PUBLISHED` / `PENDING` / `REJECTED`) và thông báo hiển thị cho người dùng.
4. Sửa bài viết (tài khoản A sửa bài của A):
   - Mở menu trên bài viết → Sửa → dữ liệu cũ điền sẵn đúng vào form (nhóm, tiêu đề, nội dung, media).
   - Sửa tiêu đề, nội dung, thêm/bớt ảnh → Lưu → UI cập nhật ngay và khớp sau F5.
   - Đóng modal khi chưa lưu / bấm Hủy: không làm thay đổi bài viết.
5. Xóa bài viết (tài khoản A xóa bài của A):
   - Bấm Xóa → hiện hộp thoại xác nhận; bấm Hủy thì giữ nguyên; bấm Xác nhận → bài biến mất khỏi Feed, My Feed và trả 404/lỗi hợp lệ khi vào lại `/community/posts/:postId`.
6. Phân quyền bài viết:
   - Tài khoản B xem bài của A: KHÔNG thấy nút Sửa/Xóa trên UI; nếu gọi API `PUT/DELETE /posts/{id}` của A bằng token của B → bị từ chối (403/400), không sửa/xóa được.

## Phần C – Bài viết của tôi (My Feed) & Chi tiết bài viết
1. Trang Bài viết của tôi (`MyFeedPage`):
   - Chỉ hiển thị bài viết của chính tài khoản đang đăng nhập (bao gồm cả trạng thái nếu có: đã duyệt, chờ duyệt, bị từ chối).
   - F5 giữ nguyên, cuộn vô hạn hoạt động đúng.
   - Sửa/Xóa bài ngay tại My Feed cập nhật đúng.
2. Trang Chi tiết bài viết (`PostDetailPage` `/community/posts/:postId`):
   - Bấm vào bài viết từ Feed hoặc My Feed → mở đúng chi tiết bài viết, đầy đủ nội dung, media, số thích, danh sách bình luận.
   - F5 tại `/community/posts/:postId` vẫn tải lại bình thường.
   - Mở `postId` không tồn tại hoặc không hợp lệ (ví dụ `999999999`, `abc`) → hiển thị trang/thông báo không tìm thấy rõ ràng, có nút quay lại Feed, không crash.
3. MediaLightbox:
   - Bấm vào ảnh trong bài viết (hoặc trong bình luận) → mở Lightbox phóng to.
   - Nếu bài có nhiều ảnh: nút Next/Prev và phím mũi tên chuyển ảnh mượt; bấm nút Đóng / phím `Escape` / click ra ngoài để đóng Lightbox.

## Phần D – Tương tác Thích (Like) bài viết
1. Tài khoản A hoặc B bấm Thích bài viết:
   - Icon/nút đổi trạng thái đã thích ngay lập tức, `likeCount` tăng thêm 1.
   - F5 lại trang → trạng thái đã thích và `likeCount` vẫn giữ nguyên.
2. Bấm Bỏ thích (Unlike):
   - Trạng thái trở về chưa thích, `likeCount` giảm 1 (không bao giờ âm). F5 vẫn giữ nguyên.
3. Bấm Thích/Bỏ thích liên tục rất nhanh:
   - Không bị lệch số đếm (`likeCount` nhảy sai hoặc âm), không lỗi console.
4. Đồng bộ giữa 2 người dùng & giữa các trang:
   - B thích bài của A → A F5 (hoặc vào Chi tiết bài viết) thấy `likeCount` tăng đúng.
   - Bấm Thích ở trang Chi tiết bài viết rồi quay lại Feed → trạng thái và số thích đồng bộ.

## Phần E – Bình luận & Trả lời bình luận (Comments & Replies)
1. Tạo bình luận cấp 1 (A và B cùng bình luận vào bài của A):
   - Nhập nội dung hợp lệ → gửi → bình luận xuất hiện ngay, `commentCount` của bài tăng lên 1.
   - Bình luận rỗng / chỉ khoảng trắng: không cho gửi hoặc báo lỗi, không tăng `commentCount`.
   - Bình luận kèm ảnh (`imageUrl` nếu UI hỗ trợ): hiển thị ảnh gọn đẹp, bấm vào mở Lightbox được.
   - Bình luận chứa ký tự đặc biệt / HTML (`<b>`, `<script>`): escape nguyên văn, không XSS.
2. Trả lời bình luận (Nested Replies):
   - Bấm "Trả lời" vào bình luận của B → gửi phản hồi → hiển thị đúng dưới bình luận cha, `commentCount` tăng đúng.
   - Thu gọn / mở rộng danh sách trả lời; phân trang/tải thêm bình luận (`page`, `size`) và tải thêm replies hoạt động đúng, không trùng lặp.
3. Thích / Bỏ thích bình luận:
   - Bấm thích bình luận → icon đổi trạng thái, số thích bình luận tăng 1; bấm lại → giảm 1; F5 vẫn giữ nguyên.
4. Sửa bình luận:
   - Tác giả bình luận (B sửa bình luận của B) → cập nhật nội dung ngay và giữ sau F5.
   - A không thể sửa bình luận của B (không có nút Sửa trên UI; API từ chối nếu thử).
5. Xóa bình luận:
   - Xóa bình luận cấp 1 (có hoặc không có replies) → xác nhận xóa → biến mất khỏi UI, `commentCount` giảm tương ứng; F5 không hiện lại.
   - A không thể xóa bình luận của B (trừ khi thiết kế cho phép chủ bài viết xóa — nếu có hãy ghi rõ quan sát).

## Phần F – Đa ngôn ngữ (vi/en)
Kiểm tra toàn bộ luồng bằng cả tiếng Việt và tiếng Anh:
- Tiêu đề trang, sidebar lọc nhóm, nút Tạo bài viết, form Tạo/Sửa bài, trạng thái bài viết, nút Thích/Bình luận/Trả lời/Sửa/Xóa, hộp thoại xác nhận xóa, thông báo lỗi validation & API, trạng thái rỗng, thời gian tương đối ("vừa xong", "5 phút trước" vs "just now", "5m ago").
- Đổi ngôn ngữ giữa chừng không làm mất dữ liệu đang xem; không lộ key i18n (`community.xxx`, `api:error.xxx`), không lẫn ngôn ngữ, text dài không bị cắt.

## Phần G – Theme sáng/tối, Responsive & Accessibility
- Theme sáng/tối: độ tương phản của PostCard, FilterSidebar, modal tạo/sửa bài, ô nhập bình luận, nút Thích (trạng thái thường vs đã thích), MediaLightbox, badge trạng thái. F5 giữ theme.
- Responsive trên `375x812` (mobile), `768x1024` (tablet), `1440x900` (desktop):
  - Sidebar lọc nhóm trên mobile (drawer/dropdown/scroll ngang) không bị che hoặc tràn ngang.
  - Ảnh/video trong PostCard và modal vừa khung, không vỡ layout; nút bấm đủ lớn.
- Accessibility:
  - Điều hướng bàn phím (`Tab`, `Enter`, `Escape` đóng modal/Lightbox), focus visible rõ ràng.
  - `aria-label` cho các nút icon (Thích, Bình luận, Menu 3 chấm, Đóng Lightbox, Next/Prev ảnh).

## Phần H – Độ ổn định & Console
- Mở DevTools Console & Network suốt quá trình test: không lỗi đỏ JS, không cảnh báo React nghiêm trọng (trùng `key` trong danh sách bài viết/bình luận, setState sau unmount), không request API lỗi 5xx.
- Thao tác nhanh (mở/đóng modal liên tục, chuyển qua lại giữa các nhóm, bấm Back/Forward trình duyệt giữa Feed và PostDetail): không treo UI, không mất vị trí hoặc dữ liệu sai.

## Quy tắc báo cáo
- Chỉ báo lỗi khi đã tái hiện được; ghi rõ các bước tái hiện, kết quả thực tế vs kỳ vọng, mức độ (Cao/Trung bình/Thấp), `requestId`/`postId`/`commentId` nếu có.
- Lưu báo cáo từng vấn đề vào `qa-reports/community/<ten-loi>.md` và tổng hợp vào `qa-reports/community/SUMMARY.md`
  (bảng: mã, khu vực, mô tả, mức độ, trạng thái; kèm số ca đã chạy/đạt/lỗi/chưa test được theo từng Phần).
- Chụp screenshot (che thông tin nhạy cảm) vào `qa-reports/community/screenshots/` (tên: `<khu-vực>-<kịch-bản>-<lang>-<theme>-<viewport>.png`).
- Trường hợp nào không test được trên production thì ghi vào mục "Cần xác nhận", không bỏ qua im lặng.
