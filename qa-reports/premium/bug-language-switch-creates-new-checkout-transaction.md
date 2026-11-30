---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Đổi ngôn ngữ khi đang mở modal thanh toán tự động tạo giao dịch và mã thanh toán mới"
labels: bug
assignees: ""
---

## Mô tả

Khi người dùng đang mở modal thanh toán (đã có mã QR và mã chuyển khoản), nếu người dùng chuyển đổi ngôn ngữ giao diện (ví dụ từ `vi` sang `en`), `useEffect` khởi tạo phiên thanh toán bị kích hoạt lại và gọi API tạo một giao dịch `PENDING` hoàn toàn mới với mã thanh toán khác.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Vào `http://localhost:5173/premium`, bấm `Đăng ký gói` `Premium 1 month`.
2. Modal mở ra với đơn `#44` (`ELGOFE64BCAA15`).
3. Trong lúc modal đang mở, bấm nút chuyển đổi ngôn ngữ từ tiếng Việt (`VI`) sang tiếng Anh (`EN`).

## Hành vi hiện tại (Current Behavior)

- UI: Modal giữ nguyên trạng thái mở nhưng nội dung chuyển khoản bị đổi sang mã mới `ELGOAAE71896FA` (`#45`).
- API: Trình duyệt phát lại `POST /api/v1/premium/checkout` `[200]`, trả về `transactionId: 45`.
- DB: Sinh thêm bản ghi `payment_transactions.id=45` (`ELGOAAE71896FA`, `PENDING`) bên cạnh `#44` (`ELGOFE64BCAA15`, `PENDING`).

## Hành vi mong đợi (Expected Behavior)

Đổi ngôn ngữ giao diện chỉ nên dịch lại text trên UI của modal hiện tại, tuyệt đối không gọi lại `POST /api/v1/premium/checkout` để tạo đơn mới làm thay đổi mã thanh toán của người dùng.

## Screenshot

Không chụp riêng; đã xác minh qua Network log và DB (`payment_transactions.id=44` và `45`).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**.
- Gây nhầm lẫn và tạo đơn rác; nếu người dùng vừa quét QR hoặc copy mã cũ mà đổi ngôn ngữ thì giao dịch hiển thị trên màn hình không còn khớp với mã họ đang chuyển.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi -> en
- Theme: Light
- Tài khoản QA: `qapayment` (`id=94`)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/premium
