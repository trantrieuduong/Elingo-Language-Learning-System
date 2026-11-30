# Feature Map – Luồng Thanh toán Premium (Bước 0)

Ngày khám phá: 2026-11-30 (UTC+7)
Tài khoản QA: `qapayment` (User ID: `94`, Email: `Stanton.Yundt78@example.org`, Role: `USER`, Newbie Cấp 1, 0 XP)

---

## 1. Trạng thái ban đầu (Trước khi kiểm thử)

- **Gói Premium hiện tại** (`/premium/my-subscription`): Không có gói đang hoạt động (`GET /api/v1/premium/subscriptions` trả mảng rỗng/null).
- **Lịch sử giao dịch** (`payment_transactions` cho `user_id = 94`): Trước khi bấm "Đăng ký gói" lần đầu, DB trống (0 giao dịch).
- **Thông báo** (`notifications` cho `user_id = 94`): `0` thông báo chưa đọc.
- **Cấu hình gói trong DB (`premium_plans`)**:
  - `id=1`: `Premium 1 month` | `79000.00 VND` | `duration_days = 30` | `is_active = 1`
  - `id=2`: `Premium 1 year` | `790000.00 VND` | `duration_days = 365` | `is_active = 1`

---

## 2. Bản đồ giao diện & Luồng người dùng

### 2.1. Điều hướng
- Menu **Bảng giá** trên thanh điều hướng gồm 2 mục:
  1. **Các gói Premium** (`/premium`)
  2. **Gói Premium của tôi** (`/premium/my-subscription`)

### 2.2. Trang Các gói Premium (`/premium`)
- **Banner**: `Gói đã đăng ký nếu có sẽ được cộng dồn thời hạn sử dụng.`
- **Thẻ gói 1**: `Premium 1 month` – `79.000 VND / 1 tháng` – Nút `Đăng ký gói`
- **Thẻ gói 2**: `Premium 1 year` – Nhãn `Giá tốt nhất` – `790.000 VND / 1 năm` – Nút `Đăng ký gói`

### 2.3. Modal Thanh toán (`Thanh toán gói Premium`)
Mở ra sau khi bấm `Đăng ký gói`:
- Tiêu đề: `Thanh toán gói Premium` / Phụ đề: `Quét mã QR để thanh toán`
- Mã QR VietQR (`https://vietqr.app/img?acc=...&bank=MBBank&amount=...&des=...&template=compact`)
- Trạng thái: `Đang chờ hệ thống xác nhận thanh toán...`
- Thông tin đơn:
  - `Gói đăng ký`: tên gói
  - `Số tiền`: định dạng tiền + nút `Sao chép`
  - `Nội dung chuyển khoản`: mã thanh toán (ví dụ `ELGO083B0314C8`) + nút `Sao chép`
  - `Số tài khoản`: `0556009686868` + nút `Sao chép`
  - `Chủ tài khoản`: `TRAN TRIEU DUONG` + nút `Sao chép`
  - `Ngân hàng`: `MBBank` + nút `Sao chép`
  - `Mã giao dịch`: `#<transactionId>`
- Hành động: Chỉ có nút `Đóng` (góc trên phải / chân modal). **Không có** đồng hồ đếm ngược, **không có** nút "Hủy giao dịch" hay "Tôi đã chuyển khoản".

### 2.4. Trang Gói Premium của tôi (`/premium/my-subscription`)
- Khu vực gói đang hoạt động (trạng thái rỗng: *"Bạn chưa có gói Premium nào đang hoạt động."*).
- Khu vực lịch sử giao dịch (trạng thái rỗng: *"Chưa có giao dịch thanh toán nào."*).

---

## 3. Giao tiếp API & WebSocket

### 3.1. REST Endpoints
- `GET /api/v1/users/me` `[200]` – Thông tin user hiện tại
- `GET /api/v1/premium/plans` `[200]` – Danh sách gói Premium
- `POST /api/v1/premium/checkout` `[200]` – Body: `{"planId": 1}` -> Trả về `transactionId`, `providerRefCode`, `amount`, `currency`, `bankName`, `bankAccount`, `bankAccountName`, `qrCodeUrl`, `createdAt`.
  - *Ghi nhận bất thường ban đầu*: Khi bấm "Đăng ký gói" 1 lần, trình duyệt phát **2 request `POST /api/v1/premium/checkout` liên tiếp** (`reqid=423`, `reqid=424`), cùng trả về `transactionId: 32`. Cần kiểm tra kỹ ở Phần A.
- `GET /api/v1/premium/transactions/{id}` `[200]` – **Polling** trạng thái giao dịch (`status: "PENDING"`, `isSuccess: false`, `paidAt: null`, `planName`).
- `GET /api/v1/premium/subscriptions` `[200]` – Thông tin gói đăng ký hiện tại
- `GET /api/v1/premium/transactions?page=1&size=10` `[200]` – Lịch sử giao dịch
- `GET /api/v1/notifications/unread-count` `[200]` – Số thông báo chưa đọc
- `GET /api/v1/notifications?page=1&size=10` `[200]` – Danh sách thông báo

### 3.2. Cơ chế cập nhật
- **Trạng thái thanh toán trên modal**: Dùng **REST polling** tới `GET /api/v1/premium/transactions/{id}` (không dùng WebSocket cho trạng thái giao dịch).
- **Thông báo người dùng**: Kết nối STOMP qua `ws://localhost:8080/api/v1/ws`, subscribe:
  - `/user/queue/notifications`
  - `/user/queue/xp-event`
  - `/user/queue/errors`

---

## 4. SePay Test Mode (`https://my.sepay.vn/testmode/transaction/simulate`)

- **Xác nhận môi trường**: URL `/testmode/`, sidebar `Test mode` được tick, banner `Test mode — dữ liệu không ảnh hưởng tài khoản thật`.
- **Hạn mức ngày**: `0 / 500 lượt hôm nay`.
- **Các trường trên form mô phỏng**:
  1. `Điền thông tin chuyển tiền từ mã VietQR` (ô nhập + kéo thả/dán/chọn ảnh)
  2. `Tài khoản ngân hàng *` (combobox)
  3. `Loại giao dịch *` (`Tiền vào` / `Tiền ra`)
  4. `Số tiền (VND) *` (1.000 – 499.000.000 đ + nút chọn nhanh)
  5. `Nội dung chuyển khoản` (textarea + nút chèn mã `ELGO` / tạo nội dung không mã)
  6. Nút `Gửi giao dịch thử`
- **Webhook Log & Replay**:
  - Trang danh sách giao dịch test: `https://my.sepay.vn/testmode/transaction` -> chi tiết giao dịch `/detail/{id}`.
  - Mục `Webhooks` -> nút `Xem` mở modal `Webhooks đã bắn`, hiển thị HTTP status, thời gian, URL webhook (`.../api/v1/webhooks/payments/sepay`), payload gửi đi và phản hồi từ backend.
  - *Ghi nhận*: Không thấy nút `Replay` trực tiếp trong modal `Webhooks đã bắn` tại trang chi tiết giao dịch (sẽ kiểm tra thêm ở mục Nhật ký webhook nếu có khi chạy Phần E).

---

## 5. Kế hoạch mô phỏng tiết kiệm (Ước tính ~20-23 / 500 lượt)

| Nhóm | Kịch bản | Dự kiến lượt SePay | Ghi chú gộp |
| :--- | :--- | :---: | :--- |
| Phần A | Trang gói, đặt đơn, double-click, F5/Back, lỗi mạng | 0 | Case đóng tab thanh toán gộp vào C1 |
| Phần B | Thanh toán thành công gói 1 tháng (B1) | 1 | Đang mở modal, kiểm tra tự cập nhật, WS, DB, mở khóa bộ từ |
| Phần B + C | Đóng tab thanh toán gói 1 tháng -> thanh toán (A5 + C1) | 1 | Test đóng tab + cộng dồn 1 tháng |
| Phần B + C + F | Mở 2 tab gói 1 năm -> thanh toán (B2 + C2 + F3) | 1 | Test gói 1 năm + cộng dồn 1 năm + 2 tab |
| Phần D | Sai số tiền (5), sai nội dung (8-9), tiền ra (1) | ~14-15 | Dùng các đơn PENDING hoặc mã biến thể |
| Phần E | Replay (0) + Trùng mã đã SUCCESS (gộp D2) + Đồng thời (2) | 2 | Kiểm tra idempotency & concurrency |
| Phần F | Offline -> Online (1), Logout -> Login (1) | 2 | Case quá hạn 24h sẽ hỏi user |
| Phần G, H, I | Bảo mật (curl/IDOR/client price), Gói của tôi, i18n/Theme/Responsive | 0 | Không tốn lượt SePay |
| **Tổng** | | **~21-22 lượt** | Rất an toàn trong hạn mức 500 lượt/ngày |
