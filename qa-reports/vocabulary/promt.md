Bạn là QA tester. Kiểm thử phía NGƯỜI HỌC: Học tập > Từ vựng (http://localhost:5173/decks),
gồm danh sách bộ từ, luồng học thẻ, luồng nhận sự kiện + XP qua WebSocket (STOMP).
Dùng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật. KHÔNG sửa code.

## Bối cảnh (theo tài liệu thiết kế; nếu hành vi thực tế khác, ghi "khác thiết kế / cần xác nhận")
- Trang có 3 tab: Bộ từ hệ thống, Bộ từ cộng đồng, Bộ từ của tôi; tìm kiếm; chip Cấp độ (A1..C2);
  chip Chủ đề (thực chất là tag); thẻ bộ từ có nhãn "Cao cấp" (Premium), số chủ đề/số thẻ, menu "...".
- API (context path /api/v1): POST /flashcards/{cardId}/srs (grade 0..3 = lại/khó/tốt/dễ),
  PUT /flashcards/stars, PUT /flashcards/hidden, GET /flashcards/due?limit.
- SRS: lần ôn đầu: "lại" → ôn lại sau 10 phút; "khó"/"tốt"/"dễ" → sau 1/3/5 ngày.
  Đừng đánh giá công thức SRS, chỉ kiểm tra UI khớp dữ liệu API và các mốc đầu tiên này.
- Một thẻ "đã học" khi đã có đánh giá; mỗi thẻ có cờ sao và ẩn riêng cho từng người dùng.
- Chỉ bộ từ hệ thống mới có Premium. Bộ từ chưa xuất bản (nháp/lưu trữ) chỉ chủ sở hữu xem được.
  Học bộ Premium cần tài khoản Premium. Danh sách bộ từ trả thêm tiến độ học nếu đã đăng nhập.
- Sau khi gửi đánh giá, server phát sự kiện nội bộ → module gamification cộng XP
  (nguồn FLASHCARD_REVIEW), tự điểm danh ngày nếu hôm nay chưa điểm danh (DAILY_CHECKIN),
  cập nhật streak/level/huy hiệu; server đẩy thông báo/sự kiện về client qua WebSocket STOMP.
- Thông báo từ server gồm titleKey + tiêu đề tiếng Anh dự phòng + params; client tự dịch theo ngôn ngữ.
- Giờ nghiệp vụ là UTC+7.

## Tài khoản và an toàn dữ liệu
- Chỉ dùng tài khoản test: qa0001 (free), qapremium (Mật khẩu 2 tài khoản: Abidsfai71@18). TUYỆT ĐỐI không dùng tài khoản admin hay tài khoản thật.
- Được phép ghi dữ liệu học của các tài khoản QA (đánh giá thẻ, gắn sao, ẩn thẻ).
  KHÔNG sửa nội dung bộ từ, KHÔNG xóa bộ từ nào.
- Che token JWT, chữ ký, mật khẩu trong mọi log, screenshot, báo cáo.

## Bước 0 – Khám phá (ghi vào qa-reports/vocabulary/FEATURE_MAP.md)
Đi qua: 3 tab danh sách, mở một bộ từ → danh sách chủ đề → chế độ học thẻ, menu "...", hàng đợi thẻ cần ôn,
màn hình tiến độ/XP/streak, chuông thông báo. Ghi lại: các route, các request REST liên quan
(URL, method, tham số), URL và cách xác thực của kết nối WebSocket. Có thể đọc (không sửa) code
frontend để tìm destination STOMP đang subscribe và định dạng message. Các bước sau chỉ test những gì tồn tại.

## Công cụ quan sát WebSocket
Tab Network chỉ cho thấy handshake WebSocket, nên hãy cài hook bằng evaluate_script ngay sau khi trang
tải (nếu navigate_page/new_page hỗ trợ initScript thì dùng nó để cài TRƯỚC khi app kết nối):
bọc window.WebSocket để ghi mọi frame vào window.__wsLog = [{t, dir: 'in'|'out'|'open'|'close', data}]
(cắt data ở 2000 ký tự, che token trong URL). Hook chỉ bắt được socket tạo SAU khi cài, nên cần buộc kết nối lại
mà không reload trang: đăng xuất rồi đăng nhập lại trong SPA, hoặc bật network "Offline" rồi "Online".
Đọc window.__wsLog bằng evaluate_script sau mỗi bước, lưu bản đã che token vào
qa-reports/vocabulary/ws-logs/<tên-kịch-bản>.log.

## Đối chiếu nguồn chuẩn (ground truth)
Với mỗi kịch bản XP, so khớp 4 nơi: (1) frame WebSocket, (2) response REST, (3) UI,
(4) DB dev bằng SELECT read-only (xp_events, user_xp, daily_checkins, learning_streaks,
user_card_states của đúng user QA) nếu có terminal. Nếu có thể xem log backend (JSON lines),
theo dõi và ghi lại mọi ERROR/WARN kèm requestId xuất hiện trong lúc test.

## Phần A – Danh sách bộ từ
1. Tab Hệ thống: chỉ hiện bộ ĐÃ XUẤT BẢN (đối chiếu với admin: Superman nháp và Test lưu trữ không được hiện).
   Số chủ đề/số thẻ khớp dữ liệu API và khớp khi mở bộ từ ra; nhãn Cao cấp khớp phân hạng.
2. Tìm kiếm: có dấu/không dấu, hoa/thường, khoảng trắng, ký tự đặc biệt, chuỗi HTML (hiển thị nguyên văn),
   chuỗi dài; debounce; xóa ô tìm kiếm; empty state.
3. Chip Cấp độ và chip Chủ đề: chọn từng chip, nhiều chip, kết hợp với tìm kiếm; kết quả đúng;
   chip nào cho kết quả RỖNG (ghi lại); bỏ chọn/Tất cả; trạng thái chọn nhìn thấy rõ.
4. Phân trang hoặc tải thêm (nếu có), giữ bộ lọc khi F5/quay lại (nếu URL có query).
5. Tab Cộng đồng, Của tôi: hiển thị đúng, nhãn Premium KHÔNG xuất hiện ở bộ từ người dùng,
   thông tin chủ sở hữu (nếu có), empty state khi chưa có bộ nào.
6. Menu "..." trên thẻ: có những hành động gì, từng hành động hoạt động đúng, đóng bằng Escape/click ngoài.
7. Tiến độ học: sau khi học vài thẻ, tiến độ ở thẻ bộ từ cập nhật đúng và khớp dữ liệu API;
   khi chưa đăng nhập thì không hiện tiến độ.
8. Ảnh cover: tỉ lệ không méo, lazy load, fallback khi ảnh lỗi, có alt text.

## Phần B – Truy cập và phân quyền
1. Chưa đăng nhập: xem danh sách được không (theo thiết kế), bấm học → yêu cầu đăng nhập,
   đăng nhập xong quay về đúng chỗ cũ.
2. Tài khoản free bấm bộ Cao cấp (Vietnamese Lunar New Year, Essential SAT Vocabulary): có màn hình nâng cấp/giải thích,
   không vào được màn học, kể cả khi truy cập thẳng URL/slug. API trả lỗi đúng (kiểm tra Network).
   Tài khoản qa_premium học được.
3. Truy cập thẳng bằng slug bộ nháp superman-23285eff và bộ lưu trữ test-7904c09d bằng tài khoản không phải
   chủ sở hữu: phải ra trang "không tìm thấy", KHÔNG được lộ tên/mô tả/số thẻ (kiểm tra cả response API).
4. Slug không tồn tại, slug có ký tự lạ: trang lỗi 404 thân thiện, không crash.

## Phần C – Học thẻ
1. Vào bộ từ → chủ đề → học thẻ: lật thẻ, nội dung mặt trước/sau đúng, ảnh và audio phiên âm của thẻ hệ thống
   (phát/tạm dừng, đổi audio thì audio cũ dừng, audio lỗi 404 có thông báo, trình duyệt chặn autoplay thì vẫn có nút phát).
2. Bốn nút đánh giá (lại/khó/tốt/dễ): mỗi lần bấm gửi đúng grade 0..3 (kiểm tra body request), UI chuyển thẻ kế tiếp,
   thẻ vừa đánh giá cập nhật trạng thái "đã học". Nhãn thời gian ôn lại trên nút/UI (nếu có) khớp
   srsNextReviewAt trong response; kiểm tra các mốc lần đầu 10 phút / 1 / 3 / 5 ngày.
3. Gắn sao / bỏ sao: cập nhật ngay, F5 vẫn giữ, bộ lọc sao (nếu có) đúng.
   Ẩn / bỏ ẩn thẻ: thẻ ẩn không còn ở hàng đợi học và ở danh sách thẻ cần ôn, khôi phục được.
4. Hàng đợi thẻ cần ôn (GET /flashcards/due): số lượng đúng, không chứa thẻ ẩn, thứ tự hợp lý, giới hạn limit,
   hết thẻ thì có màn hình hoàn thành rõ ràng và gợi ý bước tiếp theo.
5. Trường hợp biên: bộ/chủ đề rỗng, chỉ 1 thẻ, thẻ thiếu ảnh/audio/ví dụ, term rất dài, ký tự đặc biệt/HTML
   trong nội dung thẻ (phải hiển thị nguyên văn), thẻ có nhiều phiên âm.
6. Hành vi: bấm nút đánh giá 2 lần rất nhanh (chỉ ghi nhận 1 lần, XP không cộng đôi), F5 giữa phiên học
   (khôi phục đúng vị trí hoặc quay về an toàn), nút Back, phím tắt (nếu có), mất mạng giữa lúc gửi đánh giá
   (có thông báo lỗi, không báo "đã học" sai, không cộng XP hiển thị sai).
7. Bộ từ cộng đồng và bộ của tôi: luồng học hoạt động như bộ hệ thống; thẻ người dùng không có ảnh/audio
   và UI không hiện khung media vỡ.

## Phần D – WebSocket, sự kiện và XP (trọng tâm)
D1. Kết nối và đăng ký
 - Ghi lại: URL (ws/wss), cách xác thực (header CONNECT hay token trong query URL; NẾU token nằm trong URL, ghi nhận
   là rủi ro rò rỉ qua log), frame CONNECT/CONNECTED, heartbeat, các SUBSCRIBE (destination, id).
 - Mỗi tab chỉ có ĐÚNG 1 kết nối đang mở và mỗi destination chỉ SUBSCRIBE 1 lần. Điều hướng qua lại giữa các trang
   SPA và chu trình đăng xuất/đăng nhập nhiều lần không được tạo thêm kết nối hay đăng ký trùng (đếm kết nối đang mở).
 - Chưa đăng nhập: không có kết nối; đăng xuất: kết nối đóng và hủy đăng ký.
D2. Luồng XP chuẩn (dùng qa_a)
 - Đánh giá một thẻ mới → ghi nhận theo thứ tự thời gian: request REST, response, frame sự kiện/XP, cập nhật UI.
 - Giá trị XP trong frame = XP trong UI = bản ghi xp_events (đúng nguồn FLASHCARD_REVIEW) = thay đổi user_xp trong DB.
 - Đánh giá liên tiếp 10-20 thẻ nhanh: không mất sự kiện, không trùng, thứ tự đúng, tổng XP hiển thị live
   BẰNG tổng XP sau khi F5 và bằng DB.
 - Đánh giá lại cùng một thẻ nhiều lần, các grade khác nhau: ghi nhận chính sách XP thực tế
   (cộng mỗi lần, giới hạn theo ngày, hay chỉ lần đầu) và báo cáo; đối chiếu với DB.
 - Hành động thất bại (offline, server lỗi): không có sự kiện XP, UI không cộng ảo.
D3. Điểm danh, streak, level, huy hiệu
 - Lần học ĐẦU TIÊN trong ngày: có sự kiện điểm danh (DAILY_CHECKIN) và streak cập nhật; lần thứ 2 cùng ngày không
   điểm danh lại. Đối chiếu daily_checkins, learning_streaks. Điểm danh qua đêm (00:00 giờ VN) không thể test
   trong phiên này: ghi vào "Cần xác nhận".
 - Nếu có tài khoản gần ngưỡng lên cấp: kiểm tra sự kiện lên cấp, UI cập nhật cấp độ và thanh XP đúng,
   không nhấp nháy. Nhận huy hiệu: thông báo hiển thị đúng một lần.
D4. Nhất quán trạng thái
 - Giá trị live (cập nhật qua socket) luôn bằng giá trị sau F5 (lấy qua REST) cho: tổng XP, cấp độ, streak, số thông báo chưa đọc.
 - Sự kiện đến TRƯỚC khi response REST của hành động về (race): UI vẫn đúng.
 - Thông báo từ socket vào danh sách chuông: đúng thứ tự, số chưa đọc đúng, đánh dấu đã đọc cập nhật.
D5. Cô lập người dùng (rất quan trọng, dùng 2 tab/context riêng)
 - Tab 1 đăng nhập qa_a, tab 2 đăng nhập qa_b, mở sẵn hook ở cả hai. qa_a học thẻ → CHỈ qa_a nhận frame/XP;
   frame của qa_b không chứa dữ liệu của qa_a và ngược lại.
 - Đăng xuất qa_a rồi đăng nhập qa_b trên CÙNG một tab: không nhận được sự kiện của qa_a (không lẫn dữ liệu
   phiên cũ, kết nối cũ đã đóng).
D6. Độ bền kết nối
 - Network "Offline" rồi "Online": client tự kết nối lại (ghi thời gian chờ/backoff), đăng ký lại đúng một lần,
   không bị đăng ký trùng. Sự kiện xảy ra lúc mất kết nối: UI có đồng bộ lại (gọi REST) hay mất ⇒ báo cáo.
 - Tắt kết nối nhiều lần liên tiếp: không tạo vòng lặp kết nối lại vô hạn gây tải; có chỉ báo trạng thái kết nối (nếu thiết kế có).
 - Hai tab cùng một tài khoản: cả hai nhận sự kiện, UI hai tab đều đúng, XP server chỉ cộng một lần.
 - Token hết hạn khi socket đang mở: ghi nhận hành vi (làm mới token và nối lại, hay đứt im lặng, hay báo lỗi).
   Nếu cần rút ngắn TTL token ở dev để test, hỏi tôi thay vì tự làm.
D7. Hiển thị và đa ngôn ngữ của sự kiện
 - Toast/thông báo XP, lên cấp, huy hiệu, điểm danh: đúng nội dung, có params (số XP, tên huy hiệu...) được điền đủ,
   không hiện titleKey thô hay chuỗi dự phòng tiếng Anh khi đang ở tiếng Việt, và ngược lại.
 - Đổi ngôn ngữ vi↔en: thông báo mới hiển thị đúng ngôn ngữ; thông báo cũ trong danh sách được dịch lại.
 - Nhiều sự kiện đến cùng lúc: toast xếp hàng gọn, không che nút đánh giá, tự tắt, đóng được bằng bàn phím,
   có aria-live cho người dùng đọc màn hình, không khóa luồng học.
 - Nội dung do người dùng sinh ra (nếu có trong thông báo) hiển thị nguyên văn, không thực thi HTML.
D8. Bảo mật nhanh
 - Thử mở kết nối WebSocket với token sai/thiếu từ evaluate_script: bị từ chối, không nhận được dữ liệu.
 - Dữ liệu nhạy cảm (token, email người khác) không xuất hiện trong frame hay trong URL.
 - Kết nối chạy qua proxy: nếu có môi trường sát production (nginx/Cloudflare), kiểm tra handshake 101 đi qua được.

## Phần E – Đa ngôn ngữ vi/en
Danh sách, bộ lọc, màn hình học, nút đánh giá, thông báo lỗi và toast, empty state, tooltip. Tìm chuỗi chưa dịch, lộ key,
lẫn ngôn ngữ, text dài bị cắt. Thuật ngữ "Chủ đề" đang dùng cho CẢ tag (chip lọc) lẫn topic ("6 chủ đề - 102 thẻ"):
đánh giá mức độ gây nhầm lẫn, kiểm tra lại ở bản EN. Dữ liệu tag như "Entertainment" là dữ liệu hay chuỗi i18n.

## Phần F – Theme sáng/tối
Giao diện có nền gradient và hiệu ứng kính mờ. Kiểm tra độ tương phản trong cả hai theme:
placeholder ô tìm kiếm, chip đang chọn so với chưa chọn (đang khá giống nhau ở theme sáng),
chữ phụ trên nền kính; nhãn "Cao cấp", pill "n chủ đề - n thẻ", nút "..." đặt đè lên ảnh cover bất kỳ
(thử nhiều bộ ảnh sáng/tối khác nhau); thẻ học (mặt trước/sau), nút đánh giá, toast, thanh tiến độ,
hover/focus/disabled. F5 giữ theme, không nháy sai theme.

## Phần G – Responsive
375x812, 768x1024, 1024x768, 1440x900.
1. Thanh điều hướng có nhiều dropdown: ở 375px chuyển menu gọn, truy cập được mọi mục.
2. Hàng chip Cấp độ/Chủ đề: xuống dòng hoặc cuộn ngang gọn, chip đủ lớn để bấm (~44px).
3. Lưới thẻ bộ từ: 3 → 2 → 1 cột, ảnh không méo, pill/nhãn không tràn.
4. Màn học thẻ: thẻ lật vừa màn hình, nội dung dài cuộn được, nút đánh giá luôn thấy và bấm được bằng một tay,
   bàn phím ảo không che nút, lật bằng chạm.
5. Toast XP/sự kiện không che nút đánh giá ở mobile.
6. Body không có thanh cuộn ngang.

## Khả năng truy cập (nhanh)
Điều khiển học thẻ bằng bàn phím (lật, đánh giá, sao, ẩn), focus nhìn thấy, aria-label cho icon-only buttons,
hiệu ứng lật tôn trọng prefers-reduced-motion.

## Các điểm nghi vấn đã thấy trên trang danh sách (cần XÁC MINH)
- Chip Chủ đề (Daily, Movie, Entertainment): có chip nào cho kết quả rỗng vì chỉ gắn với bộ nháp/lưu trữ không;
  danh sách chip lấy từ đâu.
- Trùng thuật ngữ "Chủ đề" (tag) và "chủ đề" (topic) trên cùng màn hình.
- Chip đang chọn ("Tất cả") và placeholder tìm kiếm có đủ tương phản không.
- Các hành động trong menu "..." trên mỗi thẻ bộ từ.

## Quy tắc báo lỗi
- Chỉ báo lỗi khi đã tái hiện được; ghi đúng các bước đã làm.
- Lỗi dữ liệu/XP: ghi "Frame: X / REST: Y / UI: Z / DB: W / Kỳ vọng: V".
- Lỗi socket: kèm đoạn frame log liên quan (đã che token) và đường dẫn file trong ws-logs/.
- Chụp screenshot mỗi lỗi vào qa-reports/vocabulary/screenshots/
  (tên: <khu-vực>-<lang>-<theme>-<viewport>.png).
- Không chắc có phải lỗi thì ghi vào "Cần xác nhận".

## Chiến lược chạy
Thứ tự: Bước 0 → A, B, C → D → E, F, G. E, F, G chạy đầy đủ cho danh sách và màn học thẻ;
các màn khác chỉ chạy tổ hợp đại diện: (vi, sáng, 1440), (en, tối, 1440), (vi, sáng, 375), (en, tối, 375), (vi, tối, 768).

## Báo cáo
Đọc template .github/ISSUE_TEMPLATE/bug_report.md. Mỗi lỗi một file riêng
qa-reports/vocabulary/<slug>.md theo đúng cấu trúc template (giữ nguyên các mục,
điền bằng tiếng Việt, Screenshot dùng đường dẫn tương đối, Environment ghi OS, trình duyệt, viewport,
ngôn ngữ, theme, tài khoản QA dùng). Mức độ ảnh hưởng: Critical/Major/Minor/Cosmetic
(lộ dữ liệu người dùng khác, lộ bộ từ chưa công khai, cộng sai/mất XP, nhận sự kiện của người khác: tối thiểu Major).
Cuối cùng tạo qa-reports/vocabulary/SUMMARY.md gồm: bảng test case (pass/fail) theo phần,
danh sách lỗi theo mức độ, chính sách XP thực tế đã quan sát, sơ đồ chuỗi sự kiện (REST → event → socket → UI),
và phần chưa kiểm tra được.