Bạn là QA tester. Kiểm thử phía NGƯỜI HỌC trên môi trường PRODUCTION: Học tập > Bài học (https://elingo.pro/lessons),
gồm danh sách bài học, bộ lọc/tìm kiếm, phân quyền truy cập (Free/Premium/chưa đăng nhập), chọn chế độ học (Dictation / Shadowing),
luồng làm bài Dictation, luồng làm bài Shadowing (chấm bằng Whisper chạy trong trình duyệt), lưu tiến độ phân đoạn (segments),
upload audio, báo cáo bài học, và luồng nhận sự kiện + XP + thông báo qua WebSocket (STOMP).
KHÔNG kiểm thử trang Admin. Dùng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật. KHÔNG sửa code.
Mục tiêu: phủ càng rộng và sâu càng tốt (chức năng, dữ liệu, biên, lỗi, bảo mật, hiệu năng, i18n, theme, responsive, accessibility, độ bền kết nối).

## QUY TẮC AN TOÀN CHO PRODUCTION (đọc trước, bắt buộc tuân thủ)
- Đây là hệ thống THẬT. Chỉ dùng đúng 2 tài khoản QA bên dưới. TUYỆT ĐỐI không dùng tài khoản khác/admin; không đăng ký tài khoản mới; không đổi mật khẩu/email/hồ sơ;
  không xóa tài khoản; không mua/nâng cấp Premium/thanh toán; không đụng vào bất kỳ chức năng ngoài phạm vi Bài học (và bảng XP/thông báo là hệ quả của việc học).
- KHÔNG có quyền truy cập DB production: không chạy SQL, không đọc log server. Ground truth chỉ gồm WebSocket frame, REST response và UI (xem mục "Đối chiếu").
- Không tải nặng: không chạy vòng lặp/fuzz hàng loạt, không gửi quá ~5 request song song, nghỉ ≥ 1 giây giữa các request thủ công, không spam báo cáo.
  Mỗi ca lỗi API ở Phần D3 chỉ gửi 1–2 lần. Dừng ngay và ghi "Cần xác nhận" nếu gặp 429 (rate limit) hoặc 5xx lặp lại; chờ ≥ 10 phút rồi mới tiếp tục.
- Đăng nhập: mỗi tài khoản chỉ đăng nhập khi cần, tái sử dụng phiên; giới hạn đăng nhập có thể là ~5 lần/tài khoản và ~10 lần/IP mỗi 10 phút
  (các ca cần đăng xuất/đăng nhập lại phải gom lại và đếm số lần). Bị khóa tạm thời thì dừng và ghi lại.
- Chỉ ghi dữ liệu học của 2 tài khoản QA (xem bài, học đoạn, hoàn thành chế độ, gửi tối đa 2 báo cáo bài học có nội dung bắt đầu bằng "[QA]").
  KHÔNG sửa/xóa nội dung bài học. Không dùng dữ liệu HTML/script nguy hiểm thật sự: chỉ dùng chuỗi thử như `<b>x</b>`, `<img src=x>` (không có `onerror` gọi ra ngoài).
- Test bảo mật chỉ ở mức quan sát (đọc, so khớp, thử truy cập chéo bằng chính tài khoản QA). Không brute force, không khai thác, không chạm vào dữ liệu người dùng khác.
  Nếu vô tình thấy dữ liệu của người dùng khác: dừng, ghi lại mức độ (Critical), không lưu dữ liệu đó vào báo cáo (che hết).
- Che token JWT, chữ ký, mật khẩu, email trong mọi log, screenshot, báo cáo (mật khẩu bên dưới chỉ để đăng nhập, không ghi lại).
- Tài nguyên dùng một lần: XP "lần đầu đạt ngưỡng" của mỗi đoạn chỉ test được MỘT lần cho mỗi đoạn/chế độ/tài khoản. Lập kế hoạch trước (xem Bước 0) và không tiêu hết đoạn chưa làm vào ca đầu tiên.

## Tài khoản
- Premium: `phien0689@gmail.com` — Password: `VPHien@0603`
- Thường (Free): `vanh6730@gmail.com` — Password: `VPHien@0305`
- Giờ nghiệp vụ UTC+7. Các tài khoản có thể đã có tiến độ/XP từ trước: ghi lại trạng thái ban đầu (xem Bước 0).

## Bối cảnh (theo tài liệu thiết kế; bản production có thể khác code local: nếu hành vi thực tế khác, ghi "khác thiết kế / cần xác nhận")

### Dữ liệu và route
- Chỉ bài PUBLISHED hiện ở danh sách người học. Bài nháp/lưu trữ không hiện và không truy cập được qua URL.
- Route FE (khám phá lại ở Bước 0): `/lessons` (danh sách), `/lessons/dictation/:slug`, `/lessons/shadowing/:slug`. Định danh là **slug**, không phải id số.
- API (context path `/api/v1`, base thực tế khám phá ở Bước 0, có thể là `https://elingo.pro/api/v1` hoặc subdomain API), định danh bằng slug:
  `GET /lessons` (page bắt đầu từ 1, mỗi trang **9** bài), `GET /lessons/{slug}`, `GET /lessons/{slug}/segments`,
  `PATCH /lessons/{slug}/segments/{segmentId}/dictation-progress`, `PATCH /lessons/{slug}/segments/{segmentId}/shadowing-progress`,
  cùng API upload audio (presigned URL, khám phá ở Bước 0). Gọi `GET /lessons/{id số}` phải ra 404.
- Định dạng lỗi BE: `{ success:false, errors:[{ field?, code, message }] }`. Khi kiểm tra lỗi, đọc `errors[0].code`.
- Mã lỗi cần biết: `LESSON_NOT_FOUND` (404), `LESSON_PREMIUM_REQUIRED` (403), `LESSON_SEGMENT_NOT_FOUND`, `ATTEMPT_COUNT_INVALID`, `HINT_COUNT_INVALID`,
  `SHADOWING_SCORE_INVALID`, `WORDS_ACCURACY_INVALID`, `AUDIO_RECORDING_REQUIRED`, `FILE_NOT_FOUND`, `FILE_ACCESS_DENIED`, `INVALID_FILE_TYPE`,
  `PROGRESS_UPDATE_CONFLICT` (409), `PAGE_INDEX_INVALID`, `KEYWORD_INVALID`.
- Thẻ bài học: ảnh cover, tiêu đề, CEFR, tag, nhãn Premium, tiến độ (nếu đã đăng nhập). Khi đã đăng nhập có nút tùy chọn (báo cáo bài học); chưa đăng nhập thì không có.
- Bấm thẻ → modal chọn chế độ (LessonModeModal) → chọn Dictation hoặc Shadowing → điều hướng `/lessons/<mode>/<slug>`.

### Công thức chấm điểm (đáp án đối chiếu; bảng ví dụ ở Phụ lục)
- **Dictation (BE chấm):** `score = max(0, round(100 − (attemptCount − 1) × 5 − min(hintUsedCount, tổng_từ) / tổng_từ × 100))`.
  Đạt khi `score ≥ dictationPassScore` của bài (bài mẫu 60; đọc giá trị thật từ API). FE chỉ gửi `attemptCount` và `hintUsedCount`.
  `hintUsedCount` = số từ đã bấm "con mắt" hoặc "Hiện tất cả"; BE kẹp ở tổng số từ.
  `attemptCount` (Dictation) ở FE: bắt đầu = 1 mỗi lần mở đoạn (đổi đoạn là reset về 1), chỉ tăng khi bấm "Làm lại".
- **Shadowing (hai bước):**
  Bước 1, FE chấm điểm gốc từ câu Whisper nhận dạng: căn chỉnh Levenshtein ở mức từ. Từ khớp = 100; từ thay thế = `(1 − Levenshtein/độ dài từ dài hơn) × 100` rồi **chặn tối đa 70**; từ bỏ sót = 0.
  `điểm gốc = round(trung bình điểm các từ chuẩn − min(20, số_từ_thừa × 2))`, kẹp 0..100.
  Bước 2, BE: `finalScore = max(0, điểm_gốc − (attemptCount − 1) × 10)`. Đạt khi `finalScore ≥ shadowingPassScore` (bài mẫu 55).
  `attemptCount` (Shadowing) lấy từ tiến độ đã lưu, **tăng 1 mỗi lần bấm "Nghe lại đoạn"** và 1 sau mỗi lần nộp thành công; tối đa 1000.
- `bestScore` chỉ tăng, không giảm. `attemptCount` lưu ở BE lấy số lớn nhất. Dictation: `dictationHintUsedCount` chỉ ghi khi điểm cải thiện.
- Tiến độ bài = số đoạn có `attemptCount > 0` / tổng số đoạn. Làm hết các đoạn (kể cả chưa đạt) thì chế độ đó COMPLETED, 100%. Dictation và Shadowing tính **riêng**.
- **XP bài học:** chỉ cộng khi điểm cao nhất của đoạn **vượt ngưỡng đạt lần đầu tiên** (điểm cũ chưa đạt, điểm mới đạt), loại `SEGMENT_DICTATION`/`SEGMENT_SHADOWING`.
  Không cộng XP khi chưa đạt, khi làm lại đoạn đã đạt, hay khi hoàn thành cả bài. Số XP mỗi lần: tài liệu mâu thuẫn (3 XP hay 1 XP) → **đọc giá trị thật từ frame/UI và báo cáo**.
  Có thể có giới hạn XP theo ngày cho từng loại: ghi nhận nếu gặp (XP ngừng cộng sau N lần).

### Whisper (Shadowing)
- Chấm điểm chạy ngay trên trình duyệt bằng Whisper trong Web Worker. Model được **tự chọn theo thiết bị** và **tự tải ngay khi vào trang Shadowing** (không hỏi, không có modal chọn):
  PC/desktop → `whisper-base.en` (~73 MB); mobile → `whisper-tiny.en` (~39 MB). Model tải từ Hugging Face rồi cache trong trình duyệt; lần sau lấy từ cache.
- `localStorage` chỉ còn `el_whisper_loaded`. Hai khóa cũ `el_whisper_agreed` và `el_whisper_model` bị bỏ qua (có thể còn sót ở máy từng dùng bản cũ).
  Xóa `el_whisper_loaded` và Cache Storage của model để thử lại lần đầu.
- Trên production lưu ý thêm: tải model có thể bị chặn bởi CSP/CORS/mạng, tải qua CDN/proxy, tải chậm; WebGPU/WASM fallback; bộ nhớ trình duyệt.
- Thời lượng ghi âm tối đa mỗi đoạn = clamp(round(độ dài đoạn × 3), 10..60) giây (mặc định 30); hết giờ tự dừng và chấm.
- Bản ghi upload qua presigned URL; nếu bước nộp điểm lỗi, ghi lại **không upload lại** (dùng lại file key) trừ khi lỗi `FILE_NOT_FOUND`/`FILE_ACCESS_DENIED` thì upload mới.

### WebSocket, XP, thông báo
- URL production dự kiến `wss://elingo.pro/api/v1/ws` (khám phá thật ở Bước 0). Xác thực bằng header `Authorization: Bearer` trong frame STOMP CONNECT (không để token trong URL). Một kết nối STOMP dùng chung cho toàn app.
- Kênh XP `/user/queue/xp-event`. Báo cáo QA vocab đã quan sát phong bì `{event:'xp:gained', data:{xpGained}}` và sự kiện `level:up`; tài liệu lesson cũ ghi payload trần `{xpGained}`.
  → **Xác định định dạng thật ở Bước 0** và ghi lại. Các kênh khác từng thấy: `/user/queue/notifications` (`notification:new`), `/user/queue/errors`.
- UI: toast toàn cục "+N XP" (chữ cố định). Thiết kế mong muốn: nhiều XP tới liền nhau thì xếp hàng hiện lần lượt; thực tế từng thấy ở vocab là toast sau ghi đè toast trước (lỗi đã biết, cần kiểm tra lại trên lesson).
- Gamification: tự điểm danh (`DAILY_CHECKIN`) ngày đầu học, cập nhật streak/level/huy hiệu.

## Bước 0 – Khám phá và kế hoạch dữ liệu (ghi vào qa-reports/lesson-prod/FEATURE_MAP.md)
1. Xác nhận môi trường: URL, phiên bản bundle (tên file JS, nếu thấy), HTTPS hợp lệ, base URL API thật, URL WebSocket thật, header bảo mật chính (HSTS, CSP, X-Frame-Options... chỉ ghi nhận).
2. Đi qua: danh sách bài học, bộ lọc/tìm kiếm, phân trang, modal chọn chế độ, trình phát YouTube, sidebar segments, Dictation, Shadowing, màn hoàn thành từng chế độ,
   báo cáo bài học, toast XP, chuông thông báo, trang `/gamification`. Ghi: route thật, request REST (URL, method, tham số, response, mã lỗi), API upload audio (presign → PUT → key), URL và cách xác thực WebSocket, các SUBSCRIBE.
3. Lập danh sách bài để test (từ API `/lessons` + từng `/lessons/{slug}/segments`): ít nhất 1 bài Free nhiều đoạn, 1 bài Premium, 1 bài chỉ có 1 đoạn hoặc không có đoạn (nếu có), bài có tiêu đề/mô tả rất dài (nếu có).
   Ghi `dictationPassScore`, `shadowingPassScore`, số từ từng đoạn, độ dài đoạn (để tính đáp án), tiến độ ban đầu từng đoạn của từng tài khoản (điểm, attemptCount, đã đạt chưa).
4. Ghi lại trạng thái ban đầu của từng tài khoản: tổng XP, cấp, streak, số thông báo chưa đọc (qua `/gamification` và REST `/users/me/levels`, `/users/me/streaks`, `/notifications/unread-count`).
5. **Kế hoạch dùng đoạn "chưa đạt":** liệt kê đoạn chưa đạt của mỗi tài khoản/mỗi chế độ; phân bổ cho các ca XP (chưa đạt → đạt; đạt thẳng lần đầu; Premium; Shadowing). Nếu không đủ đoạn chưa đạt, ghi rõ ca nào không test được.
Ghi rõ chỗ nào khác mục "Bối cảnh". Các bước sau chỉ test những gì thực sự tồn tại.

## Công cụ quan sát WebSocket
Tab Network chỉ cho thấy handshake, nên cài hook bằng `evaluate_script` ngay sau khi trang tải (nếu `navigate_page`/`new_page` hỗ trợ `initScript` thì cài TRƯỚC khi app kết nối):
bọc `window.WebSocket` để ghi mọi frame vào `window.__wsLog = [{t, dir: 'in'|'out'|'open'|'close', data}]` (cắt data ở 2000 ký tự, che token trong frame CONNECT và URL).
Hook chỉ bắt được socket tạo SAU khi cài, nên cần buộc kết nối lại mà không reload: đăng xuất rồi đăng nhập lại trong SPA (tính vào hạn mức đăng nhập), hoặc Network "Offline" → "Online".
Đọc `window.__wsLog` sau mỗi bước, lưu bản đã che token vào `qa-reports/lesson-prod/ws-logs/<tên-kịch-bản>.log`. Ghi cả mã đóng (close code) của WebSocket.

## Đối chiếu nguồn chuẩn (ground truth) – không có DB
Với mỗi kịch bản XP/tiến độ, so khớp 4 nguồn: (1) frame WebSocket, (2) response REST của PATCH tiến độ, (3) UI (toast, sidebar, màn kết quả),
(4) trạng thái đọc lại bằng REST sau thao tác: `GET /lessons/{slug}/segments` (điểm/attempt), `GET /users/me/levels` (tổng XP), `GET /users/me/streaks`, `GET /notifications`, `GET /notifications/unread-count`
và trang `/gamification` sau F5. Không truy cập DB: mọi ca cần đối chiếu `xp_events`/`daily_checkins` ghi "đối chiếu gián tiếp qua REST" và liệt kê vào "Cần xác nhận".
XP tăng thực tế = chênh lệch `GET /users/me/levels` trước/sau (không dùng suy đoán).

## Phần A – Danh sách bài học & Bộ lọc
1. Danh sách: chỉ bài PUBLISHED; 9 bài/trang; thông tin trên thẻ (tiêu đề, CEFR, tag, Premium, tiến độ) khớp API; tổng số bài/trang khớp `total`; bài không bị lặp hoặc sót giữa các trang.
2. Tìm kiếm: debounce ~0,5 giây (gõ nhanh chỉ gọi API khi dừng); có dấu/không dấu, hoa/thường, khoảng trắng đầu/cuối/giữa, ký tự đặc biệt (`% _ \ ' " & # ?`), chuỗi HTML (hiển thị nguyên văn, không XSS),
   chuỗi rất dài (xem `KEYWORD_INVALID` và UI xử lý thế nào: tại vocab từng thấy 400 + vùng trống không thông báo), emoji, tiếng Việt có dấu tổ hợp, xóa ô tìm kiếm, empty state.
3. Lọc CEFR và Tag: từng mục, nhiều mục, kết hợp với tìm kiếm; kết quả đúng; mục cho kết quả RỖNG (ghi lại; nguồn danh sách chip); kết quả rỗng có empty state + nút "Xóa bộ lọc" đặt lại cả tìm kiếm lẫn bộ lọc; không lọc mà rỗng thì không có nút đó.
4. Đổi từ khóa/bộ lọc luôn về trang 1. Đổi trang cuộn mượt lên đầu. Phân trang đúng ở trang đầu/cuối (nút bị vô hiệu đúng); trang cuối có ít hơn 9 bài.
5. Race condition: gõ tìm kiếm liên tục + đổi bộ lọc/trang nhanh → kết quả cuối luôn là của lần gọi cuối (làm chậm mạng bằng throttling để tái hiện).
6. Lỗi tải danh sách (Offline rồi tải lại): thông báo + nút "Thử lại" chạy được. Lỗi tải bộ lọc không chặn danh sách.
7. F5 / Back/Forward: ghi nhận bộ lọc và trang có được giữ không (từng thấy ở vocab: không lưu lên URL query, F5 reset; báo "thấp / cần xác nhận" nếu tái hiện). Nút Back từ màn học về danh sách còn giữ trang/bộ lọc không.
8. Tiến độ trên thẻ: sau khi làm một phần/xong một chế độ, quay lại danh sách thấy tiến độ cập nhật đúng; **chưa đăng nhập không được hiện tiến độ** (từng thấy lỗi ở vocab: hiện `0/N (0%)`).
9. Ảnh cover: tỉ lệ không méo, lazy load, fallback khi ảnh lỗi (chặn URL ảnh bằng DevTools), có `alt`.
10. Báo cáo bài học (chỉ khi đã đăng nhập): menu → "Báo cáo" → modal (chọn lý do, mô tả); gửi thành công có toast; để trống/quá dài/ký tự đặc biệt xử lý đúng (validate cả FE và BE);
    đóng modal không gửi thì không có báo cáo; double-click chỉ tạo một báo cáo; **tối đa 2 báo cáo thật trong cả phiên, nội dung bắt đầu bằng "[QA]"**; menu đóng bằng Escape/click ngoài (từng thấy Escape không đóng ở vocab).
11. Chưa đăng nhập: không có nút tùy chọn/báo cáo trên thẻ.
12. Hiệu năng cảm nhận: thời gian tải danh sách lần đầu (đo), không nháy/giật layout (CLS) khi ảnh tải xong, không gọi API trùng quá mức (đếm số request GET `/lessons` mỗi lần đổi bộ lọc).

## Phần B – Truy cập và phân quyền
1. Chưa đăng nhập: xem danh sách được (theo thiết kế); bấm bài/chọn chế độ → yêu cầu đăng nhập, đăng nhập xong quay về ĐÚNG bài cũ (từng thấy ở vocab: bị đưa về `/dashboard` placeholder; kiểm tra lại).
   Truy cập thẳng `/lessons/dictation/<slug>` và `/lessons/shadowing/<slug>` khi chưa đăng nhập cũng bị chặn; không có request API lộ nội dung bài (403/401 trước khi sang `/login` thì ghi nhận).
2. Free (`vanh6730@gmail.com`) vào bài Premium (qua thẻ và gõ thẳng URL Dictation/Shadowing): không vào được; API `403 LESSON_PREMIUM_REQUIRED` cho cả `GET /lessons/{slug}` lẫn `GET /lessons/{slug}/segments`; PATCH tiến độ của bài Premium bằng tài khoản Free cũng 403.
   **Kiểm tra kỹ UI hiện đúng thông báo "cần Premium" chứ không phải lỗi chung "không tải được"** (nghi vấn FE đọc mã lỗi ở `response.data.code` trong khi BE trả `errors[0].code`). Ghi nhận có nút/đường dẫn nâng cấp không. Premium học bình thường.
3. Bài nháp/lưu trữ (nếu biết slug qua tài liệu), slug không tồn tại, slug lạ (dấu cách, `%`, `%2F`, `../`, Unicode, rất dài, chữ hoa/thường khác nhau), id số (`/lessons/dictation/1`):
   trang "không tìm thấy" thân thiện (có nút về danh sách), không lộ tiêu đề/mô tả/video/segments (UI lẫn response), không crash.
4. Token hết hạn/hỏng giữa chừng: xóa/đổi `accessToken` trong localStorage rồi nộp tiến độ: hành vi hợp lý (refresh token, về đăng nhập, hoặc báo lỗi), không báo hoàn thành ảo, đăng nhập lại xong tiếp tục được.
5. Dữ liệu tiến độ chỉ của chính mình: hai tài khoản thấy tiến độ độc lập trên cùng bài; gọi `GET .../segments` bằng token tài khoản này không chứa dữ liệu tài khoản kia.
6. Phiên đa tab: đăng xuất ở tab 1 → tab 2 xử lý thế nào khi nộp tiến độ (không crash, không báo thành công ảo).
7. Chuyển tài khoản trên cùng tab: không còn dữ liệu cache của tài khoản trước (tiến độ, XP, thông báo).

## Phần C – Chọn chế độ, Trình phát & Danh sách đoạn
1. Modal chọn chế độ: đúng thông tin bài; hai chế độ; đóng bằng X / Escape / click ngoài; chọn chế độ điều hướng đúng URL và đóng modal; focus trap và trả focus khi đóng.
2. Trình phát YouTube (trên production, video thật): phát đúng khoảng [startMs, endMs] của đoạn, "Nghe lại đoạn" phát lại, tự dừng cuối đoạn, tua khi đổi đoạn; video lỗi/bị chặn/mất mạng không crash; rời trang khi đang phát không còn tiếng/lỗi console (dọn timer);
   autoplay bị chặn vẫn có nút phát; thử khi trình duyệt chặn iframe/cookie bên thứ ba (nếu mô phỏng được).
3. Sidebar đoạn: thứ tự đúng, chữ hiển thị nguyên văn (không thực thi HTML), trạng thái/điểm từng đoạn khớp API, màu điểm đúng ngưỡng, phần trăm tiến độ đúng, đoạn đang chọn nổi bật. Bấm đoạn khác chuyển đúng.
4. Biên: tiêu đề/mô tả rất dài, bài chỉ 1 đoạn, bài không có đoạn (thông báo rỗng + nút về danh sách), ký tự đặc biệt, đoạn rất ngắn (<1 giây) hoặc rất dài, đoạn chỉ 1 từ, đoạn có số/dấu câu/viết tắt/`don't`/ký tự Unicode.
5. F5 giữa chừng: mở lại ở đoạn chưa làm đầu tiên (hoặc đoạn đầu nếu đã xong hết); Back/Forward trình duyệt; mất mạng khi tải bài/đoạn (có lỗi + thử lại); mở cùng bài ở hai tab.
6. Deep link: dán URL `/lessons/dictation/<slug>` vào tab mới (đã đăng nhập) → vào thẳng; trang tải lại được từ máy chủ (không 404 do nginx/CDN thiếu fallback SPA); gõ URL có dấu `/` ở cuối.

## Phần D – Dictation (gõ chính tả)
1. Mở bài: vào đúng đoạn chưa làm đầu tiên; ô nhập tự focus; các viên từ hiển thị và đổi màu đúng/chưa đúng khi gõ (so khớp không phân biệt hoa/thường và dấu câu); gõ thừa/sai/viết tắt (`don't`), gõ dán nhiều từ cùng lúc, gõ dấu cách thừa, Enter, Tab hoạt động hợp lý.
2. Gợi ý: "con mắt" lộ từng từ và nút biến mất; "Hiện tất cả" chỉ lộ từ chưa đúng và bị khóa khi đã đủ; cảnh báo "đã dùng gợi ý"; hintUsedCount tăng đúng (bấm con mắt từ đã đúng thì sao).
3. Nút hoàn thành chỉ bật khi mọi từ đúng hoặc đã lộ; khi đang nộp nút đổi chữ và ô nhập khóa.
4. Nộp bài: request đúng payload `{attemptCount, hintUsedCount}` (đối chiếu với thao tác thật); response; kết quả hiển thị (huy hiệu, điểm hiện tại, điểm cao nhất, số gợi ý). **Điểm phải khớp công thức** (các ca bắt buộc ở Phụ lục).
5. Làm lại: reset ô nhập và gợi ý, `attemptCount` tăng 1, điểm trừ 5/lần; nộp lại điểm thấp hơn thì điểm cao nhất không giảm và có dòng giải thích; đổi đoạn rồi quay lại thì `attemptCount` về 1.
6. Đoạn cuối: nút "Hoàn thành bài"; màn hoàn thành đúng số đoạn đạt, nút về danh sách, nút sang Shadowing đúng URL; chọn lại đoạn từ sidebar thoát khỏi màn hoàn thành.
7. Sidebar cập nhật điểm/% ngay sau nộp và giữ nguyên sau F5.
8. Double-click nút nộp: chỉ một request thành công, không cộng XP đôi, `PROGRESS_UPDATE_CONFLICT` nếu có phải có thông báo thử lại.
9. Mất mạng lúc nộp: có thông báo lỗi (từng thấy ở vocab: Offline không hiện lỗi), không kết quả ảo, không XP ảo, bật mạng lại nộp được.
10. Race: bấm nộp rồi **đổi đoạn ngay khi request chưa trả về** (throttle mạng "Slow 3G"): kết quả/điểm không bị hiện nhầm sang đoạn mới, sidebar cập nhật đúng đoạn đã nộp.
11. Lỗi tải: `not_found`, premium, lỗi chung đều có màn hình riêng và nút về danh sách.
12. Hai tab cùng bài: nộp đoạn ở tab 1, tab 2 (dữ liệu cũ) nộp lại cùng đoạn với điểm thấp hơn → điểm cao nhất không giảm, XP không cộng lại; tab 2 có cập nhật dữ liệu mới không.
13. Bàn phím: toàn bộ luồng thao tác được không cần chuột; giữ phím Enter không nộp trùng; IME tiếng Việt không làm sai so khớp.
14. Đường biên số liệu: đoạn 1 từ (mỗi gợi ý trừ 100), đoạn nhiều từ (≥ 20 từ) để thấy làm tròn; `attemptCount` lớn (làm lại ≥ 21 lần → điểm 0) nếu khả thi (bấm "Làm lại" liên tiếp cần ≤ ~25 lần, không cần nộp từng lần).

## Phần D2 – Shadowing (đọc theo, chấm bằng Whisper)
Không thể nói vào micro thật. Ưu tiên theo thứ tự, ghi rõ cách đã dùng; không làm được thì ghi "Cần xác nhận (test tay)":
(a) người dùng cung cấp file wav ở `qa-assets/` (đọc đúng / đọc sai / thiếu từ / thừa từ / im lặng / quá ngắn) và chạy Chrome với `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=<file.wav>`;
(b) ghi đè `navigator.mediaDevices.getUserMedia` bằng luồng âm thanh giả (WebAudio/MediaStreamDestination phát file) để kiểm tra các nhánh quyền micro/lỗi.
1. Mở `/lessons/shadowing/<slug>`: video/đoạn đúng, tiến độ Shadowing tách biệt Dictation; vào đoạn chưa làm đầu tiên.
2. Tải model tự động (không còn modal): xóa `el_whisper_loaded` + Cache Storage của model → vào trang → tự tải ngay, KHÔNG có modal/radio/nút "Tải"; thanh tiến độ % khi tải; xong có thông báo "model đã sẵn sàng" (chỉ lần đầu).
   Model đúng theo thiết bị (Network, lọc `whisper`): PC → `whisper-base.en`; giả lập mobile bằng DevTools rồi **reload** → `whisper-tiny.en`. Ghi nhận: Android bật "Desktop site"/iPad có thể ra model chuẩn (không tính lỗi).
   Bấm ghi âm khi model chưa tải xong: không ghi, hiện "đang chuẩn bị mô hình", không tải trùng. Lần sau/F5: nạp từ cache, không hiện thanh tiến độ tải, không tải lại mạng; chuyển đoạn không tải lại.
   Dữ liệu cũ: tự đặt `el_whisper_model=light` và `el_whisper_agreed=true` trên PC rồi reload → vẫn tải model chuẩn, không modal.
   Tải lỗi/hết thời gian (Offline lúc tải lần đầu hoặc >120 giây): thông báo rõ; bật mạng lại rồi bấm ghi âm thì tự thử tải lại, không cần reload.
   Production: ghi nhận nguồn tải thật (host, kích thước, thời gian tải đo được, có bị CSP/CORS chặn không, có cache HTTP/`Cache-Control` không); mở hai tab Shadowing cùng lúc khi chưa có cache: không tải lỗi/trùng/hỏng cache; đóng tab giữa chừng khi đang tải rồi mở lại: tải lại sạch, không kẹt ở trạng thái "đang tải".
3. Quyền micro: cấp quyền → "đang ghi" + bộ đếm giây + nút dừng; từ chối quyền → thông báo thân thiện, không crash, thử lại được; không có thiết bị micro → thông báo khác; rút micro giữa lúc ghi.
4. Ghi → dừng: trạng thái lần lượt "chấm điểm" → "đang tải lên" → "đang nộp"; nút khóa lúc xử lý; kết quả: vòng điểm, huy hiệu, điểm cao nhất, dòng "điểm gốc X, trừ Y do lần thứ N" (từ lần thử 2), audio nghe lại, chip từng từ.
5. Màu: vòng điểm dưới ngưỡng đạt = đỏ, từ ngưỡng đến <80 = vàng, ≥80 = xanh; chip từ ≥80 tốt, 50–79 trung bình, <50 kém.
6. Các tình huống đọc (đối chiếu công thức, Phụ lục): đọc đúng hết; thiếu từ; sai vài từ; nói thừa từ (1 từ, >10 từ); đọc rất ngắn <0,5 giây (cảnh báo "chưa nghe rõ", **không** gọi API nộp); im lặng/nhiễu (Whisper trả rỗng → cảnh báo, không nộp);
   giọng khác ngôn ngữ (tiếng Việt) → điểm thấp, không crash; Whisper lỗi (thông báo lỗi); đọc số/chữ viết tắt/dấu nháy (`don't`, `10`/`ten`).
7. `attemptCount`: "Nghe lại đoạn" tăng số lần thử (hiển thị "Số lần thử"); sau khi nghe lại 2 lần thì điểm bị trừ 20; điểm cuối từ BE khớp `max(0, điểm gốc − (attemptCount−1)×10)`. Ghi nhận như điểm UX cần xác nhận (nghe lại làm giảm điểm; người dùng có được cảnh báo trước không).
8. Mở lại đoạn đã làm: hiện "điểm cao nhất" và audio/chip của lần ghi gần nhất (không phải lần cao nhất); sau F5 vẫn đúng.
9. Nộp điểm lỗi: Offline/chặn request ngay lúc nộp (DevTools request blocking) → báo lỗi; bật lại, ghi lại → upload **không** lặp (chỉ PATCH lại); giả lập `FILE_NOT_FOUND`/`FILE_ACCESS_DENIED` (chặn/đổi response bằng DevTools nếu được) → lần sau upload lại.
10. Upload audio (production, lưu trữ thật): quan sát presign URL (host, thời hạn, phương thức, header), request PUT thành công, CORS ổn, presigned hết hạn (chờ lâu rồi mới nộp nếu đo được thời hạn), file đúng loại âm thanh, kích thước hợp lý; upload lỗi giữa chừng có thông báo; không rò token trong URL presigned vào log nhìn thấy được trong UI.
11. Tự dừng khi hết thời lượng tối đa của đoạn (đo thời gian thực tế so với clamp(round(độ dài×3),10..60)) → tự chấm giống khi bấm dừng.
12. Đổi đoạn khi đang ghi/chấm/nộp bị chặn; rảnh thì chuyển được. Rời trang giữa lúc ghi: đèn micro tắt, không lỗi console, worker/timer được dọn.
13. Âm thanh: phát/tạm dừng/nghe lại mượt; không xung đột giữa video mẫu và micro khi ghi (video có tự tạm dừng khi ghi không); nghe lại bản ghi của mình không chồng tiếng video.
14. Hoàn thành hết: màn hoàn thành đúng số đoạn đạt, nút về danh sách, nút sang Dictation đúng URL.
15. Double-click ghi/dừng nhanh: không ghi hai lần, không nộp hai lần, không XP đôi.
16. Hiệu năng/độ ổn định Whisper: đo thời gian từ lúc dừng ghi đến khi có điểm (đoạn ngắn/dài), giao diện không đứng hình khi chấm (Web Worker), bộ nhớ không tăng bất thường sau nhiều lần chấm, tab nền (chuyển tab khi đang chấm) vẫn hoàn tất.
17. Trình duyệt thiếu tính năng (nếu mô phỏng được): không hỗ trợ `MediaRecorder`/`AudioContext`/WebAssembly → thông báo thân thiện.

## Phần D3 – Hợp đồng API (gọi `fetch` trong console với token tài khoản QA; che token; mỗi ca gửi 1–2 lần; dùng đoạn thật của bài Free bằng tài khoản Free)
Kiểm tra `errors[0].code` + mã HTTP và đối chiếu dữ liệu không đổi sau mỗi lỗi:
1. Dictation: thiếu/âm/quá lớn `attemptCount` (`ATTEMPT_COUNT_INVALID`); `hintUsedCount` = -1, 10001, thiếu (`HINT_COUNT_INVALID`); `hintUsedCount` > tổng từ (bị kẹp, điểm 0); đoạn của bài khác/id không tồn tại (`LESSON_SEGMENT_NOT_FOUND`); bài nháp 404; bài Premium bằng Free 403; kiểu dữ liệu sai (chuỗi, null, số thực, mảng).
   Lưu ý: một ca hợp lệ sẽ GHI tiến độ thật: chỉ dùng đoạn đã dành riêng cho ca đó và ghi lại trước/sau.
2. Shadowing: `score` = -1, 101, thiếu, không phải số (`SHADOWING_SCORE_INVALID`); `wordsAccuracy` sai độ dài so với số từ đoạn, ngoài 0..100, từ rỗng/quá dài (`WORDS_ACCURACY_INVALID`); thiếu `audioUrl` (`AUDIO_RECORDING_REQUIRED`);
   file key không tồn tại (`FILE_NOT_FOUND`); file key của người khác (`FILE_ACCESS_DENIED`; chỉ dùng key của tài khoản QA còn lại, không đoán key của người khác); loại file không phải audio (`INVALID_FILE_TYPE`).
3. Không có token / token sai / token hết hạn: 401 hoặc 403, không rò dữ liệu. Method sai (PUT/POST thay PATCH): 405/404, không 500.
4. Gửi trùng hai request đồng thời lần đầu cho cùng một đoạn (2 request song song, chỉ 1 lần): tối đa một thành công, request còn lại 409 `PROGRESS_UPDATE_CONFLICT` hoặc kết quả hợp lệ; XP không cộng đôi (đối chiếu chênh lệch `/users/me/levels`).
5. `GET /lessons?page=0`, `page=-1`, `page` chữ, `page` vượt tổng, `size` lớn/âm (nếu có), `keyword` rất dài, `cefr/tag` không tồn tại: mã lỗi/dữ liệu hợp lý (`PAGE_INDEX_INVALID`, `KEYWORD_INVALID`), không 500.
6. Bảo mật quan sát: CORS (origin lạ có bị chặn không: chỉ quan sát qua header), response không chứa trường nhạy cảm (email người khác, hash, URL nội bộ), thông báo lỗi không lộ stack trace/tên bảng.
Mọi phản hồi 500 hoặc `UNCATEGORIZED_EXCEPTION` đều là lỗi, ghi kèm `requestId`.

## Phần E – WebSocket, sự kiện và XP (trọng tâm)
E1. Kết nối và đăng ký
 - Ghi: URL (phải là `wss://` trên production; `ws://` là lỗi), cách xác thực (header CONNECT; token nằm trong URL là rủi ro rò rỉ qua log/proxy), CONNECT/CONNECTED, heartbeat (client/server), SUBSCRIBE (destination, id), close code.
 - Mỗi tab chỉ có ĐÚNG 1 kết nối đang mở và mỗi destination SUBSCRIBE 1 lần (nhất là `/user/queue/xp-event`). Điều hướng SPA qua lại, đăng xuất/đăng nhập nhiều lần không tạo thêm kết nối/đăng ký trùng.
 - Chưa đăng nhập: không có kết nối; đăng xuất: kết nối đóng và hủy đăng ký.
 - Qua proxy/CDN production: handshake trả 101 ổn định; để tab nhàn rỗi 3–5 phút (qua mốc timeout idle của proxy/CDN, ví dụ 60–100 giây): kết nối có còn sống/tự nối lại không (heartbeat server `0,0` có thể khiến proxy ngắt), sau đó vẫn nhận được XP khi học.
E2. Luồng XP chuẩn (Free cho bài Free, Premium cho bài Premium)
 - Làm đạt một đoạn lần đầu (Dictation và Shadowing, mỗi chế độ riêng): ghi theo thứ tự thời gian: PATCH, response, frame XP, toast "+N XP", chênh lệch `GET /users/me/levels`.
 - Giá trị XP trong frame = toast = chênh lệch tổng XP REST. Báo cáo giá trị thật mỗi lần cộng và loại sự kiện.
 - Đoạn chưa đạt: KHÔNG có frame XP, không toast. Làm lại đoạn đã đạt (kể cả điểm cao hơn): không cộng. Đoạn đạt ở lần thứ hai sau khi lần đầu chưa đạt: cộng đúng một lần.
 - Học liên tiếp nhiều đoạn: không mất, không trùng, thứ tự đúng; tổng XP live BẰNG tổng sau F5.
 - Thất bại (offline, server lỗi): không XP, UI không cộng ảo.
 - Hoàn thành cả bài: không có XP riêng cho bài.
 - Giới hạn XP theo ngày (nếu có): ghi nhận mốc.
E3. Điểm danh, streak, level, huy hiệu
 - Lần học ĐẦU TIÊN trong ngày (giờ VN): sự kiện điểm danh (`DAILY_CHECKIN`) và streak cập nhật; lần 2 cùng ngày không điểm danh lại. Nếu hôm nay hai tài khoản đã điểm danh từ trước thì không test được: ghi "Cần xác nhận" (không tạo lại bằng cách khác).
   Điểm danh qua đêm (00:00 VN) không test được: ghi "Cần xác nhận".
 - Lên cấp: nếu tài khoản gần ngưỡng, kiểm tra sự kiện `level:up`, UI cập nhật cấp và thanh XP đúng, không nhấp nháy (từng thấy ở vocab: FE bỏ qua `level:up`; kiểm tra lại với lesson). Huy hiệu: thông báo hiển thị đúng một lần.
E4. Nhất quán trạng thái
 - Giá trị live (socket) luôn bằng giá trị sau F5 (REST) cho: tổng XP, cấp, streak, số thông báo chưa đọc.
 - Sự kiện đến TRƯỚC khi response REST của hành động về (race, throttle mạng): UI vẫn đúng.
 - Thông báo từ socket vào chuông: đúng thứ tự, số chưa đọc đúng, đánh dấu đã đọc cập nhật, "đọc tất cả" đúng.
E5. Cô lập người dùng (2 tab/context riêng)
 - Tab 1 Free, Tab 2 Premium, mở sẵn hook ở cả hai. Free học → CHỈ Free nhận frame/XP; frame của Premium không chứa dữ liệu của Free và ngược lại.
 - Đăng xuất Free rồi đăng nhập Premium trên CÙNG tab: không nhận sự kiện của Free (user-name trong CONNECTED đổi đúng).
 - Quan sát (không khai thác): thử SUBSCRIBE destination ngoài `/user/queue/**` hoặc của người khác bằng STOMP tùy chỉnh; ghi nhận có bị từ chối không ("Cần xác nhận" nếu nhận được dữ liệu không phải của mình; mức tối thiểu Major).
E6. Độ bền kết nối
 - "Offline" → "Online": client tự kết nối lại (ghi thời gian chờ/backoff), đăng ký lại đúng một lần, không trùng; làm bài trong lúc offline rồi online thì tiến độ/XP không mất hay trùng; sự kiện xảy ra lúc mất kết nối có được đồng bộ lại (REST) hay mất.
 - Bật/tắt mạng nhiều lần liên tiếp: không vòng lặp kết nối vô hạn gây tải; có chỉ báo trạng thái kết nối không.
 - Hai tab cùng tài khoản: cả hai nhận sự kiện, UI hai tab đúng, XP server chỉ cộng một lần.
 - Token hết hạn khi socket đang mở: ghi nhận hành vi (làm mới token và nối lại, đứt im lặng, hay báo lỗi). Không thể rút TTL token trên production: nếu cần chờ, ghi "Cần xác nhận".
 - Tab nền lâu (chuyển tab 5 phút) rồi quay lại: kết nối và nhận XP còn bình thường.
E7. Hiển thị sự kiện
 - Toast XP: đúng "+N XP", không hiện chữ thô/`titleKey`; tự tắt; không che nút thao tác; có `aria-live`; đóng được bằng bàn phím (từng thấy thiếu ở vocab).
 - Nhiều sự kiện đến cùng lúc (hoàn thành hai đoạn liên tiếp rất nhanh/hai tab): so với thiết kế xếp hàng, ghi nhận thực tế (xếp hàng hay đè).
 - Thông báo chuông (lên cấp, huy hiệu, điểm danh): đúng nội dung, đủ params, đúng ngôn ngữ; đổi vi↔en thì thông báo mới đúng ngôn ngữ và thông báo cũ được dịch lại.
E8. Bảo mật nhanh
 - Mở kết nối WebSocket với token sai/thiếu từ `evaluate_script`: bị từ chối (ERROR/đóng), không nhận dữ liệu.
 - Token/email người khác không xuất hiện trong frame hay URL. Kiểm tra token lưu ở đâu (localStorage) và có bị gửi sang domain thứ ba (YouTube/Hugging Face/storage) không (xem tab Network: `Authorization` chỉ đi tới API của elingo).

## Phần F – Đa ngôn ngữ vi/en
Toàn bộ luồng: danh sách, bộ lọc, modal chọn chế độ, modal báo cáo, trình phát, Dictation (kể cả lỗi và kết quả), Shadowing (thông báo và tiến độ tải model, trạng thái ghi/chấm/nộp, lỗi micro, lỗi Whisper, kết quả, màn hoàn thành), toast, empty state, tooltip,
và mã lỗi API (đổi ngôn ngữ rồi gây từng lỗi ở D3). Tìm chuỗi chưa dịch, lộ key (`shadowing.xxx`, `api:error.xxx`), lẫn ngôn ngữ, text dài bị cắt, định dạng ngày/số theo ngôn ngữ, `aria-label` chưa dịch (từng thấy `More options` cứng EN).
Đổi ngôn ngữ giữa lúc đang làm bài không làm mất dữ liệu đang nhập hay trạng thái ghi âm. Ngôn ngữ giữ sau F5 và sau đăng nhập lại. Toast "+N XP" là chữ cố định (ghi nhận).

## Phần G – Theme sáng/tối, Responsive & Accessibility
- Theme sáng/tối: tương phản (placeholder ô tìm kiếm, chip chọn vs chưa chọn, chữ phụ trên nền kính, nhãn Premium/badge CEFR đè lên ảnh cover bất kỳ, modal chọn chế độ, vòng điểm Shadowing, chip từ, ô gõ Dictation và các viên từ, sidebar đoạn, thanh tiến độ, toast, hover/focus/disabled).
  F5 giữ theme, không nháy sai theme.
- Responsive: `375x812`, `768x1024`, `1024x768`, `1440x900` (lưới thẻ 3→2→1, bộ lọc trên mobile, modal, trình phát, bố cục 3 cột Dictation/Shadowing chuyển thế nào trên mobile, sidebar đoạn, nút ghi âm dễ bấm một tay, bàn phím ảo không che ô nhập/nút, không tràn ngang, chip ≥ ~44px để bấm, toast không che nút).
  Mô phỏng cảm ứng (touch) và xoay ngang trên mobile.
- Accessibility: điều hướng bàn phím (Tab/Enter/Escape; ô gõ Dictation; ghi âm bằng Enter/Space), focus visible, `aria-live` cho toast/lỗi/trạng thái ghi âm, nút icon (con mắt, đóng modal, ghi âm, menu "...") có `aria-label`, modal có focus trap và trả focus khi đóng,
  thông tin đúng/sai không chỉ bằng màu, tôn trọng `prefers-reduced-motion`, thứ tự heading hợp lý, `alt` ảnh, thứ tự Tab hợp lý.

## Phần H – Hiệu năng, mạng và tính ổn định trên production
1. Tải trang `/lessons` và `/lessons/dictation/<slug>`: ghi thời gian tải, số request, dung lượng; cảnh báo bất thường (ảnh cover quá nặng, request lỗi 404/5xx ngầm, tài nguyên chặn render).
2. Không có lỗi/cảnh báo console (đỏ/vàng) trong các luồng chính; không có mixed content, không có request tới `localhost`/`127.0.0.1` (build production không được trỏ về local), không có `console.log` gỡ lỗi lộ dữ liệu.
3. Throttling mạng ("Fast 3G"/"Slow 3G"): luồng chính vẫn dùng được, có trạng thái loading, không double-submit.
4. Bộ nhớ: học liên tiếp nhiều đoạn (Dictation và Shadowing) không rò timer/listener/WebSocket đăng ký trùng; kiểm tra số `SUBSCRIBE` không tăng sau nhiều lần đổi đoạn.
5. Cache: sau F5 cứng và F5 thường, dữ liệu tiến độ luôn mới nhất; không hiển thị dữ liệu cũ của tài khoản khác sau đăng nhập lại.
6. Trình duyệt: chạy chính trên Chrome (DevTools MCP). Các trình duyệt khác chỉ ghi nhận "chưa test".

## Các điểm nghi vấn cần XÁC MINH (kiểm tra lại, báo "còn tồn tại / đã sửa")
- FE đọc mã lỗi ở `response.data.code` thay vì `errors[0].code` → thông báo Premium/not found hiển thị chung.
- Đổi đoạn khi request nộp chưa về → kết quả hiện nhầm đoạn.
- Toast XP bị ghi đè khi XP đến liên tiếp; thiếu `aria-live`; không đóng bằng phím; `level:up` bị bỏ qua.
- Offline lúc gửi đánh giá/tiến độ không có thông báo lỗi.
- Bộ lọc/trang không lưu trong URL; chuỗi tìm kiếm dài gây 400 + vùng trắng không thông báo.
- Chưa đăng nhập vẫn hiện tiến độ trên thẻ; đăng nhập xong không quay lại đúng bài.
- Menu "..." không đóng bằng Escape; `aria-label` cứng tiếng Anh; chip mobile < 44px; icon header thiếu `aria-label`.
- Nghe lại đoạn (Shadowing) làm giảm điểm mà người dùng có thể không biết.
- Tài liệu mâu thuẫn về XP mỗi đoạn (3 hay 1): xác định số thật; thuật ngữ "Chủ đề" dùng cho cả tag lẫn topic (nếu xuất hiện ở lesson).

## Chiến lược chạy
Thứ tự: Bước 0 → A, B, C → D, D2, D3 → E → F, G, H. Ưu tiên chạy theo tài nguyên dùng một lần: làm các ca XP (E2) với đoạn đã dành riêng trước khi thử bất kỳ ca nào có thể "đốt" đoạn.
F, G chạy đầy đủ cho danh sách, Dictation và Shadowing; các màn khác chỉ chạy tổ hợp đại diện: (vi, sáng, 1440), (en, tối, 1440), (vi, sáng, 375), (en, tối, 375), (vi, tối, 768).
Mỗi ca đánh số `LES-<Phần>-<số>` (ví dụ `LES-D-04`) để đưa vào bảng test case.

## Quy tắc báo lỗi
- Chỉ báo lỗi khi đã tái hiện được (≥ 2 lần nếu khả thi); ghi đúng các bước. Không chắc có phải lỗi thì ghi "Cần xác nhận".
- Lỗi điểm số: ghi đủ đầu vào (số từ, gợi ý, số lần thử, điểm gốc), điểm kỳ vọng theo công thức, điểm thực tế.
- Lỗi dữ liệu/XP: ghi "Frame: X / REST: Y / UI: Z / REST sau F5: W / Kỳ vọng: V".
- Lỗi socket: kèm đoạn frame (đã che token) và đường dẫn file trong `ws-logs/`. Lỗi API: kèm `requestId`, mã HTTP, `errors[0].code`.
- Screenshot mỗi lỗi vào `qa-reports/lesson-prod/screenshots/` (tên: `<khu-vực>-<kịch-bản>-<lang>-<theme>-<viewport>.png`), che thông tin nhạy cảm (email, token).
- Mức độ: Critical/Major/Minor/Cosmetic. Tối thiểu Major: lộ dữ liệu người dùng khác, lộ bài chưa công khai/Premium cho Free, cộng sai/mất/cộng đôi XP, nhận sự kiện của người khác, token lộ trong URL, `ws://` trên production, request tới localhost.

## Báo cáo
Đọc template `.github/ISSUE_TEMPLATE/bug_report.md` nếu có trong repo; nếu không có thì dùng cấu trúc: Tiêu đề, Mức độ, Môi trường (OS, trình duyệt, viewport, ngôn ngữ, theme, tài khoản QA — không ghi email), Các bước tái hiện, Kết quả thực tế, Kết quả mong đợi, Bằng chứng (screenshot/frame/response), Ghi chú.
Mỗi lỗi một file `qa-reports/lesson-prod/<slug>.md` (tiếng Việt). Cuối cùng tạo `qa-reports/lesson-prod/SUMMARY.md` gồm:
1. bảng test case (mã, mô tả, pass/fail/khác thiết kế/chưa test được) theo từng Phần và số ca đã chạy/đạt/lỗi/chưa test;
2. danh sách lỗi theo mức độ; 3. chính sách XP thực tế đã quan sát (số XP mỗi loại, giới hạn ngày nếu thấy, định dạng frame); 4. sơ đồ chuỗi sự kiện (REST → event → socket → UI);
5. đối chiếu các nghi vấn (còn/đã sửa); 6. mục "Cần xác nhận / chưa kiểm tra được" (DB, nửa đêm, TTL token, micro thật, người dùng thứ ba, trình duyệt khác...); 7. trạng thái cuối của hai tài khoản QA (XP, cấp, streak, đoạn đã làm) để người dùng biết dữ liệu đã bị ghi.

## Phụ lục – Đáp án để đối chiếu

### Dictation: đoạn có 5 từ (mỗi gợi ý trừ 20 điểm), ngưỡng đạt 60
| Gợi ý | Lần làm | Điểm đúng | Kết quả |
|---|---|---|---|
| 0 | 1 | 100 | Đạt |
| 1 | 1 | 80 | Đạt |
| 2 | 1 | 60 | Đạt |
| 3 | 1 | 40 | Chưa đạt |
| 5 (Hiện tất cả) | 1 | 0 | Chưa đạt |
| 0 | 2 (bấm Làm lại 1 lần) | 95 | Đạt |
| 1 | 2 | 75 | Đạt |
| 2 | 2 | 55 | Chưa đạt |
| 0 | 3 | 90 | Đạt |
Đoạn 4 từ, 1 gợi ý, lần 3 → 100 − 10 − 25 = 65. Đoạn 3 từ, 1 gợi ý, lần 1 → 66,67 làm tròn 67. Đoạn 1 từ: 1 gợi ý → 0. Làm lại ≥ 21 lần, 0 gợi ý → 100 − 100 = 0.

### Shadowing: điểm gốc theo câu chuẩn "I love learning English" (4 từ), lần thử 1
| Lời nhận dạng | Điểm từng từ | Điểm gốc |
|---|---|---|
| I love learning English | 100, 100, 100, 100 | 100 |
| I love English (sót "learning") | 100, 100, 0, 100 | 75 |
| I love learn English (sai "learn") | 100, 100, 63, 100 | 91 |
| I really love learning English (thừa 1 từ) | 100 ×4, trừ 2 | 98 |
| Thừa nhiều hơn 10 từ | 100 ×4, trừ tối đa 20 | 80 |
"learn" được 63 vì Levenshtein("learning","learn") = 3, độ dài lớn hơn = 8, độ giống = 1 − 3/8 = 62,5% → làm tròn 63 (dưới mức chặn 70). Ví dụ chặn 70: "world" nói thành "word" → giống 80% nhưng chỉ được 70.

### Shadowing: điểm cuối theo lần thử (điểm gốc 85, ngưỡng đạt 55)
| Lần thử (tính cả số lần nghe lại) | Điểm cuối | Kết quả |
|---|---|---|
| 1 | 85 | Đạt |
| 2 | 75 | Đạt |
| 3 | 65 | Đạt |
| 4 | 55 | Đạt |
| 5 | 45 | Chưa đạt |
Điểm gốc 100 ở lần thử thứ 11 trở đi → điểm cuối 0.

### Thời lượng ghi âm tối đa theo độ dài đoạn
| Độ dài đoạn | Tối đa ghi âm |
|---|---|
| 2 giây | 10 giây (kẹp tối thiểu) |
| 5 giây | 15 giây |
| 10 giây | 30 giây |
| 25 giây | 60 giây (kẹp tối đa) |

### XP: ví dụ chuỗi sự kiện cho một đoạn Dictation (ngưỡng 60)
| Lần nộp | Điểm | Điểm cao nhất sau đó | Có XP không |
|---|---|---|---|
| 1 | 40 | 40 | Không (chưa đạt) |
| 2 | 75 | 75 | Có (lần đầu đạt) |
| 3 | 90 | 90 | Không (đã đạt từ trước) |
| 4 | 50 | 90 | Không (điểm cao nhất không giảm) |
