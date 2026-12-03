Bạn là QA tester. Kiểm thử phía NGƯỜI HỌC trên môi trường **PRODUCTION**: Hồ sơ & Tài khoản người dùng (User Profile) tại https://elingo.pro,
gồm trang hồ sơ cá nhân (`MyProfilePage`), trang hồ sơ công khai của người dùng khác (`UserProfilePage`),
cập nhật thông tin cá nhân (`UpdateProfileModal`), đổi email có xác thực OTP (`UpdateEmailModal`), đổi mật khẩu / đặt mật khẩu (`SetPasswordModal`),
tổng quan gamification (`ProfileGamificationOverview`: XP, cấp độ, streak, huy hiệu/thống kê), và danh sách bài viết trên hồ sơ (`ProfilePosts`).
KHÔNG kiểm thử trang Admin. Dùng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật. KHÔNG sửa code.

## Bối cảnh (theo code hiện tại; nếu hành vi thực tế khác, ghi "khác thiết kế / cần xác nhận")

### Route và API
- Route FE (khám phá lại ở Bước 0):
  - `/profile` hoặc `/users/me` (hồ sơ của tôi — `MyProfilePage`)
  - `/users/:userId` (hồ sơ người dùng khác — `UserProfilePage`)
- REST (context path `/api/v1`):
  - `GET /users/me` (lấy thông tin hồ sơ của chính mình)
  - `GET /users/{userId}` (lấy thông tin hồ sơ công khai của người dùng khác)
  - `PUT /users/me` (cập nhật hồ sơ: họ tên, bio, avatar, thông tin cá nhân...)
  - `POST /users/me/email/otp` `{ newEmail }` (gửi OTP xác thực về email mới)
  - `PATCH /users/me/email` `{ newEmail, newEmailOtp, password }` (xác nhận đổi email)
  - `POST /users/me/password` `{ newPassword }` (đặt mật khẩu lần đầu — thường cho tài khoản đăng nhập Google/OAuth)
  - `PATCH /users/me/password` `{ oldPassword, newPassword }` (đổi mật khẩu)
- Định dạng lỗi REST: `{ success:false, errors:[{ field?, code, message }] }`. Mọi lỗi hiển thị trên UI phải là câu dịch dễ hiểu (không để lộ mã lỗi thô hoặc key i18n).

## Tài khoản và an toàn dữ liệu (Môi trường Production: elingo.pro)
- Chỉ dùng 3 tài khoản test được cấp:
  - Tài khoản 1 (A): `phien0689@gmail.com` — Password: `VPHien@0603`
  - Tài khoản 2 (B): `vanh6730@gmail.com` — Password: `VPHien@0305`
  - Tài khoản 3 (C): `gameronline314@gmail.com` — Password: `VPHien@060305`
  TUYỆT ĐỐI không dùng tài khoản admin hay tài khoản người dùng thật khác.
- **QUAN TRỌNG trên Production (`https://elingo.pro`)**:
  - **KHÔNG làm mất quyền truy cập tài khoản test**:
    - Nếu test đổi mật khẩu (`PATCH /users/me/password`), chỉ test trên 1 tài khoản (ví dụ C) và **PHẢI đổi lại đúng mật khẩu ban đầu** ngay sau khi xong, hoặc chỉ test các case validation (sai mật khẩu cũ, mật khẩu mới yếu, không khớp) mà không làm thay đổi mật khẩu thật.
    - Với đổi email (`UpdateEmailModal`): **KHÔNG hoàn tất đổi email thật** nếu không có hộp thư nhận OTP của email mới; chỉ test gửi OTP/validation/sai OTP/sai mật khẩu, ghi nhận phần hoàn tất đổi email vào "Cần xác nhận" nếu không có email phụ.
  - Nếu sửa tên/bio/avatar khi test `UpdateProfileModal`, nhớ khôi phục lại giá trị gọn gàng sau khi test xong.
  - Che token JWT, mật khẩu, mã OTP trong mọi log, screenshot, báo cáo.
- Giới hạn đăng nhập của BE: mỗi tài khoản khoảng 5 lần và mỗi IP khoảng 10 lần trong 10 phút. Đăng nhập một lần rồi dùng lại phiên.

## Bước 0 – Khám phá (ghi vào qa-reports/user/FEATURE_MAP.md)
Đi qua: `MyProfilePage`, `UserProfilePage` (xem hồ sơ của B từ tài khoản A), `UpdateProfileModal`, `UpdateEmailModal`, `SetPasswordModal`, `ProfileGamificationOverview`, `ProfilePosts`.
Ghi lại: route thật, cấu trúc response `GET /users/me` và `GET /users/{userId}` (các trường được trả về vs các trường nhạy cảm như passwordHash/email có bị ẩn trên hồ sơ công khai không), các trường cho phép sửa trong `UpdateProfileModal`.

## Phần A – Hồ sơ cá nhân (`MyProfilePage` & `ProfileCard`)
1. Truy cập trang hồ sơ của tôi (chưa đăng nhập → chặn về đăng nhập; đã đăng nhập → hiển thị đầy đủ).
2. Kiểm tra thông tin hiển thị trên `ProfileCard`: avatar (hoặc chữ cái dự phòng nếu chưa có avatar), tên hiển thị, email, vai trò/gói (Free/Premium nếu có), ngày tham gia, bio/mô tả.
3. Kiểm tra các nút hành động chỉ có ở hồ sơ của mình: Sửa hồ sơ, Đổi email, Đổi mật khẩu (hoặc Đặt mật khẩu nếu tài khoản chưa có mật khẩu).
4. F5 lại trang → dữ liệu vẫn tải đúng, không lỗi.

## Phần B – Hồ sơ công khai (`UserProfilePage`) & Bảo mật dữ liệu
1. Từ tài khoản A, mở trang hồ sơ của tài khoản B (`/users/:userIdB` — qua click tên/avatar ở Community/Battle hoặc nhập URL trực tiếp):
   - Hiển thị đúng tên, avatar, bio, thống kê gamification công khai, bài viết của B.
   - **Không** hiển thị nút Sửa hồ sơ, Đổi email, Đổi mật khẩu.
   - **Kiểm tra rò rỉ dữ liệu**: response `GET /users/{userIdB}` không được trả về thông tin nhạy cảm (mật khẩu, token, hoặc email cá nhân nếu thiết kế ẩn email người khác).
2. Mở `/users/999999999` hoặc `/users/abc` (userId không tồn tại / sai định dạng):
   - Hiển thị thông báo không tìm thấy người dùng rõ ràng, không crash trang, không lỗi 500.
3. Mở chính `/users/:userIdA` bằng tài khoản A:
   - Hiển thị đúng (hoặc tự chuyển về `MyProfilePage`), không lỗi.

## Phần C – Cập nhật hồ sơ (`UpdateProfileModal`)
1. Mở modal Sửa hồ sơ: các trường hiện tại được điền sẵn đúng.
2. Validation:
   - Tên trống / chỉ khoảng trắng / quá dài → báo lỗi rõ ràng, không gửi API.
   - Ký tự đặc biệt / Unicode / emoji / thẻ HTML (`<script>alert(1)</script>`, `<b>test</b>`) trong tên hoặc bio: lưu và hiển thị nguyên văn (escape HTML, không XSS).
   - Avatar URL không hợp lệ hoặc upload ảnh sai định dạng/quá dung lượng (nếu có upload): báo lỗi rõ ràng.
3. Cập nhật hợp lệ (tên, bio, avatar...):
   - Lưu thành công → toast/thông báo thành công, `ProfileCard` cập nhật ngay, F5 vẫn giữ nguyên.
   - Kiểm tra đồng bộ: tên/avatar mới có cập nhật trên Header và trên hồ sơ công khai khi B xem không.
4. Bấm Hủy / đóng modal khi đã sửa dở: không lưu thay đổi, mở lại modal vẫn thấy dữ liệu cũ.
5. Bấm Lưu liên tiếp nhanh: chống double-submit.

## Phần D – Đổi Email (`UpdateEmailModal`)
1. Mở modal Đổi email: kiểm tra các bước/trường (`newEmail`, nút Gửi OTP, `newEmailOtp`, `password`).
2. Validation & Luồng lỗi:
   - Email mới sai định dạng, trống, hoặc trùng với email hiện tại → báo lỗi rõ ràng.
   - Email mới đã thuộc về tài khoản khác (nhập email của B vào form của A) → BE từ chối với thông báo dịch rõ ràng (không lộ thông tin thừa).
   - Bấm Gửi OTP liên tiếp nhanh → kiểm tra có cooldown/rate-limit và đếm ngược gửi lại OTP không.
   - Nhập sai mã OTP hoặc sai mật khẩu hiện tại khi bấm Xác nhận (`PATCH /users/me/email`) → báo lỗi dịch rõ ràng, email cũ không bị đổi.
3. Nếu không có email phụ để nhận OTP thật: ghi rõ bước xác nhận OTP thành công vào mục "Cần xác nhận".

## Phần E – Đổi mật khẩu / Đặt mật khẩu (`SetPasswordModal`)
1. Mở modal Đổi mật khẩu (với tài khoản đăng nhập bằng email/password):
   - Validation: bỏ trống trường, mật khẩu mới quá ngắn/yếu không đạt policy, xác nhận mật khẩu mới không khớp → báo lỗi rõ ràng trên UI.
   - Nhập sai mật khẩu cũ (`oldPassword`) → BE từ chối, báo lỗi dịch rõ ràng.
   - (Nếu test đổi mật khẩu thành công trên tài khoản C: đăng xuất, đăng nhập lại bằng mật khẩu mới để xác nhận, sau đó **đổi lại mật khẩu cũ `VPHien@060305`** ngay lập tức.)
2. Trường hợp tài khoản OAuth chưa có mật khẩu (`POST /users/me/password`): nếu 3 tài khoản test đều đã có mật khẩu, ghi "Cần xác nhận" cho luồng Đặt mật khẩu lần đầu.

## Phần F – Tổng quan Gamification (`ProfileGamificationOverview`) & Bài viết (`ProfilePosts`)
1. `ProfileGamificationOverview`:
   - Kiểm tra hiển thị XP hiện tại, Cấp độ (Level), Chuỗi ngày học (Streak), tiến độ lên cấp (progress bar) và các chỉ số khác (nếu có).
   - Đối chiếu tính nhất quán: XP trên hồ sơ phải khớp với XP hiển thị trên Header/Dashboard.
   - Nếu người dùng mới hoàn thành 1 hoạt động có XP (ví dụ 1 bài tập/trận đấu), quay lại hồ sơ thấy XP tăng tương ứng.
2. `ProfilePosts`:
   - Hiển thị danh sách bài viết của người dùng đó trên hồ sơ (cả ở `MyProfilePage` và `UserProfilePage`).
   - Bấm vào bài viết → điều hướng đúng tới `/community/posts/:postId`.
   - Cuộn/tải thêm bài viết (nếu có nhiều bài) hoạt động mượt; khi chưa có bài viết nào → hiển thị trạng thái rỗng rõ ràng.

## Phần G – Đa ngôn ngữ (vi/en), Theme, Responsive & Accessibility
- Đa ngôn ngữ `vi/en`: toàn bộ nhãn trên `MyProfilePage`, `UserProfilePage`, 3 modal (Sửa hồ sơ, Đổi email, Đổi mật khẩu), gamification, bài viết, thông báo lỗi. Không lộ key i18n, không mã lỗi thô.
- Theme sáng/tối: độ tương phản của `ProfileCard`, progress bar gamification, các modal, nút bấm, danh sách bài viết. F5 giữ theme.
- Responsive `375x812`, `768x1024`, `1440x900`: bố cục hồ sơ, modal không bị tràn hoặc che nút Lưu trên mobile, không tràn ngang.
- Accessibility: điều hướng bàn phím (`Tab`, `Enter`, `Escape` đóng modal), focus visible, `aria-label` cho nút đóng modal/ẩn-hiện mật khẩu.

## Phần H – Độ ổn định & Console
- Mở DevTools Console & Network suốt quá trình test: không lỗi đỏ JS, không cảnh báo React nghiêm trọng, không lỗi 5xx.

## Quy tắc báo cáo
- Chỉ báo lỗi khi đã tái hiện được; ghi rõ các bước tái hiện, kết quả thực tế vs kỳ vọng, mức độ (Cao/Trung bình/Thấp), `requestId` nếu có.
- Lưu báo cáo từng vấn đề vào `qa-reports/user/<ten-loi>.md` và tổng hợp vào `qa-reports/user/SUMMARY.md`
  (bảng: mã, khu vực, mô tả, mức độ, trạng thái; kèm số ca đã chạy/đạt/lỗi/chưa test được theo từng Phần).
- Chụp screenshot (che thông tin nhạy cảm) vào `qa-reports/user/screenshots/` (tên: `<khu-vực>-<kịch-bản>-<lang>-<theme>-<viewport>.png`).
- Trường hợp nào không test được trên production (ví dụ hoàn tất đổi email thật, đặt mật khẩu lần đầu cho tài khoản OAuth) thì ghi vào mục "Cần xác nhận", không bỏ qua im lặng.
