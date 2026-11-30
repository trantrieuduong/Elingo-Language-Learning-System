---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Modal thanh toán thiếu cảnh báo rõ ràng về việc chuyển sai số tiền (thiếu/thừa) và hướng dẫn liên hệ admin"
labels: bug
assignees: ""
---

## Mô tả

Theo thiết kế nghiệp vụ: người dùng bắt buộc chuyển khoản **đúng số tiền và đúng nội dung**. Nếu chuyển **thiếu tiền**, hệ thống sẽ không ghi nhận kích hoạt gói; nếu chuyển **thừa tiền**, hệ thống vẫn kích hoạt gói theo đơn đã tạo (không tự động hoàn phần chênh lệch). Trường hợp có sai sót, người dùng cần liên hệ admin để được hỗ trợ.

Tuy nhiên, trên modal thanh toán hiện tại chỉ có lưu ý chung về chuyển đúng số tiền và nội dung, chưa có cảnh báo/hướng dẫn cụ thể phía frontend về hệ quả khi chuyển thiếu/thừa tiền cũng như cách thức liên hệ admin khi gặp sự cố (và khi có webhook thiếu tiền gửi về, modal vẫn giữ nguyên trạng thái chờ mà không có hướng dẫn gì thêm).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Đăng nhập tài khoản `qapayment`, truy cập `http://localhost:5173/premium`.
2. Bấm `Đăng ký gói` **Premium 1 month** (`79.000 VND`) để mở modal thanh toán.
3. Quan sát nội dung lưu ý trên modal thanh toán.
4. Thử mô phỏng chuyển thiếu (`78.999 VND` cho đơn `#40`) hoặc chuyển thừa (`790.000 VND` cho đơn `#35`) trên SePay Test mode.

## Hành vi hiện tại (Current Behavior)

- Modal thanh toán chưa nêu rõ cảnh báo: chuyển thiếu sẽ không tự kích hoạt, chuyển thừa chỉ kích hoạt đúng gói đã chọn, và không hiển thị thông tin/hướng dẫn liên hệ admin nếu người dùng chuyển sai số tiền.
- Khi người dùng lỡ chuyển thiếu tiền (`#40`, `78.999 VND`), UI vẫn giữ nguyên *"Đang chờ hệ thống xác nhận thanh toán..."* mà không có gợi ý hỗ trợ.

## Hành vi mong đợi (Expected Behavior)

Bổ sung thông báo cảnh báo (warning) rõ ràng ngay trên modal thanh toán phía frontend:
- Nhấn mạnh người dùng cần chuyển **chính xác số tiền** (không chuyển thiếu hoặc thừa) và **đúng nội dung chuyển khoản**.
- Nêu rõ nếu chuyển sai số tiền (thiếu/thừa) hoặc đã chuyển khoản nhưng chưa thấy kích hoạt sau ít phút, vui lòng **liên hệ Admin / bộ phận hỗ trợ** (kèm thông tin liên hệ hoặc nút/link hỗ trợ và mã giao dịch `#<id>`).

## Screenshot

Đã ghi nhận trong phiên kiểm thử modal thanh toán và các giao dịch SePay `#55898`, `#55899`, `#55901`.

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor** (Cải thiện UX / Cảnh báo phòng ngừa sai sót cho người dùng).
- Backend hoạt động đúng theo chủ đích thiết kế, chỉ cần bổ sung warning & hướng dẫn liên hệ admin ở frontend.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Light / Dark
- Tài khoản QA: `qapayment` (`id=94`)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/premium
Gộp từ 2 ghi nhận trước đó về trường hợp thiếu tiền (`#40`, `78.999 VND`) và thừa tiền (`#32` `79.001 VND`, `#35` `790.000 VND`).
