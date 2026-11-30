Bạn là QA tester. Kiểm thử luồng THANH TOÁN PREMIUM phía người dùng của Elingo:
trang http://localhost:5173/premium (Các gói Premium), màn hình thanh toán, và trang "Gói Premium của tôi".
Phiên web dùng tài khoản qapayment|gdaAhasj71@@. Dùng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật.
Thanh toán được mô phỏng trên SePay Test mode:
https://my.sepay.vn/testmode/transaction/simulate (đã đăng nhập sẵn). KHÔNG sửa code.

## Bối cảnh (theo tài liệu thiết kế; hành vi thực tế khác thì ghi "khác thiết kế / cần xác nhận")
- Có 2 gói: Premium 1 month (79.000 VND/tháng), Premium 1 year (790.000 VND/năm, nhãn "Giá tốt nhất").
  Banner trên trang: gói đã đăng ký nếu có sẽ được cộng dồn thời hạn sử dụng.
- Thanh toán bằng chuyển khoản qua SePay: bấm "Đăng ký gói" → hệ thống tạo giao dịch chờ thanh toán kèm mã
  thanh toán duy nhất → người dùng chuyển khoản đúng số tiền và nội dung → SePay gửi webhook về backend →
  backend xác thực, đối chiếu, kích hoạt hoặc gia hạn gói, ghi log webhook.
- Dữ liệu liên quan: payment_transactions, user_subscriptions, payment_webhook_logs, notifications.
  Có job hủy các giao dịch chờ thanh toán quá hạn. Sau khi thanh toán thành công: thông báo đẩy qua
  WebSocket (STOMP), email xác nhận (gửi bất đồng bộ), và quyền học các bộ từ Premium được mở.
- Giờ nghiệp vụ là UTC+7.

## Quy tắc an toàn (rất quan trọng)
- Trước MỖI lần mô phỏng trên SePay, xác nhận trang đang ở TEST MODE (URL có /testmode/, sidebar là Test mode).
  Nếu thấy Live thì DỪNG NGAY và báo lại. Không tạo giao dịch thật, không chạm vào tài khoản ngân hàng thật.
- Trên SePay chỉ được: mô phỏng giao dịch, xem chi tiết giao dịch mô phỏng, xem webhook log, bấm Replay.
  KHÔNG sửa cấu hình webhook, tài khoản ngân hàng, API key.
- Kiểm tra hạn mức mô phỏng trong ngày hiển thị trên trang và lập kế hoạch dùng hết sức tiết kiệm
  (gộp kịch bản, không mô phỏng thừa). Hết hạn mức thì dừng và báo lại, không tìm cách lách.
- Xác nhận tài khoản của phiên web là tài khoản QA (xem trang hồ sơ). Nếu có dấu hiệu là tài khoản thật thì dừng và hỏi.
- KHÔNG sửa DB (chỉ SELECT). Muốn test hết hạn gói, hỏi tôi. Che mọi token/khóa/chữ ký trong báo cáo.

## Bước 0 – Khám phá (ghi vào qa-reports/premium/FEATURE_MAP.md)
1. Ghi lại trạng thái ban đầu: gói Premium hiện tại (xem "Gói Premium của tôi"), số thông báo chưa đọc,
   các giao dịch đã có, giá trị ở DB cho tài khoản này.
2. Đi qua: trang gói, màn hình/modal thanh toán sau khi bấm "Đăng ký gói" (QR, số tiền, nội dung chuyển khoản,
   mã thanh toán, đồng hồ đếm ngược nếu có, nút hủy/đã chuyển khoản), trang "Gói Premium của tôi" (lịch sử giao dịch).
3. Ghi lại các request REST (URL, method, body, response), cơ chế cập nhật trạng thái thanh toán
   (WebSocket hay polling; xem mục Công cụ WebSocket bên dưới), các trạng thái giao dịch quan sát được.
4. Mở form mô phỏng của SePay: liệt kê các trường (tài khoản, số tiền, nội dung, loại giao dịch, ...),
   các bước xử lý và kết quả hiển thị sau khi gửi, vị trí webhook log và nút Replay trong chi tiết giao dịch.
Các bước sau chỉ test những gì thực sự tồn tại.

## Công cụ WebSocket (backend bắn thông báo qua websocket)
Cài hook bằng evaluate_script (hoặc initScript nếu navigate_page/new_page hỗ trợ): bọc window.WebSocket để ghi
mọi frame vào window.__wsLog = [{t, dir, data}] (cắt 2000 ký tự, che token). Hook chỉ bắt được socket tạo SAU khi
cài, nên buộc kết nối lại mà không reload (đăng xuất/đăng nhập trong SPA, hoặc network Offline → Online).
Lưu log đã che token vào qa-reports/premium/ws-logs/.

## Nguồn chuẩn (ground truth) – đối chiếu ở MỌI kịch bản
(1) màn hình web, (2) request/response REST, (3) frame WebSocket, (4) DB (payment_transactions,
user_subscriptions, payment_webhook_logs, notifications), (5) SePay: chi tiết giao dịch mô phỏng + webhook log
(HTTP status backend trả về cho webhook), (6) log backend (ERROR/WARN kèm requestId). Với mỗi lỗi ghi rõ
"UI: X / API: Y / DB: Z / SePay webhook log: W / Kỳ vọng: V".

## Phần A – Trang các gói và đặt đơn
1. Hiển thị: tên gói, giá, đơn vị, nhãn; kiểm tra tên gói ("Premium 1 month") bằng tiếng Anh ở giao diện tiếng Việt là
   dữ liệu hay chuỗi i18n; định dạng giá (79.000 VND vs 79,000 VND ở bản EN); so sánh giá năm với 12 tháng
   (790.000 vs 948.000) và xem UI có hiển thị mức tiết kiệm không, có khớp không.
2. Chưa đăng nhập: xem được các gói? Bấm "Đăng ký gói" → yêu cầu đăng nhập, quay về đúng chỗ sau khi đăng nhập.
3. Bấm "Đăng ký gói" của từng gói: tạo giao dịch chờ thanh toán; số tiền, tên gói, nội dung chuyển khoản, QR khớp
   với response API và DB. Kiểm tra mã thanh toán duy nhất giữa các lần đặt.
4. Bấm đăng ký 2 lần rất nhanh: chỉ tạo 1 giao dịch hay 2; không crash. Đặt đơn nhiều lần liên tiếp (tối đa 5):
   ghi nhận chính sách (dùng lại đơn chờ cũ, hay tạo đơn mới, có giới hạn không), UI hiển thị rõ đơn nào đang chờ.
5. F5 / đóng tab / Back khi đang ở màn hình thanh toán: quay lại thấy đúng đơn đang chờ hoặc luồng an toàn;
   thanh toán xong dù đã đóng tab thì kết quả vẫn đúng khi mở lại.
6. Phần hiển thị nút: trạng thái hover/focus/disabled/loading của "Đăng ký gói", lỗi mạng khi đặt đơn có thông báo,
   bấm lại được.

## Phần B – Thanh toán thành công (happy path)
Dùng SePay simulate với đúng số tiền và đúng nội dung chuyển khoản (đúng mã thanh toán trên màn hình).
1. Gói 1 tháng với tài khoản chưa Premium: ghi nhận chuỗi sự kiện theo thời gian: mô phỏng → webhook (status backend
   trả về) → giao dịch chuyển SUCCESS → tạo/cập nhật user_subscriptions → thông báo WebSocket → UI màn hình thanh toán
   tự cập nhật (không cần F5, không cần bấm nút) → trang "Gói Premium của tôi" đúng gói, ngày bắt đầu, ngày hết hạn.
2. Gói 1 năm: tương tự.
3. Sau khi có Premium: truy cập bộ từ Premium (Cao cấp) học được ngay, không cần đăng xuất/đăng nhập lại; huy hiệu/trạng thái
   Premium hiển thị ở các nơi cần thiết; bộ từ không Premium vẫn học bình thường.
4. Thời gian từ lúc mô phỏng đến khi UI cập nhật (ghi lại, nêu rõ nếu > 10 giây hoặc phải F5 mới thấy).
5. Chuông thông báo: số chưa đọc tăng đúng 1, nội dung đúng và đúng ngôn ngữ (vi/en), mở ra được, đánh dấu đã đọc cập nhật.
6. Email thanh toán thành công: nếu xem được log, xác nhận gửi đúng 1 email cho giao dịch thành công, nội dung đúng
   (số tiền, gói, hạn dùng), không gửi email cho giao dịch thất bại.

## Phần C – Cộng dồn thời hạn (banner nói gói được cộng dồn)
1. Tài khoản đang Premium còn hạn mua thêm gói tháng: hạn mới = hạn cũ + 1 tháng (KHÔNG tính từ hôm nay).
2. Mua gói năm khi còn hạn; mua gói tháng sau gói năm: đúng cộng dồn.
3. Tài khoản đã hết hạn: tính từ thời điểm thanh toán. (Nếu không có tài khoản hết hạn, ghi "Cần xác nhận".)
4. Đối chiếu ngày trên UI với DB (định dạng ngày theo ngôn ngữ, múi giờ UTC+7, ngày cuối tháng như 31 + 1 tháng).
5. Hai giao dịch thành công liền nhau: hai bản ghi hay một bản ghi cập nhật; lịch sử hiển thị đủ cả hai.

## Phần D – Sai số tiền, sai nội dung, sai loại giao dịch (kỳ vọng: KHÔNG kích hoạt gói sai)
Với mỗi trường hợp: ghi kết quả ở UI, trạng thái giao dịch trong DB, webhook log (status backend trả về),
và nội dung payment_webhook_logs. Quan sát cả thông báo cho người dùng.
1. Số tiền: thiếu 1đ (78.999), thừa 1đ (79.001), rất nhỏ (1.000), số tiền gói năm cho đơn gói tháng và ngược lại.
   Ghi nhận chính sách thực tế cho thanh toán thiếu/thừa (giữ chờ, đánh dấu, tự hoàn, hay kích hoạt).
2. Nội dung: thiếu mã, mã sai, mã viết thường, mã nằm lẫn trong câu dài (ngân hàng thường thêm chữ), có khoảng trắng/ký tự
   gạch xen giữa, thiếu 1 ký tự, nội dung rỗng, mã của đơn đã SUCCESS, đơn đã hết hạn/hủy, mã không tồn tại.
3. Loại giao dịch "tiền ra" (nếu form cho chọn): không kích hoạt gói.
4. Mã của người dùng khác (nếu có 2 phiên): đơn của đúng người được xử lý, người kia không bị ảnh hưởng.
5. Trường hợp không khớp: người dùng nhìn thấy gì trên màn hình thanh toán (vẫn "đang chờ", hay hướng dẫn liên hệ hỗ trợ),
   có cách tự xử lý không; không có thông tin nhạy cảm bị lộ.

## Phần E – Trùng lặp, đồng thời, Replay (idempotency)
1. Trên chi tiết giao dịch SePay, bấm Replay webhook của một giao dịch ĐÃ thành công: gói KHÔNG được cộng thêm
   lần nữa, hạn không đổi, không thêm thông báo/email, backend trả 2xx để SePay ngừng gửi lại,
   payment_webhook_logs ghi nhận bản trùng.
2. Replay nhiều lần liên tiếp (3 lần): kết quả không đổi.
3. Cùng nội dung mô phỏng 2 giao dịch riêng biệt, lần 2 vào đơn đã SUCCESS: ghi nhận chính sách (bỏ qua, hoàn tiền,
   hay cộng thêm); gói không được cộng nhầm.
4. Hai mô phỏng gần như đồng thời (gửi liên tiếp rất nhanh) cho cùng một đơn đang chờ: đúng 1 lần kích hoạt,
   không lỗi 500, không có hai bản ghi gói trùng.

## Phần F – Hết hạn đơn, mất kết nối, độ bền
1. Đơn chờ quá hạn (TTL theo thiết kế, hỏi tôi nếu quá dài để chờ): UI chuyển sang trạng thái hết hạn rõ ràng,
   không còn cho thanh toán, có nút tạo đơn mới; job hủy cập nhật đúng trạng thái trong DB.
   Thanh toán vào mã đã hết hạn: ghi nhận chính sách (từ chối, hay kích hoạt) và nội dung thông báo.
2. Mất kết nối (Offline) lúc webhook đến và lúc đang ở màn hình thanh toán: sau khi Online, UI có đồng bộ lại trạng thái
   đúng (qua socket hoặc gọi REST) hay phải F5; không báo thành công sai.
3. Hai tab cùng tài khoản mở màn thanh toán: cả hai cập nhật; thông báo không nhân đôi.
4. Webhook tới khi backend chậm/lỗi (nếu tái hiện được qua log): SePay có gửi lại, lần gửi lại không kích hoạt trùng.
5. Đăng xuất giữa lúc đơn đang chờ, đăng nhập lại: thấy lại đơn hoặc lịch sử đúng; thanh toán lúc đang đăng xuất
   vẫn được kích hoạt cho đúng tài khoản.

## Phần G – Bảo mật nhanh
1. Response tạo đơn/trạng thái đơn: không chứa API key, secret của SePay, thông tin nội bộ thừa, thông tin người dùng khác.
2. IDOR: dùng GET trạng thái/chi tiết giao dịch với id của người khác (id liền kề của giao dịch của bạn;
   chỉ GET, đọc): phải bị từ chối hoặc 404, không lộ dữ liệu.
3. Endpoint webhook: nếu có terminal và biết URL, dùng curl gửi request KHÔNG có hoặc SAI khóa xác thực:
   phải bị từ chối (401/403), không đổi trạng thái giao dịch nào, có ghi log. KHÔNG thử bất kỳ payload với khóa đúng
   nào ngoài SePay Replay.
4. Truy cập trang thanh toán khi chưa đăng nhập/bằng tài khoản khác bằng URL trực tiếp: bị chặn hoặc chuyển hướng.
5. Giá do client gửi (nếu thấy request có chứa giá/số tiền): thử sửa bằng DevTools trước khi gửi để xác nhận server
   tự tính giá theo gói, không tin giá từ client.

## Phần H – Trang "Gói Premium của tôi"
Thông tin gói hiện tại, ngày bắt đầu/hết hạn, số ngày còn lại, lịch sử giao dịch (gói, số tiền, mã, thời gian, trạng thái),
trạng thái rỗng khi chưa mua, trạng thái giao dịch thất bại/hết hạn hiển thị rõ ràng; số liệu khớp DB; thứ tự mới nhất trước;
phân trang nếu nhiều. Menu "Bảng giá" có hai mục (Các gói Premium, Gói Premium của tôi) điều hướng đúng và trạng thái "đang chọn" đúng.

## Phần I – Đa ngôn ngữ vi/en, Theme sáng/tối, Responsive
Lặp lại các màn: trang gói, màn thanh toán, trạng thái thành công/thất bại/hết hạn, Gói Premium của tôi, toast/thông báo.
- i18n: chuỗi chưa dịch, lộ key, lẫn ngôn ngữ, định dạng tiền/ngày theo ngôn ngữ, thông báo từ socket dịch đúng
  (titleKey + params), đổi ngôn ngữ giữa lúc đang thanh toán không mất trạng thái.
- Theme: tương phản trong cả hai theme (đặc biệt chữ phụ, QR, ô số tiền/nội dung chuyển khoản, nút gói năm có hiệu ứng ánh sáng),
  QR vẫn quét được ở dark mode.
- Responsive: 375x812, 768x1024, 1024x768, 1440x900. Hai thẻ gói xếp lại hợp lý (đang canh trái, trống bên phải ở desktop),
  màn thanh toán vừa màn hình mobile, nút sao chép số tiền/nội dung dùng được, QR không méo, bàn phím ảo không che nút.
- Khả năng truy cập: thao tác chọn gói và thanh toán bằng bàn phím, focus rõ, thông báo thành công có aria-live.

## Quy tắc báo lỗi
- Chỉ báo lỗi khi đã tái hiện được; ghi đúng các bước đã làm, kèm số tiền, nội dung, mã thanh toán dùng.
- Chụp screenshot (che thông tin nhạy cảm) vào qa-reports/premium/screenshots/
  (tên: <khu-vực>-<kịch-bản>-<lang>-<theme>-<viewport>.png).
- Không chắc thì ghi vào "Cần xác nhận".
- Lập bảng mọi giao dịch mô phỏng đã tạo (thời gian, số tiền, nội dung, mục đích, kết quả) trong SUMMARY.md.

## Chiến lược chạy (tiết kiệm hạn mức mô phỏng)
Thứ tự: Bước 0 → A → B → C → D → E → F → G → H → I. Lên bảng kế hoạch mô phỏng trước khi chạy: kịch bản nào dùng
chung một giao dịch, kịch bản nào cần giao dịch riêng. Phần I (giao diện) không cần thêm giao dịch.

## Báo cáo
Đọc template .github/ISSUE_TEMPLATE/bug_report.md. Mỗi lỗi một file riêng
qa-reports/premium/<slug>.md theo đúng cấu trúc template (giữ nguyên các mục, điền bằng tiếng Việt,
Screenshot dùng đường dẫn tương đối, Environment ghi OS, trình duyệt, viewport, ngôn ngữ, theme, tài khoản QA).
Mức độ ảnh hưởng: Critical/Major/Minor/Cosmetic (tiền vào mà không kích hoạt, kích hoạt khi thanh toán sai,
cộng trùng khi Replay, lộ dữ liệu giao dịch người khác: Critical).
Cuối cùng tạo qa-reports/premium/SUMMARY.md gồm: bảng test case (pass/fail) theo phần, bảng giao dịch mô phỏng,
danh sách lỗi theo mức độ, chính sách thực tế đã quan sát (thiếu/thừa tiền, quá hạn, đơn trùng),
sơ đồ chuỗi sự kiện (UI → API → SePay → webhook → DB → socket/email → UI), và phần chưa kiểm tra được.