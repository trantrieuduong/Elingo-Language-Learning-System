# Tổng hợp kết quả kiểm thử module AUTH

- **Ứng dụng:** Elingo Language Learning System (`http://localhost:5173`)
- **Môi trường:** Windows, Chrome (Chrome DevTools MCP)
- **Tài khoản test sử dụng:** `qa+1764251960@example.com` (Username: `qa1764251960`)
- **Viewport kiểm thử:** `1440x900` (Desktop), `768x1024` (Tablet), `375x812` (Mobile)

---

## 1. Bảng tổng hợp Test Case

| ID | Nhóm chức năng | Kịch bản kiểm thử | Kết quả | Ghi chú |
| --- | --- | --- | --- | --- |
| TC-01 | Điều hướng / Guard | Truy cập `/dashboard` khi chưa đăng nhập | Pass | Tự động redirect về `/login` |
| TC-02 | Đăng ký (`/signup`) | Happy path đăng ký tài khoản hợp lệ (`Jfabfad@^j1213`) | Pass | Chuyển hướng sang `/account-verification` |
| TC-03 | Đăng ký (`/signup`) | Để trống tất cả các trường và submit | Fail | `Confirm Password` không báo lỗi `required` |
| TC-04 | Đăng ký (`/signup`) | Email sai định dạng (`abc`, `abc@`, `a@b`) | Pass | Chặn client-side: `Email format is invalid.` |
| TC-05 | Đăng ký (`/signup`) | Mật khẩu yếu (`123`, `abc`) | Pass | Chặn client-side với thông báo rule mật khẩu |
| TC-06 | Đăng ký (`/signup`) | Mật khẩu quá dài (>100 ký tự, test 104 ký tự) | Fail | Server trả `500`, UI báo `Unknown error. Please try again.` |
| TC-07 | Đăng ký (`/signup`) | Xác nhận mật khẩu không khớp | Pass | Hiển thị `Passwords do not match.` |
| TC-08 | Đăng ký (`/signup`) | Email đã tồn tại (`qa+1764251960@example.com`) | Pass | `400`, UI báo `Email already exists.` |
| TC-09 | Đăng ký (`/signup`) | Double-click nút `Create account` | Pass | Chỉ gửi 1 request `POST /api/v1/auth/signup` |
| TC-10 | Verify (`/account-verification`) | Happy path nhập OTP đúng từ Redis (`760880`) | Pass | `200`, chuyển hướng về `/login` |
| TC-11 | Verify (`/account-verification`) | Để trống OTP và submit | Pass | Chặn client-side: `OTP code is required.` |
| TC-12 | Verify (`/account-verification`) | Nhập OTP sai (`000000`) và nhấn Enter | Pass | `400`, UI báo `OTP code is incorrect or has expired.` |
| TC-13 | Verify (`/account-verification`) | Gửi lại OTP liên tiếp (Resend OTP) | Pass | `200`, nút chuyển sang `disabled` + đếm ngược `1:00` |
| TC-14 | Verify (`/account-verification`) | F5 (reload) tại màn hình `/account-verification` | Pass | Giữ nguyên URL và trạng thái email để tiếp tục verify |
| TC-15 | Verify (`/account-verification`) | Double-click nút `Verify account` | Pass | Chỉ gửi 1 request `POST /api/v1/auth/account-verifications` |
| TC-16 | Đăng nhập (`/login`) | Happy path đăng nhập bằng Email + mật khẩu đúng | Pass | `200`, chuyển hướng về `/dashboard` |
| TC-17 | Đăng nhập (`/login`) | Để trống các trường và submit | Pass | Báo lỗi `Email or Username is required.` và `Password is required.` |
| TC-18 | Đăng nhập (`/login`) | Sai mật khẩu vs Email không tồn tại | Pass | Đều trả `401` + `Email/Username or password is incorrect.` (không lộ thông tin) |
| TC-19 | Đăng nhập (`/login`) | Nhấn Enter để submit & Double-click `Sign in` | Pass | Chỉ gửi 1 request `POST /api/v1/auth/login` |
| TC-20 | Điều hướng / Guard | Truy cập `/login`, `/signup`, `/account-verification`, `/reset-password` khi đã login | Pass | Đều tự động redirect về `/dashboard` |
| TC-21 | Điều hướng / Guard | F5 tại `/dashboard` khi đã đăng nhập | Pass | Giữ phiên đăng nhập (`/api/v1/auth/refresh` -> `200`) |
| TC-22 | Đăng xuất | Bấm `Sign out`, sau đó bấm Back và truy cập `/dashboard` | Pass | Redirect về `/login`, Back và `/dashboard` đều bị chặn |
| TC-23 | Quên mật khẩu (`/reset-password`) | Happy path gửi OTP -> nhập OTP (`390992`) -> đặt mật khẩu mới -> login lại | Pass | `200`, báo `Password reset successfully.`, login lại thành công |
| TC-24 | Quên mật khẩu (`/reset-password`) | Để trống email / Email sai định dạng khi bấm `Send OTP` | Pass | Chặn client-side (`Email is required.` / `Email format is invalid.`) |
| TC-25 | Quên mật khẩu (`/reset-password`) | Email chưa tồn tại (`nonexistent+999@example.com`) | Fail | Trả `404` + `Email does not exist.` (lộ thông tin email tồn tại) |
| TC-26 | Quên mật khẩu (`/reset-password`) | Double-click `Send OTP` và `Confirm reset password` | Pass | Chỉ gửi 1 request mỗi thao tác, nút `Send OTP` có cooldown |
| TC-27 | Quên mật khẩu (`/reset-password`) | Mật khẩu mới >100 ký tự (104 ký tự) với OTP hợp lệ | Fail | Server trả `500` và vô hiệu hóa luôn OTP hợp lệ đó |
| TC-28 | Quên mật khẩu (`/reset-password`) | Nhập OTP sai (`000000`) | Pass | `400`, UI báo `OTP code is incorrect or has expired.` |
| TC-29 | Quên mật khẩu (`/reset-password`) | F5 (reload) sau khi đã gửi OTP | Fail | Mất toàn bộ dữ liệu form và bộ đếm ngược `Resend` |
| TC-30 | Kỹ thuật (Console/Network) | Kiểm tra Console & Network khi chưa đăng nhập | Fail | Tự gọi `POST /api/v1/auth/refresh` trả `401` mỗi lần tải trang; lỗi `[GSI_LOGGER]` ở `/login` |
| TC-31 | Giao diện & Responsive | Kiểm tra bố cục, tràn ngang, thứ tự Tab, touch target (`375x812`, `768x1024`, `1440x900`) | Fail (Cosmetic) | Không tràn ngang, Tab đúng thứ tự; nhưng nút `Send OTP` (`20px`) và icon mắt (`28x28px`) nhỏ hơn 44px trên mobile, thiếu `aria-label` |

---

## 2. Danh sách lỗi theo mức độ

### Critical
- Không ghi nhận lỗi mức Critical.

### Major
1. [signup-long-password-500.md](signup-long-password-500.md) — Đăng ký với mật khẩu quá dài (>100 ký tự) gây lỗi `500 Internal Server Error`.
2. [reset-password-long-password-500-consumes-otp.md](reset-password-long-password-500-consumes-otp.md) — Đặt lại mật khẩu với mật khẩu >100 ký tự gây lỗi `500` và vô hiệu hóa luôn mã OTP hợp lệ.
3. [reset-password-email-enumeration.md](reset-password-email-enumeration.md) — Chức năng Quên mật khẩu lộ thông tin email có tồn tại trong hệ thống (`404 - Email does not exist.`).

### Minor
4. [auth-refresh-401-console-error-on-unauthenticated-load.md](auth-refresh-401-console-error-on-unauthenticated-load.md) — Tự động gọi `POST /api/v1/auth/refresh` trả `401` và ghi lỗi Console mỗi lần tải trang khi chưa đăng nhập.
5. [signup-confirm-password-missing-required-error.md](signup-confirm-password-missing-required-error.md) — Trường `Confirm Password` không báo lỗi bắt buộc khi để trống form Đăng ký.
6. [reset-password-f5-loses-form-state.md](reset-password-f5-loses-form-state.md) — Tải lại trang (F5) tại `/reset-password` làm mất toàn bộ dữ liệu và bộ đếm ngược OTP.
7. [google-signin-origin-error-on-login.md](google-signin-origin-error-on-login.md) — Console báo lỗi cấu hình origin Google Sign-In (`[GSI_LOGGER]`) tại `/login`.

### Cosmetic
8. [mobile-touch-target-too-small-and-a11y.md](mobile-touch-target-too-small-and-a11y.md) — Vùng chạm nút `Send OTP` (`20px`) và nút ẩn/hiện mật khẩu (`28x28px`) nhỏ hơn `44px` trên mobile, thiếu `aria-label` và `autocomplete`.

---

## 3. Cần xác nhận

1. **Quy tắc mật khẩu với dữ liệu test:** Chuỗi mật khẩu mẫu `jfabfad@^j1213` không có chữ cái viết hoa nên bị rule mật khẩu (`At least one uppercase and one lowercase letter`) chặn ở `/signup`. Trong quá trình kiểm thử happy path đã sử dụng `Jfabfad@^j1213` (và `Jfabfad@^j1214` khi đổi mật khẩu).
2. **Hiển thị email tại `/account-verification`:** Trang chỉ hiển thị câu chung `"Enter the 6-digit code sent to your registered email."` thay vì hiển thị cụ thể địa chỉ email vừa đăng ký.
3. **Đường dẫn `/forgot-password`:** Khi truy cập trực tiếp `/forgot-password`, hệ thống hiển thị `Page not found` vì route thực tế của luồng quên mật khẩu là `/reset-password`.

---

## 4. Những phần chưa kiểm tra được

- **OTP hết hạn tự nhiên theo thời gian thực (TTL expiry):** Chưa chờ hết thời gian sống thực tế của key OTP trong Redis để kiểm tra hành vi hết hạn theo thời gian (mới kiểm tra OTP sai `000000` và OTP bị vô hiệu hóa sau lỗi 500).
- **Đăng nhập bằng Username:** Mới kiểm tra đăng nhập bằng Email (`qa+1764251960@example.com`), chưa kiểm tra đăng nhập bằng Username (`qa1764251960`).
- **Đăng nhập bằng Google (OAuth):** Không thể thực hiện do lỗi cấu hình origin trên môi trường `http://localhost:5173`.
- **Responsive của `/account-verification` ở `375x812` và `768x1024`:** Đã kiểm tra responsive đầy đủ cho `/login`, `/signup`, `/reset-password`; màn hình `/account-verification` mới kiểm tra ở `1440x900`.
- **Bàn phím ảo thật trên thiết bị di động:** Đã kiểm tra bằng mobile emulation (`375x812`) về focus và khả năng cuộn tới input/nút submit, chưa kiểm tra trên thiết bị di động vật lý khi bàn phím ảo hệ điều hành bật lên.
