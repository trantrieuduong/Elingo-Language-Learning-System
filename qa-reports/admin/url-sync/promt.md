Bạn là QA tester. Kiểm thử tính năng ĐỒNG BỘ TRẠNG THÁI LỌC/PHÂN TRANG VỚI URL của khu vực ADMIN
(hook dùng chung useAdminQuerySync, đã tích hợp cho 16 trang admin, ví dụ /admin/users?isVerified=false).
Dùng Chrome DevTools MCP trên http://localhost:5173/admin (đã đăng nhập bằng tài khoản admin test).
KHÔNG sửa code. Đây là test CHỈ ĐỌC: KHÔNG bấm lưu/xóa/đổi trạng thái/tạo mới ở bất kỳ trang nào;
được mở form rồi hủy. Không sửa dữ liệu seed.

## Bối cảnh về hook (theo thiết kế; hành vi thực tế khác thì ghi "khác thiết kế / cần xác nhận")
- readAdminQueryParams đọc URL → state; buildAdminQueryString dựng state → query string.
- Cập nhật URL bằng replaceState và PHẢI giữ nguyên history.state hiện có.
- Lắng nghe popstate để đồng bộ lại state khi Back/Forward.
- Tự động reset page về 1 khi bộ lọc/tìm kiếm đổi, nhưng KHÔNG reset ở lần mount đầu tiên
  (để reload ?page=3 vẫn ở trang 3). Ô tìm kiếm dùng useDebouncedValue 400ms.
- Mục tiêu: reload, back, mở link trực tiếp không làm mất trạng thái.

## Danh sách trang và tham số (bạn điền; để trống thì tự khám phá)
<ví dụ: /admin/users: q, isVerified, page, size, ...>

## Công cụ quan sát
- navigate_page với type back / forward / reload / url để thao tác điều hướng.
- evaluate_script để đọc: location.search, location.pathname, JSON.stringify(history.state), history.length.
- list_network_requests để đếm và đọc tham số các request API; list_console_messages để xem lỗi/cảnh báo.
- Với MỖI kịch bản, đối chiếu 4 nơi: (1) URL, (2) giá trị các điều khiển trên giao diện, (3) tham số request API,
  (4) dữ liệu hiển thị. Cả 4 phải khớp nhau.

## Bước 0 – Khám phá (ghi vào qa-reports/admin/url-sync/PAGE_MATRIX.md)
1. Liệt kê đủ 16 trang admin từ sidebar (và route trong code, chỉ đọc).
2. Với mỗi trang, lập bảng: các điều khiển lọc trên UI (ô tìm kiếm, select, chip, tab, tab con, checkbox, ngày,
   sắp xếp, page, page size) ↔ các tham số URL tương ứng ↔ giá trị mặc định.
3. Ghi lại: điều khiển nào KHÔNG có tham số URL (chưa đồng bộ) và tham số nào KHÔNG có điều khiển (thừa).
4. Ghi lại chính sách từng trang: đổi bộ lọc/đổi trang dùng replace hay push (đếm history.length trước/sau),
   giá trị mặc định có xuất hiện trên URL không (URL sạch hay đầy đủ).
5. Chia trang thành 2 nhóm: Nhóm 1 (test đầy đủ) gồm 3 trang đại diện: Người dùng (bộ lọc đơn giản + isVerified),
   Bộ từ (nhiều tab, tab con, bộ lọc), Bảng điều khiển (tab, ngày, độ chi tiết). Nhóm 2 gồm 13 trang còn lại (test nhanh, xem cuối).

## Phần A – Đồng bộ cơ bản (Nhóm 1: đầy đủ)
1. Mỗi điều khiển đổi giá trị → URL cập nhật đúng tên và giá trị tham số; tham số mặc định bị bỏ hoặc giữ theo chính sách nhất quán;
   thứ tự tham số ổn định; không có dấu "?" thừa khi không còn tham số; dấu # (hash) nếu có vẫn được giữ.
2. Reload (F5): UI, URL, request API sau reload giống hệt trước reload (so sánh từng tham số request). Reload 3 lần liên tiếp:
   giá trị không đổi (đặc biệt chuỗi tìm kiếm có dấu không bị mã hóa chồng kiểu %2520).
3. Mở link trực tiếp trong tab mới (navigate_page type url) với URL đã copy: trạng thái khôi phục đúng.
4. Tổ hợp nhiều bộ lọc cùng lúc + page + size: khôi phục đủ sau reload.
5. Xóa bộ lọc/nút "xóa lọc" (nếu có): URL về trạng thái sạch, UI và request cũng về mặc định.
6. Đếm request khi tải trang: mỗi lần vào trang chỉ 1 request danh sách (chấp nhận 2 ở dev nếu do StrictMode, ghi chú rõ);
   đổi bộ lọc: đúng 1 request cho mỗi lần đổi.

## Phần B – Boolean và enum (isVerified và các lọc tương tự)
1. isVerified tri-state: không có tham số (tất cả) / true / false. Với từng giá trị: select/chip hiển thị đúng nhãn,
   request API gửi đúng giá trị (đặc biệt false KHÔNG bị bỏ khỏi URL hay request vì là falsy, và chuỗi "false"
   không bị hiểu thành true), dữ liệu lọc đúng.
2. Chuyển qua lại giữa 3 giá trị, rồi về "tất cả": URL không còn tham số isVerified.
3. Tham số enum (trạng thái, phân hạng, CEFR, tag, loại tài khoản...) dùng MÃ giá trị trung lập (ví dụ PUBLISHED),
   không phải nhãn đã dịch ("Đã xuất bản"). Đổi ngôn ngữ vi↔en: URL không đổi, trạng thái giữ nguyên.

## Phần C – Reset trang 1, debounce, vòng lặp
1. Mở thẳng URL có ?page=3 (kèm một bộ lọc): phải ở LẠI trang 3, không bị reset về 1 (kiểm tra ở dev và ở bản preview build,
   xem mục "Hai môi trường"). Reload ở trang 3: vẫn ở trang 3.
2. Đang ở trang 3, đổi bộ lọc bất kỳ (select/chip/tab/size/sắp xếp): page về 1 (URL bỏ hoặc ghi page=1 theo chính sách);
   chỉ đổi page thì KHÔNG reset về 1; chuyển page 1→2→3→2: đúng, không nhảy ngược.
3. Ô tìm kiếm: gõ nhanh nhiều ký tự liên tiếp → URL chỉ cập nhật SAU ~400ms ngừng gõ (không cập nhật mỗi phím),
   chỉ 1 request với giá trị cuối; page chỉ reset sau debounce, không phải ngay khi gõ; xóa hết chuỗi → tham số q biến mất.
4. Reload ngay trong khoảng 400ms sau khi gõ: ghi nhận hành vi (mất chuỗi chưa kịp đồng bộ là chấp nhận được; chỉ báo nếu hỏng trạng thái khác).
5. Không có vòng lặp: theo dõi request và console khi thao tác nhanh liên tục (đổi bộ lọc 10 lần trong vài giây): không có
   request lặp vô hạn, không có cảnh báo "Maximum update depth exceeded" hay lỗi React.
6. Gõ tìm kiếm trùng giá trị hiện tại hoặc chọn lại cùng một bộ lọc: không tạo request thừa, không reset trang.

## Phần D – Lịch sử trình duyệt (Back/Forward) và history.state
1. Ghi lại JSON.stringify(history.state) và history.length trước khi đổi bộ lọc; đổi bộ lọc 10-20 lần; ghi lại lần nữa:
   các key của router (ví dụ key, idx, usr) phải còn nguyên, history.length không tăng nếu thiết kế là replace.
2. Luồng chính: vào trang Người dùng bằng link trực tiếp có bộ lọc + page=2 → bấm sidebar sang một trang khác → đổi bộ lọc ở trang đó
   → bấm Back (nhiều lần nếu cần) về Người dùng: bộ lọc và page=2 khôi phục đúng, UI và request khớp URL. Bấm Forward: trang kia
   khôi phục bộ lọc của chính nó, không lẫn tham số của trang Người dùng.
3. Từ danh sách mở chi tiết/form sửa (nếu là route riêng hoặc modal có URL) rồi Back: trở về danh sách đúng trạng thái.
   Nếu form/modal không có URL, ghi nhận F5 khi đang mở form sẽ ra sao.
4. Tham số rò rỉ giữa các trang: chuyển trang bằng sidebar → URL trang mới KHÔNG chứa tham số của trang trước.
5. popstate trên cùng một trang (kiểm thử mô phỏng; nếu hành vi lạ thì ghi vào "Cần xác nhận" thay vì kết luận lỗi):
   evaluate_script gọi history.pushState(history.state, '', '/admin/users?isVerified=true&page=2'), rồi pushState thêm
   '?isVerified=false', rồi navigate_page back: UI phải về isVerified=true và page=2 (KHÔNG bị reset về page 1 bởi cơ chế
   "đổi bộ lọc thì về trang 1"), request API khớp. Thử forward.
6. Back/Forward liên tiếp rất nhanh (5-10 lần): UI cuối cùng khớp URL cuối, không race (kết quả của request cũ không ghi đè kết quả mới).
7. Chính sách: ghi lại mỗi trang dùng replace hay push cho đổi bộ lọc và đổi trang; liệt kê trang nào không nhất quán với phần còn lại.

## Phần E – Tham số bẩn, tham số không hợp lệ, bảo mật
Với mỗi trường hợp: UI không crash, không trắng trang, không có lỗi console; giá trị sai được bỏ hoặc về mặc định;
URL được chuẩn hóa hoặc giữ nguyên theo chính sách nhất quán; request API không chứa giá trị rác.
1. page: 0, -1, abc, 1.5, rất lớn (99999), rỗng, trùng lặp (page=2&page=3).
2. size: 0, âm, 1000, không thuộc danh sách cho phép, abc.
3. isVerified: maybe, 1, 0, TRUE, rỗng; enum không tồn tại (status=foo), tag/CEFR không tồn tại.
4. Tham số ngày (nếu có): ngày không tồn tại (2026-02-31), định dạng sai, from > to, ngày tương lai, thiếu một trong hai.
5. Chuỗi tìm kiếm: tiếng Việt có dấu (tết, Đà Nẵng), emoji, khoảng trắng đầu/cuối, +, &, =, #, %, dấu ngoặc,
   chuỗi rất dài (500+ ký tự), chuỗi giống HTML/script (<img src=x onerror=alert(1)>): phải hiển thị nguyên văn trong ô tìm kiếm
   và trong mọi dòng "kết quả cho ...", KHÔNG thực thi. Round-trip: gõ → URL → reload → ô tìm kiếm có đúng chuỗi ban đầu.
6. Tham số lạ không thuộc trang (?foo=bar): ghi nhận giữ hay bỏ (và bỏ có nhất quán không); mở URL trang A với tham số của trang B: không crash.
7. page vượt quá số trang thực tế: hiển thị empty state hoặc tự kẹp về trang cuối; luôn có cách về trang 1 trên UI.
8. Link trực tiếp khi chưa đăng nhập (xóa phiên hoặc mở cửa sổ ẩn danh): chuyển về đăng nhập, sau khi đăng nhập quay lại ĐÚNG đường dẫn
   kèm đủ query string. Tài khoản không phải admin mở link có tham số: bị chặn, không rò dữ liệu.

## Phần F – Ngày, múi giờ, tab (Bảng điều khiển; Nhóm 1)
1. Chọn khoảng ngày bằng ô ngày và bằng các nút 7/30/90 ngày: tham số URL đúng NGÀY đã chọn (kiểm tra lệch 1 ngày do
   múi giờ UTC+7, ví dụ chọn 05/12/2026 thì URL phải là ngày 05, không phải 04); ngày trên UI, URL, request API cùng ngày.
2. Preset nút "30 ngày qua": URL lưu tương đối (range=30d) hay tuyệt đối (from/to)? Mở lại URL: nút preset có được tô đúng không;
   ghi nhận hành vi khi mở link cũ vào ngày khác (ngày tuyệt đối thì số liệu không trượt theo ngày).
3. Độ chi tiết (ngày/tuần/tháng), tab chính (Người dùng/Doanh thu/Học tập/Cộng đồng): khôi phục sau reload/back;
   tham số bộ lọc ngày có giữ khi đổi tab theo thiết kế không (nhất quán); tham số riêng của tab không rò sang tab khác.
4. Nút "Áp dụng": URL cập nhật khi bấm Áp dụng hay mỗi lần đổi ô ngày; Back/reload hành xử theo đúng chính sách đó.
5. Trang Bộ từ: tab chính (Danh sách bộ từ / Card mồ côi), tab con (Hệ thống / Người dùng): khôi phục đúng sau reload/back;
   đổi tab con thì các bộ lọc không còn hiệu lực có bị dọn khỏi URL không; bộ lọc tag/trạng thái/phân hạng/CEFR khôi phục đúng.

## Phần G – Giao diện và trạng thái liên quan (nhanh)
1. Đổi ngôn ngữ vi↔en và đổi theme sáng/tối: URL và trạng thái lọc không đổi, không gây request thừa, F5 giữ nguyên.
2. Viewport 375x812: các bộ lọc (có thể nằm trong drawer/menu) vẫn đồng bộ với URL; mở link có bộ lọc ở mobile hiển thị đúng.
3. Hai tab trình duyệt cùng một trang với bộ lọc khác nhau: không ảnh hưởng lẫn nhau (không đồng bộ chéo qua storage trừ khi là thiết kế).
4. Thu gọn/mở sidebar, chuyển menu con rồi quay lại: không làm mất trạng thái trang đang xem trừ khi theo thiết kế.
5. Tải chậm (throttling): đổi bộ lọc khi request trước chưa về: kết quả cuối khớp bộ lọc cuối (không bị request cũ ghi đè).

## Phần H – Nhóm 2: test nhanh 13 trang còn lại
Với MỖI trang chạy checklist 8 bước và ghi kết quả vào bảng trong PAGE_MATRIX.md:
(1) đổi từng điều khiển lọc → URL có tham số, (2) reload → khôi phục đủ, (3) mở link trực tiếp,
(4) sang trang khác rồi Back → khôi phục, (5) đang ở trang 2+ đổi bộ lọc → về trang 1,
(6) mở thẳng ?page=3 → ở lại trang 3, (7) một giá trị tham số sai/ký tự đặc biệt không làm hỏng trang,
(8) không có lỗi/cảnh báo console. Điều khiển nào không đồng bộ với URL thì ghi riêng trong cột "Chưa đồng bộ".

## Hai môi trường
Chạy Phần A, C, D ở DEV SERVER (có StrictMode, effect chạy hai lần) VÀ ở bản preview build (npm run build && npm run preview,
hỏi tôi nếu chưa có). Lỗi chỉ xảy ra ở một môi trường phải ghi rõ môi trường nào. Nếu không build được thì ghi vào "Cần xác nhận".

## Quy tắc báo lỗi
- Chỉ báo lỗi khi đã tái hiện được; ghi đúng URL ban đầu, thao tác, và trạng thái thực tế.
- Mỗi lỗi ghi: "URL: X / UI: Y / Request API: Z / Kỳ vọng: V", kèm môi trường (dev/preview), trình duyệt, viewport.
- Với lỗi history/state: kèm giá trị JSON.stringify(history.state) và history.length trước và sau.
- Chụp screenshot mỗi lỗi vào qa-reports/admin/url-sync/screenshots/ (tên: <trang>-<kịch-bản>.png).
- Không chắc có phải lỗi thì ghi vào "Cần xác nhận".

## Báo cáo
Đọc template .github/ISSUE_TEMPLATE/bug_report.md. Mỗi lỗi một file riêng
qa-reports/admin/url-sync/<slug>.md theo đúng cấu trúc template (giữ nguyên các mục, điền bằng tiếng Việt,
Screenshot dùng đường dẫn tương đối). Mức độ ảnh hưởng: Critical/Major/Minor/Cosmetic
(mất bộ lọc sau reload/back, reset sai trang, vòng lặp request, XSS qua URL: tối thiểu Major).
Cuối cùng tạo qa-reports/admin/url-sync/SUMMARY.md gồm: bảng 16 trang × các kịch bản (pass/fail),
danh sách lỗi theo mức độ, chính sách thực tế mỗi trang (replace hay push, mặc định có xuất hiện trên URL không),
các điều khiển chưa đồng bộ, và phần chưa kiểm tra được.