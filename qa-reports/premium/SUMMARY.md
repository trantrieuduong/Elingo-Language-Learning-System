# Báo cáo Tổng hợp Kiểm thử Luồng Thanh toán Premium (QA Report)

- **Ngày kiểm thử**: 2026-11-30 (UTC+7)
- **Môi trường**: Frontend `http://localhost:5173`, Backend `http://localhost:8080/api/v1`, SePay Test Mode (`https://my.sepay.vn/testmode/`), MySQL `elingo` (chỉ đọc `SELECT`)
- **Tài khoản QA**: `qapayment` (`id=94`, `Stanton.Yundt78@example.org`)
- **Hạn mức SePay đã sử dụng**: `20 / 500 lượt hôm nay` (còn 480 lượt)
- **WebSocket log**: [part-bc-notifications.log](ws-logs/part-bc-notifications.log)

---

## 1. Bảng kết quả Test Case theo phần

| Phần | Hạng mục kiểm thử | Kết quả | Ghi chú ngắn |
| :--- | :--- | :---: | :--- |
| **A1** | Hiển thị gói, giá, đơn vị, nhãn, i18n giá | **Cần xác nhận** | Giá định dạng đúng (`79.000 VND` VI / `79,000 VND` EN); tên gói lấy từ DB nên vẫn là tiếng Anh ở bản VI; chưa hiển thị số tiền/phần trăm tiết kiệm gói năm |
| **A2** | Chưa đăng nhập xem gói & bấm đăng ký | **Khác thiết kế** | Xem được 2 gói nhưng ẩn hoàn toàn nút `Đăng ký gói`; đăng nhập xong về `/dashboard` thay vì quay lại `/premium` |
| **A3** | Đặt đơn từng gói, khớp QR/API/DB, mã duy nhất | **Pass** | Mỗi lần tạo mã `ELGO...` duy nhất, khớp 100% UI/API/DB |
| **A4** | Double-click & đặt nhiều đơn liên tiếp | **Fail** | Đặt liên tiếp tạo đơn `PENDING` mới (không giới hạn); double-click nhanh làm modal tự đóng ngay (xem bug) |
| **A5** | F5 / Back / Đóng tab khi thanh toán | **Pass (1 phần)** | Đóng tab rồi thanh toán vẫn kích hoạt đúng; F5 làm mất modal và không có nút mở lại QR cho đơn `PENDING` cũ |
| **A6** | Trạng thái nút & lỗi mạng khi đặt đơn | **Pass** | Offline hiển thị lỗi rõ ràng + nút `Thử lại`, bật mạng lại đặt thành công |
| **B1** | Thanh toán thành công gói 1 tháng | **Pass** | Tự cập nhật modal sau ~5s, DB `SUCCESS`, tạo `user_subscriptions` |
| **B2** | Thanh toán thành công gói 1 năm | **Pass** | Tự cập nhật modal, DB `SUCCESS`, cộng `+365 ngày` |
| **B3** | Mở khóa bộ từ Premium ngay lập tức | **Pass** | Truy cập `/decks/lunar-new-year` học được ngay, không cần đăng xuất |
| **B4** | Thời gian UI cập nhật | **Pass** | WebSocket notification ~2s, modal polling ~5s (< 10s, không cần F5) |
| **B5** | Chuông thông báo (số lượng, ngôn ngữ, đã đọc) | **Pass** | Tăng đúng +1, hiển thị đúng VI/EN động, đánh dấu đã đọc hoạt động |
| **B6** | Email xác nhận thanh toán | **Chưa kiểm tra** | Không có file stdout log của backend trong workspace để kiểm tra log gửi mail |
| **C1** | Cộng dồn gói tháng khi còn hạn | **Pass** | `30/12/2026` + 30 ngày = `29/01/2027` |
| **C2** | Cộng dồn gói năm & gói tháng sau gói năm | **Fail (UI)** | Ngày hết hạn cộng dồn đúng (`+365 ngày`), nhưng card gói hiện tại vẫn giữ tên `Premium 1 month` |
| **C3** | Tài khoản đã hết hạn mua lại | **Chưa kiểm tra** | Tài khoản QA ban đầu chưa có gói `EXPIRED` |
| **C4** | Đối chiếu ngày UI với DB (UTC+7) | **Pass** | Khớp từng phút (`12:53` UTC+7) và định dạng đúng theo VI/EN |
| **C5** | Nhiều giao dịch thành công liên tiếp | **Pass** | Cập nhật chung 1 `user_subscriptions`, lịch sử hiển thị đủ mọi giao dịch |
| **D1** | Sai số tiền (thiếu 1đ, thừa 1đ, nhỏ, chéo gói) | **Pass (theo thiết kế)** | Đúng chủ đích thiết kế (thiếu không ghi nhận, thừa vẫn kích hoạt); chỉ cần bổ sung warning/hướng dẫn liên hệ admin phía FE (Minor) |
| **D2** | Sai / biến thể nội dung chuyển khoản | **Pass** | SePay lọc không mã/rỗng/gạch/chữ thường; backend từ chối thiếu ký tự/mã lạ; khớp mã trong câu dài; idempotent mã đã `SUCCESS` |
| **D3** | Sai loại giao dịch (`Tiền ra`) | **Pass** | SePay bỏ qua không bắn webhook |
| **D4** | Mã của người dùng khác | **Chưa kiểm tra** | Chỉ có 1 tài khoản QA `qapayment` |
| **E1-E2** | Replay webhook trên SePay (3 lần) | **Pass** | Backend trả `200 OK`, không cộng trùng, không thêm thông báo |
| **E3** | Mô phỏng lại mã đơn đã `SUCCESS` | **Pass** | Backend ghi `IGNORED`, trả `200`, không cộng trùng |
| **E4** | Hai mô phỏng đồng thời (< 1s) | **Pass** | SePay `#55912` (`PROCESSED`) & `#55913` (`IGNORED`), chỉ kích hoạt đúng 1 lần |
| **F1** | Đơn chờ quá hạn (TTL 24h) | **Chưa kiểm tra** | TTL là 24 giờ (`PremiumScheduler`), không đủ thời gian chờ và không sửa DB |
| **F2** | Offline lúc webhook đến -> Online lại | **Pass** | Tự đồng bộ sang thành công sau ~4.5s khi Online lại |
| **F3** | Hai tab cùng tài khoản | **Pass** | Thông báo chuông tăng đúng +1 ở cả 2 tab, không nhân đôi |
| **F5** | Đăng xuất lúc đơn chờ -> thanh toán -> đăng nhập | **Pass** | Giao dịch kích hoạt đúng cho `qapayment`, đăng nhập lại thấy đủ |
| **G1-G5** | Bảo mật nhanh (Secret, IDOR, Webhook 401, Auth URL, Client price) | **Pass** | Không lộ secret; IDOR trả `404`; Webhook thiếu/sai key trả `401`; chưa login bị redirect `/login`; server bỏ qua `amount` client gửi |
| **H** | Trang `Gói Premium của tôi` & Menu | **Pass** | Active menu đúng, thứ tự mới nhất trước, phân trang 10 dòng/trang chính xác |
| **I** | i18n, Dark mode, Responsive, Accessibility | **Fail (Minor)** | Đổi ngôn ngữ lúc mở modal tạo đơn mới; Grid 3 cột lệch trái; Modal thiếu focus trap & `aria-live` |

---

## 2. Bảng các giao dịch mô phỏng trên SePay Test Mode (`20 / 500`)

| Lần | Thời gian (UTC+7) | SePay ID | Loại / Số tiền | Nội dung gửi | Đơn Elingo | Mục đích | Kết quả Webhook / DB / UI |
| :---: | :--- | :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | 12:53:43 | `#55895` | Tiền vào / `79.000` | `ELGO80EF130BF4` | `#38` | B1: Gói 1 tháng | `200` / `PROCESSED` -> `SUCCESS`, mở khóa Premium |
| 2 | 12:56:27 | `#55896` | Tiền vào / `79.000` | `ELGO413D70188F` | `#36` | A5 + C1: Đóng modal + cộng dồn 1 tháng | `200` / `PROCESSED` -> `SUCCESS` (`29/01/2027`) |
| 3 | 12:57:41 | `#55897` | Tiền vào / `790.000` | `ELGO1D502AB338` | `#39` | B2 + C2 + F3: Gói 1 năm + 2 tab | `200` / `PROCESSED` -> `SUCCESS` (`29/01/2028`) |
| 4 | 12:59:40 | `#55898` | Tiền vào / `78.999` | `ELGO3584F4C44B` | `#40` | D1: Thiếu 1đ | `200` / `IGNORED` -> Giữ `PENDING`, UI im lặng |
| 5 | 13:00:11 | `#55899` | Tiền vào / `79.001` | `ELGO083B0314C8` | `#32` | D1: Thừa 1đ | `200` / `PROCESSED` -> Kích hoạt (`28/02/2028`) |
| 6 | 13:00:38 | `#55900` | Tiền vào / `1.000` | `ELGOE907A6CE7F` | `#34` | D1: Rất nhỏ | `200` / `IGNORED` -> Giữ `PENDING` |
| 7 | 13:01:11 | `#55901` | Tiền vào / `790.000` | `ELGO40C88D8CD9` | `#35` | D1: Tiền gói năm cho đơn tháng | `200` / `PROCESSED` -> Kích hoạt 1 tháng (`29/03/2028`) |
| 8 | 13:01:31 | `#55902` | Tiền vào / `79.000` | `ELGOB5CF84D427` | `#33` | D1: Tiền gói tháng cho đơn năm | `200` / `IGNORED` -> Giữ `PENDING` |
| 9 | 13:02:15 | `#55903` | Tiền vào / `79.000` | `Chuyen khoan mua goi premium` | — | D2: Không mã | SePay bỏ qua (không gửi webhook) |
| 10 | 13:02:36 | `#55904` | Tiền vào / `79.000` | `""` (SePay tự điền) | — | D2: Nội dung rỗng | SePay bỏ qua (không gửi webhook) |
| 11 | 13:02:28 | `#55905` | Tiền vào / `79.000` | `ELGO9999999999` | — | D2: Mã không tồn tại | `200` / `IGNORED` (`tx=NULL`) |
| 12 | 13:02:43 | `#55906` | Tiền vào / `79.000` | `ELGO57CDB0E61` | `#37` | D2: Thiếu 1 ký tự | `200` / `IGNORED` (`tx=NULL`) |
| 13 | 13:03:00 | `#55907` | Tiền vào / `79.000` | `ELGO-57CD-B0E6-1C` | `#37` | D2: Gạch ngang xen giữa | SePay bỏ qua (không khớp regex) |
| 14 | 13:03:12 | `#55908` | Tiền vào / `79.000` | `elgo57cdb0e61c` | `#37` | D2: Mã viết thường | SePay bỏ qua (sai tiền tố hoa) |
| 15 | 13:03:26 | `#55909` | Tiền vào / `79.000` | `NGUYEN VAN A ... ELGO57CDB0E61C cam on` | `#37` | D2: Mã lẫn trong câu dài | `200` / `PROCESSED` -> Kích hoạt (`28/04/2028`) |
| 16 | 13:03:52 | `#55910` | Tiền vào / `79.000` | `ELGO80EF130BF4` | `#38` | D2 + E3: Mã đơn đã `SUCCESS` | `200` / `IGNORED` -> Idempotent |
| 17 | 13:04:15 | `#55911` | **Tiền ra** / `79.000` | `ELGO3584F4C44B` | `#40` | D3: Loại giao dịch `Tiền ra` | SePay bỏ qua |
| 18 | 13:07:24 | `#55912` | Tiền vào / `79.000` | `ELGO5F8A484B17` | `#41` | E4: Đồng thời (lần 1) | `200` / `PROCESSED` -> Kích hoạt 1 lần (`28/05/2028`) |
| 19 | 13:07:25 | `#55913` | Tiền vào / `79.000` | `ELGO5F8A484B17` | `#41` | E4: Đồng thời (lần 2) | `200` / `IGNORED` -> Không cộng trùng |
| 20 | 13:09:26 | `#55914` | Tiền vào / `79.000` | `ELGO6B9853566A` | `#42` | F2: Offline -> Online | `200` / `PROCESSED` -> Modal tự đồng bộ (`27/06/2028`) |
| 21* | 13:10:37 | `#55915` | Tiền vào / `79.000` | `ELGO3584F4C44B` | `#40` | F5: Thanh toán lúc đăng xuất | `200` / `PROCESSED` -> Login lại thấy `SUCCESS` (`27/07/2028`) |

*(Lưu ý: Lượt 1-20/21 trên SePay dashboard đếm tổng `20 / 500 lượt hôm nay` tính đến thời điểm kết thúc F5; Replay 3 lần cho `#55895` dùng nút `Phát lại` không tốn lượt mô phỏng mới).*

---

## 3. Danh sách lỗi đã ghi nhận

- **Minor**:
  1. [Modal thanh toán thiếu cảnh báo rõ ràng về việc chuyển sai số tiền (thiếu/thừa) và hướng dẫn liên hệ admin](bug-payment-amount-mismatch-missing-fe-warning.md)
  2. [Double-click nút Đăng ký gói tạo giao dịch PENDING nhưng tự động đóng modal thanh toán](bug-double-click-closes-checkout-modal.md)
  3. [Đổi ngôn ngữ khi đang mở modal thanh toán tự động tạo giao dịch và mã thanh toán mới](bug-language-switch-creates-new-checkout-transaction.md)
  4. [Gia hạn cộng dồn bằng gói 1 năm khi đang có gói 1 tháng nhưng trang Gói của tôi vẫn hiển thị tên gói cũ](bug-subscription-title-not-updated-on-upgrade.md)
  5. [Modal thanh toán thiếu focus trap và aria-live cho thông báo trạng thái](bug-checkout-modal-accessibility-focus-and-aria-live.md)
- **Cosmetic**:
  6. [Trang Các gói Premium dùng Grid 3 cột làm 2 thẻ gói bị lệch trái và trống cột phải trên desktop](bug-premium-grid-left-aligned-empty-column.md)

---

## 4. Chính sách thực tế đã quan sát

- **Thiếu tiền (`transferAmount < expectedAmount`)**: Backend ghi webhook `IGNORED`, trả `200`, giữ đơn ở trạng thái `PENDING`, không thông báo trên UI.
- **Thừa tiền (`transferAmount >= expectedAmount`)**: Backend chấp nhận thanh toán, kích hoạt gói theo `plan_id` của đơn, không hoàn/không cảnh báo phần tiền thừa.
- **Đơn trùng / Đặt nhiều đơn**: Mỗi lần mở modal đặt đơn tạo 1 giao dịch `PENDING` mới hoàn toàn (không giới hạn ở mức 5-6 đơn, không tái sử dụng đơn `PENDING` cũ). Riêng cặp request đồng thời do React StrictMode gửi cùng millisecond được backend gộp trả về cùng 1 `transactionId`.
- **Quá hạn đơn (`PENDING` TTL)**: Theo `PremiumScheduler.java`, job chạy định kỳ chuyển các giao dịch `PENDING` quá **24 giờ** sang `FAILED` (chưa kiểm thử thực tế do không thể chờ 24h).

---

## 5. Sơ đồ chuỗi sự kiện (Thanh toán thành công)

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant UI as Frontend (React)
    participant API as Backend REST
    participant SePay as SePay Test Mode
    participant DB as MySQL DB
    participant WS as STOMP WebSocket

    User->>UI: Bấm "Đăng ký gói"
    UI->>API: POST /api/v1/premium/checkout {planId}
    API->>DB: INSERT payment_transactions (PENDING, ELGO...)
    API-->>UI: 200 OK (QR, mã ELGO..., transactionId)
    UI->>UI: Mở modal QR + Polling GET /transactions/{id}

    User->>SePay: Mô phỏng chuyển khoản đúng số tiền & mã ELGO...
    SePay->>API: POST /api/v1/webhooks/payments/sepay
    API->>DB: Kiểm tra chữ ký, mã đơn, số tiền (>= expected)
    API->>DB: UPDATE payment_transactions = SUCCESS
    API->>DB: INSERT/UPDATE user_subscriptions (+duration_days)
    API->>DB: INSERT payment_webhook_logs (PROCESSED) & notifications
    API-->>SePay: 200 OK
    API-->>WS: Push /user/queue/notifications (SUBSCRIPTION_ACTIVATED)
    WS-->>UI: Cập nhật chuông thông báo (~2s)
    UI->>API: Polling GET /transactions/{id} (~5s)
    API-->>UI: 200 OK (status: SUCCESS, isSuccess: true)
    UI->>UI: Tự chuyển màn hình "Thanh toán thành công!"
```

---

## 6. Khác thiết kế / Cần xác nhận & Chưa kiểm tra được

- **Khác thiết kế / Cần xác nhận**:
  - Tên gói `Premium 1 month` / `Premium 1 year` lấy từ dữ liệu DB nên hiển thị tiếng Anh trên giao diện tiếng Việt.
  - Trang `/premium` không hiển thị mức tiết kiệm của gói năm (`790.000` so với `948.000`).
  - Khi chưa đăng nhập, trang `/premium` ẩn nút `Đăng ký gói` thay vì bấm vào mới chuyển đăng nhập; sau khi đăng nhập thì về `/dashboard` thay vì quay lại `/premium`.
- **Chưa kiểm tra được**:
  - **F1**: Job hủy đơn quá hạn 24 giờ (do giới hạn thời gian phiên test và quy tắc không sửa DB).
  - **C3**: Tài khoản có gói `EXPIRED` mua gia hạn lại.
  - **B6**: Xác minh nội dung email bất đồng bộ (không có log stdout của backend trong workspace).
  - **D4**: Thanh toán chéo mã của người dùng khác (chỉ có 1 tài khoản QA).
