Bạn là QA tester. Kiểm thử phía NGƯỜI HỌC trên môi trường **PRODUCTION**: Đấu trường từ vựng (Battle) 1v1 thời gian thực tại https://elingo.pro/battle,
gồm sảnh thi đấu, tìm trận ngẫu nhiên, phòng riêng (mã 6 ký tự), màn thi đấu (Trắc nghiệm và Tự luận gõ từ), mất kết nối / khôi phục trận / xử thua,
lịch sử trận, thống kê, chi tiết trận, và XP sau trận qua WebSocket (STOMP).
KHÔNG kiểm thử trang Admin. Dùng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật. KHÔNG sửa code.

## Bối cảnh (theo tài liệu thiết kế và code hiện tại; nếu hành vi thực tế khác, ghi "khác thiết kế / cần xác nhận")

### Route và API
- Route FE (khám phá lại ở Bước 0): `/battle` (sảnh), `/battle/play/:matchId` (màn thi đấu), `/battle/history` (lịch sử + thống kê),
  `/battle/history/:matchId` (chi tiết trận). Các route này yêu cầu đăng nhập.
- REST (context path `/api/v1`): `GET /battles/history?result=WIN|LOSE|DRAW&mode=MULTIPLE_CHOICE|TYPING&matchType=RANDOM|ROOM&page&size` (mặc định 10 dòng),
  `GET /battles/stats` → `{ totalMatches, wins, losses, draws, winRate }` (winRate là % 0..100),
  `GET /battles/{matchId}` (chỉ người tham gia xem được; người ngoài nhận `BATTLE_PARTICIPANT_NOT_FOUND`, id không có nhận `BATTLE_MATCH_NOT_FOUND`).
- Định dạng lỗi REST: `{ success:false, errors:[{ field?, code, message }] }`. Đọc `errors[0].code`.
- WebSocket STOMP: `wss://elingo.pro/api/v1/ws` (khám phá lại URL thực tế ở Bước 0), xác thực bằng header `Authorization: Bearer` trong frame CONNECT, định danh người dùng = userId.
  Client gửi lên prefix `/app`: `/app/battle/queue/join` `{mode}`, `/app/battle/queue/leave`, `/app/battle/answer` `{matchId, questionId, selectedOptionId | typedAnswer}`,
  `/app/battle/room/create` `{mode}`, `/app/battle/room/join` `{roomCode}`, `/app/battle/room/leave`, `/app/battle/rejoin` `{matchId}`, `/app/battle/active-match`.
- Server đẩy về `/user/queue/battle` dạng phong bì `{ event, data }`. Các `event`:
  `queue:joined`, `queue:left`, `queue:timeout`, `room:created`, `room:left`, `match:found`, `match:question`, `match:opponent-answered`, `match:round-result`,
  `match:finished`, `match:cancelled`, `match:opponent-disconnected`, `match:opponent-reconnected`, `match:rejoined`, `active-match`, `error`.
  Sự kiện `error` có `data = { code, message }`.
- XP đi qua kênh riêng `/user/queue/xp-event`, payload `{ "xpGained": <số> }` (không có phong bì, không kèm loại hay id trận).
- Mã lỗi battle: `BATTLE_ALREADY_PARTICIPATED`, `CANNOT_BATTLE_YOURSELF`, `BATTLE_MODE_INVALID`, `BATTLE_NOT_ENOUGH_CARDS`, `BATTLE_ROOM_NOT_FOUND`,
  `BATTLE_ROOM_FULL`, `BATTLE_ROOM_ALREADY_STARTED`, `BATTLE_MATCH_NOT_FOUND`, `BATTLE_MATCH_FINISHED`, `BATTLE_MATCH_CANCELLED`, `BATTLE_PARTICIPANT_NOT_FOUND`,
  `BATTLE_QUESTION_NOT_FOUND`, `BATTLE_QUESTION_TIMEOUT`, `BATTLE_QUESTION_ALREADY_ANSWERED`, `BATTLE_ANSWER_INVALID`, `MALFORMED_JSON`.
  Lỗi socket phải hiện ra UI bằng câu dịch (không để lộ mã thô).

### Cấu hình hiện tại (đọc lại ở Bước 0 nếu khác)
10 vòng; mỗi câu 15 giây; đếm ngược trước câu 1 là 3 giây; nghỉ giữa hai vòng 2,5 giây; hàng đợi hết hạn sau 60 giây;
thời gian chờ quay lại khi mất kết nối (grace) 15 giây; sai số mạng cho phép khi nộp đáp án 300 ms; cần ít nhất 3 câu đúng để nhận XP;
cần ít nhất 10 thẻ từ trong hệ thống để tạo trận. Một trận chơi đủ khoảng 3 + 10 × (15 + 2,5) ≈ 180 giây nếu không ai trả lời sớm.

### Luật chơi và điểm (dùng làm đáp án để đối chiếu, xem Phụ lục)
- Hai chế độ, hai hàng đợi **tách riêng** theo chế độ:
  - Trắc nghiệm (`MULTIPLE_CHOICE`): hiển thị từ tiếng Anh, 4 phương án nghĩa tiếng Việt, đúng một phương án.
  - Tự luận (`TYPING`): hiển thị nghĩa tiếng Việt, người chơi gõ từ tiếng Anh. Có gợi ý: số ký tự/độ dài từng từ (`answerPattern`) và chữ cái đầu (`firstChar`).
    Đáp án được chuẩn hóa: chữ thường, cắt khoảng trắng đầu cuối, gộp nhiều khoảng trắng thành một; so khớp tuyệt đối sau chuẩn hóa. Tối đa 100 ký tự, không được để trống.
- Điểm một vòng: **sai hoặc không trả lời = 0**; **đúng = 100 + làm tròn(50 × thời_gian_còn_lại / giới_hạn_thời_gian)** (từ 100 đến 150).
  Thời gian trả lời do **server** tính từ lúc bắt đầu vòng, không phải giờ trên máy khách.
- Vòng kết thúc sớm khi **cả hai đã trả lời**; nếu không thì kết thúc khi hết 15 giây. Sau đó có vòng nghỉ 2,5 giây rồi sang câu kế tiếp.
- Hết 10 vòng: tổng điểm cao hơn thắng; **bằng điểm = Hòa**. Hòa không có người thắng (`winnerId` rỗng).
- Mỗi người chỉ trả lời **một lần** mỗi vòng; gửi lần hai bị từ chối (`BATTLE_QUESTION_ALREADY_ANSWERED`).
- Lý do kết thúc (`match:finished.reason`): `COMPLETED` (chơi đủ vòng) hoặc `FORFEIT` (đối thủ bị xử thua do mất kết nối quá hạn).
  Lý do hủy (`match:cancelled.reason`): `BOTH_DISCONNECTED` (cả hai cùng mất kết nối) hoặc `INTERNAL_ERROR`; FE tự thêm `CONNECTION_LOST`
  (khi quay lại mà trận đã kết thúc trong lúc mất mạng).
- Phòng riêng: chủ phòng tạo phòng nhận mã 6 ký tự (chữ in hoa và số, bỏ `0 O 1 I`); khách nhập mã thì **trận bắt đầu ngay**, không có bước "Start".
  Phòng chỉ nằm trong bộ nhớ server: chủ bấm Hủy phòng hoặc ngắt kết nối thì phòng bị gỡ. Mã sai, mã đã dùng, mã của chính mình đều trả `BATTLE_ROOM_NOT_FOUND`.
  Cấu hình `room-ttl-ms` (10 phút) hiện **không được dùng**: phòng chờ không tự hết hạn. Ghi nhận như một quan sát (cần xác nhận), không coi là lỗi.
- **XP trận đấu:** chỉ trận `RANDOM`; trận `ROOM` và trận bị hủy không có XP. Người bị xử thua do FORFEIT không có XP.
  Người chơi có **≥ 3 câu đúng** thì nhận XP: thắng +30 (`BATTLE_WIN`), thua hoặc hòa +10 (`BATTLE_LOSE`). Có giới hạn theo ngày cho mỗi loại (10 lần/ngày).
  Kênh XP vẫn đẩy `xpGained` kể cả khi đã vượt giới hạn ngày: đối chiếu với tổng XP/cấp độ hiện tại của user trên UI và API profile/XP trước và sau trận, ghi nhận nếu toast hiện mà tổng XP không cộng.
- **Quy tắc "đang online":** BE coi người chơi đang online khi họ **đang subscribe** `/user/queue/battle`. Rời trang battle (Header), F5, đóng tab, mất mạng
  đều làm mất subscribe và bắt đầu đồng hồ 15 giây cho riêng người đó. **Chỉ có `rejoin` mới hủy** đồng hồ này (subscribe lại thôi thì không).
  Hết 15 giây mà chưa rejoin: nếu đối thủ cũng đang mất kết nối thì **hủy trận** (`BOTH_DISCONNECTED`), nếu không thì xử thua người đó (`FORFEIT`, đối thủ thắng).
  Hai người mất kết nối cách nhau vài giây thì trận hủy **15 giây sau người mất kết nối trước**, không phải 15 giây sau người sau.
- Quy tắc ghép hàng đợi: bấm "Tìm trận" lặp lại vẫn chỉ nằm một lần (idempotent); một người chỉ ở một hàng đợi; không ghép với chính mình;
  người đang trong một trận chưa kết thúc bấm tìm trận hoặc vào phòng sẽ nhận `BATTLE_ALREADY_PARTICIPATED`.
- Khôi phục: trang Play tự hỏi `active-match`, nếu có trận khớp thì gửi `rejoin` và nhận `match:rejoined` kèm ảnh chụp trạng thái
  (vòng, câu hỏi còn lại, điểm, đã trả lời chưa, kết quả vòng trước). Sảnh có banner "Bạn đang có trận dở — Tiếp tục" khi có trận dở.
- Giờ nghiệp vụ UTC+7.

## Tài khoản và an toàn dữ liệu (Môi trường Production: elingo.pro)
- Chỉ dùng 3 tài khoản test được cấp:
  - Tài khoản 1 (A): `phien0689@gmail.com` — Password: `VPHien@0603`
  - Tài khoản 2 (B): `vanh6730@gmail.com` — Password: `VPHien@0305`
  - Tài khoản 3 (C): `gameronline314@gmail.com` — Password: `VPHien@060305` (dùng cho kịch bản cần người thứ 3 như phòng đầy/đã bắt đầu, cô lập người dùng)
  TUYỆT ĐỐI không dùng tài khoản admin hay tài khoản người dùng thật khác. Hai người chơi PHẢI là hai tài khoản khác nhau (A = `phien0689@gmail.com`, B = `vanh6730@gmail.com`, C = `gameronline314@gmail.com`).
- Vì đang test trên **production (`https://elingo.pro`)**: được phép chơi/tạo phòng/tìm trận bằng 2 tài khoản test trên, nhưng KHÔNG spam tạo tải lớn, KHÔNG sửa dữ liệu thẻ từ vựng hay tài nguyên dùng chung.
- Che token JWT, chữ ký, mật khẩu trong mọi log, screenshot, báo cáo.
- Giới hạn đăng nhập của BE: mỗi tài khoản khoảng 5 lần và mỗi IP khoảng 10 lần trong 10 phút. Đăng nhập một lần rồi dùng lại phiên; không đăng nhập lại liên tục trong script.

## Cách tạo "người chơi thứ hai" và "người chơi thứ ba"
Battle cần nhiều phiên đăng nhập hoạt động cùng lúc. Mở các ngữ cảnh trình duyệt độc lập (Chrome DevTools MCP: `new_page` với ngữ cảnh/hồ sơ riêng hoặc cửa sổ ẩn danh riêng) để các phiên không dùng chung `localStorage`/cookie:
- Ngữ cảnh 1: Tài khoản A (`phien0689@gmail.com`)
- Ngữ cảnh 2: Tài khoản B (`vanh6730@gmail.com`)
- Ngữ cảnh 3 (khi test phòng đầy / phòng đã bắt đầu / cô lập): Tài khoản C (`gameronline314@gmail.com`)
Thao tác hoàn toàn trên giao diện trình duyệt như người dùng thật, không dùng tool/script ngoài.

## Bước 0 – Khám phá (ghi vào qa-reports/battle/FEATURE_MAP.md)
Đi qua: sảnh (chọn chế độ, tìm trận, hủy, tạo phòng, nhập mã), màn đếm ngược, màn thi đấu ở cả hai chế độ, màn kết quả,
lịch sử, chi tiết trận, banner trận dở, banner đối thủ mất kết nối, banner mất kết nối của chính mình, toast XP.
Ghi lại: route thật, request REST, URL và cách xác thực WebSocket, các `SUBSCRIBE` (destination, id), thứ tự frame của một trận hoàn chỉnh,
và các cấu hình thời gian thực tế (số vòng, 15 giây/câu, 3 giây đếm ngược, 2,5 giây nghỉ, 60 giây hàng đợi, 15 giây chờ quay lại) bằng cách đo.
Ghi rõ chỗ nào khác với mục "Bối cảnh" ở trên. Các bước sau chỉ test những gì thực sự tồn tại.
Kiểm tra dữ liệu đầu vào: hệ thống phải có ít nhất 10 thẻ từ; nếu tìm trận báo `BATTLE_NOT_ENOUGH_CARDS` thì ghi lại và dừng phần cần trận đấu.

## Công cụ quan sát WebSocket
Tab Network chỉ cho thấy handshake WebSocket, nên hãy cài hook bằng `evaluate_script` ngay sau khi trang tải
(nếu `navigate_page`/`new_page` hỗ trợ `initScript` thì dùng nó để cài TRƯỚC khi app kết nối):
bọc `window.WebSocket` để ghi mọi frame vào `window.__wsLog = [{t, dir: 'in'|'out'|'open'|'close', data}]`
(cắt data ở 2000 ký tự, che token trong frame CONNECT và trong URL). Hook chỉ bắt được socket tạo SAU khi cài,
nên cần buộc kết nối lại mà không reload trang: đăng xuất rồi đăng nhập lại trong SPA, hoặc bật network "Offline" rồi "Online".
Đọc `window.__wsLog` bằng `evaluate_script` sau mỗi bước, lưu bản đã che token vào `qa-reports/battle/ws-logs/<tên-kịch-bản>.log`.
Frame STOMP dạng văn bản (`MESSAGE`, `SEND`, `SUBSCRIBE`...), nội dung là JSON sau dòng trống.

## Đối chiếu nguồn chuẩn (ground truth)
Với mỗi trận, so khớp 3 nơi: (1) frame WebSocket, (2) response REST (lịch sử/chi tiết/thống kê/XP), (3) UI.
Điểm hiển thị phải khớp công thức trong "Luật chơi và điểm". Theo dõi console và network response lỗi (5xx/4xx bất thường) kèm `requestId` nếu có.

## Phần A – Sảnh, chọn chế độ và hàng đợi
1. Vào `/battle`: hiển thị tiêu đề, hai thẻ chế độ (Trắc nghiệm / Tự luận) với mô tả; chế độ đang chọn nhìn thấy rõ; chưa đăng nhập thì bị chặn về đăng nhập.
2. Tìm trận mỗi chế độ: bấm "Tìm trận" → trạng thái "đang tìm đối thủ…" kèm chế độ đã chọn và bộ đếm thời gian chờ chạy đúng từng giây; nút Hủy hiện.
3. Hủy: bấm Hủy → về màn chọn chế độ; frame `queue:left`; đối thủ vào sau không bị ghép với người đã hủy.
4. Ghép cặp: A và B cùng chế độ → cả hai sang màn đếm ngược gần như cùng lúc (`match:found` cho hai bên), thông tin đối thủ (tên, avatar) đúng và thứ tự "Bạn / VS / Đối thủ" đúng.
5. Hai chế độ không ghép nhau: A tìm Trắc nghiệm, B tìm Tự luận → không ghép, cả hai tiếp tục chờ.
6. Hết thời gian chờ: không có đối thủ sau khoảng 60 giây → `queue:timeout`, UI về màn chọn chế độ kèm câu dịch "không tìm thấy đối thủ…" (không phải mã thô). Chờ đủ ~60 giây trên production để xác nhận.
7. Bấm "Tìm trận" liên tiếp rất nhanh: chỉ một lượt trong hàng đợi, không lỗi, không ghép đôi hai lần. Hai tab cùng một tài khoản cùng bấm Tìm trận: không tự ghép với chính mình
   (UI báo lỗi dịch `BATTLE_ALREADY_PARTICIPATED` hoặc `CANNOT_BATTLE_YOURSELF`, không treo).
8. Đang ở hàng đợi mà đóng tab / mất mạng: người đó bị gỡ khỏi hàng đợi; người vào sau không bị ghép với "bóng ma".
9. Mất kết nối máy chủ khi ở sảnh: hiển thị thông báo "mất kết nối, đang thử lại…"; nối lại xong dùng bình thường; nút Tìm trận/Tạo phòng/Vào phòng bị khóa khi chưa kết nối.
10. Bấm Tìm trận khi đang có trận dở: bị chặn (nút khóa có dòng giải thích, hoặc lỗi `BATTLE_ALREADY_PARTICIPATED` dịch).

## Phần B – Phòng riêng
1. Tạo phòng (mỗi chế độ): hiện mã 6 ký tự dạng chữ lớn, nút Sao chép (đổi chữ "Đã sao chép" khoảng 2 giây và dán ra đúng mã), tên chế độ, nút Hủy phòng, dòng "chờ bạn bè nhập mã". Mã chỉ gồm chữ in hoa/số, không có `0 O 1 I`.
2. Vào phòng: B nhập mã đúng (gõ chữ thường vẫn được, ô tự viết hoa) → **cả hai** tự sang màn đếm ngược, chơi như bình thường; chế độ của trận đúng theo chế độ chủ phòng chọn.
3. Mã sai / mã đã dùng / mã của chính chủ phòng (nhập ở tab của A) / mã ngắn hơn 6 ký tự / rỗng: có thông báo dịch rõ ràng; mã ngắn hơn 6 ký tự không gửi lên BE (kiểm tra frame). Enter trong ô nhập cũng gửi.
4. Hủy phòng: A tạo phòng rồi Hủy → A về màn chọn chế độ; B nhập mã đó → báo phòng không tồn tại.
5. Chủ phòng F5 / đóng tab / mất mạng khi đang chờ: phòng bị gỡ (B nhập mã báo không tồn tại), A không bị kẹt ở "đang chờ phòng".
6. A đang chờ phòng rồi sang trang khác (Header) và quay lại `/battle`: không kẹt, chọn lại bình thường (có thể phòng đã bị gỡ). Tạo phòng lần hai khi còn phòng cũ: chỉ còn một mã mới hiệu lực.
7. Phòng đầy / đã bắt đầu (cần người thứ ba): C nhập mã của phòng đang chơi → lỗi dịch (`BATTLE_ROOM_ALREADY_STARTED`/`BATTLE_ROOM_FULL`/`BATTLE_ROOM_NOT_FOUND`).
8. Người đang trong hàng đợi hoặc đang có trận dở mà tạo/vào phòng: bị chặn đúng cách.
9. Trận `ROOM` kết thúc: không có XP (xem Phần G); vẫn có trong lịch sử với loại trận "Phòng riêng".
10. Quan sát: phòng chờ không tự hết hạn theo `room-ttl-ms` (ghi vào "Cần xác nhận", không phải lỗi).

## Phần C – Màn thi đấu (Trắc nghiệm)
1. Đếm ngược trước câu đầu khoảng 3 giây ("trận đấu sắp bắt đầu…"), rồi câu 1 hiện; thanh/đồng hồ thời gian chạy từ 15 giây về 0 và khớp `deadlineAt`/`serverNow` của server (không lệch quá khoảng 1 giây giữa hai bên).
2. Thanh điểm (ScoreBoard): tên/avatar hai bên, điểm hiện tại, nhãn "Vòng X/10" đúng, điểm của mình luôn ở phía "Bạn".
3. Câu hỏi: từ tiếng Anh, 4 phương án nghĩa tiếng Việt không trùng nhau, đúng một phương án đúng; thứ tự phương án có thể xáo trộn nhưng hai người chơi nhìn **cùng một bộ phương án**.
4. Chọn đáp án: bấm một phương án → phương án đó khóa/nổi bật, các nút còn lại bị khóa, hiện "đã gửi đáp án — đang chờ đối thủ…"; bấm lại không gửi lần hai (kiểm tra frame chỉ có một `/app/battle/answer`).
5. Chip đối thủ: khi đối thủ trả lời, bên mình thấy chip "Đã trả lời" (không lộ đáp án đối thủ chọn).
6. Kết thúc vòng: khi cả hai đã trả lời, vòng kết thúc ngay (không chờ hết 15 giây); khi một bên không trả lời, vòng kết thúc đúng lúc hết giờ và hiện "Hết giờ".
   Màn kết quả vòng hiển thị đáp án đúng, đúng/sai của hai bên và điểm cộng của từng người; điểm cộng khớp công thức (đáp án đúng nhanh hơn → điểm cao hơn, từ 100 đến 150).
7. Nghỉ giữa vòng khoảng 2,5 giây rồi tự sang câu kế tiếp, vòng đếm tăng đúng; câu hỏi không lặp lại trong một trận.
8. Điểm tổng sau mỗi vòng = tổng điểm các vòng trước (đối chiếu với frame `match:round-result`).
9. Trả lời sát giờ: gửi đáp án sát lúc hết giờ (trong sai số 300 ms) vẫn được tính; gửi sau hạn (đã qua 300 ms) → bị từ chối (`BATTLE_QUESTION_TIMEOUT`), UI không treo.
10. Cả hai cùng đúng: ai nhanh hơn có điểm cao hơn. Cả hai cùng sai/không trả lời: cả hai 0 điểm vòng đó.
11. Kết thúc trận (sau vòng 10): màn kết quả có Thắng / Thua / Hòa đúng theo tổng điểm (đối chiếu `winnerId`), tổng điểm hai bên, số câu đúng "Đúng X/10", nút "Chơi lại" và "Về sảnh", nút "Xem lịch sử".
12. Hòa: tạo được trận hòa (ví dụ cả hai trả lời giống hệt hoặc cùng bỏ qua toàn bộ) và hiển thị "Hòa!". Nếu khó tái hiện thì ghi "Cần xác nhận" và kiểm tra bằng frame/DB.
13. Bấm "Chơi lại": về sảnh và tìm trận mới được ngay; không còn dữ liệu trận cũ (điểm, câu hỏi cũ) lọt sang trận mới.
14. Màn kết quả của người thắng/thua rõ ràng (màu, icon, câu mô tả khác nhau); trong trận FORFEIT có dòng riêng "đối thủ đã rời trận" cho người thắng và "bạn bị xử thua…" cho người thua.

## Phần C2 – Màn thi đấu (Tự luận gõ từ)
1. Đếm ngược và khung giống Phần C. Câu hỏi hiển thị **nghĩa tiếng Việt**, ô nhập "Nhập từ vựng tiếng Anh…", nút Gửi, và gợi ý: số ký tự từng từ (ví dụ `4 - 6` cho cụm hai từ) và chữ cái đầu.
2. Gõ đúng (kể cả hoa/thường khác nhau, thừa/thiếu khoảng trắng đầu cuối hoặc nhiều khoảng trắng giữa các từ): được tính đúng sau chuẩn hóa. Gõ sai một ký tự: tính sai. Điểm đúng theo công thức (100–150).
3. Rỗng hoặc chỉ khoảng trắng: nút Gửi không gửi / hiện lỗi dịch, không tính là đã trả lời; chuỗi dài hơn 100 ký tự: bị từ chối (`BATTLE_ANSWER_INVALID`) và UI xử lý êm.
4. Ký tự đặc biệt/Unicode/HTML trong ô nhập (ví dụ `<b>`, emoji, dấu tiếng Việt): hiển thị nguyên văn, không thực thi HTML; có thể sai nhưng không crash.
5. Sau khi gửi: ô nhập khóa, nút đổi chữ "Đã gửi", không gửi được lần hai; Enter cũng gửi và cũng không gửi trùng khi giữ phím.
6. Kết quả vòng: hiển thị "Đáp án đúng" và chuỗi "Bạn gõ" của mình; nếu không gõ thì thể hiện "Hết giờ"/0 điểm.
7. Đổi tab/mất focus giữa chừng không làm mất chữ đang gõ trong cùng vòng; sang vòng mới thì ô nhập được xóa sạch.

## Phần D – Mất kết nối, khôi phục trận, xử thua
(Cần hai phiên; thời gian chờ quay lại là 15 giây. Dùng đồng hồ đo thực tế và ghi lại số giây.)
1. **F5 giữa trận** (A, trong 15 giây): tự khôi phục đúng vòng, thanh thời gian còn lại, điểm giữ nguyên, đã trả lời thì nút vẫn khóa. B thấy banner "A mất kết nối — còn Xs để quay lại" đếm ngược rồi **tự biến mất** khi A quay lại.
2. **F5 đúng lúc nghỉ giữa hai vòng**: hiện khối "Đáp án đúng …/câu tiếp theo sắp bắt đầu" rồi tự sang câu mới.
3. **Tắt mạng (DevTools Offline) ~5 giây rồi bật**: A thấy banner "đang kết nối lại"; nối lại xong tự vào lại trận (không cần bấm gì); B thấy rồi ẩn banner đối thủ. Trong lúc offline, A không gửi được đáp án và không có đáp án ảo.
4. **A đóng tab rồi chờ quá 15 giây**: B thấy kết thúc "Đối thủ đã rời trận" (thắng, `FORFEIT`); đo thời gian từ lúc A đóng tab đến khi B nhận kết quả (kỳ vọng khoảng 15 giây).
5. **A mất mạng quá 15 giây rồi nối lại**: A thấy "Trận đã kết thúc trong lúc bạn mất kết nối" kèm nút Xem lịch sử, không kẹt, không lỗi đỏ, không quay lại màn chơi cũ.
6. **Cả hai cùng đóng tab**: đo thời gian đến khi trận bị hủy. Kỳ vọng hủy khoảng 15 giây sau người đóng tab **trước** (`BOTH_DISCONNECTED`); khi hủy không ai có XP. Thử cả trường hợp A đóng, 5 giây sau B đóng (vẫn hủy ở giây 15 tính từ A) và trường hợp B đóng sau hơn 15 giây (A đã bị xử thua trước, không phải hủy).
   Mở lại sau đó: không có trận dở, UI không kẹt, sảnh dùng bình thường.
7. **A rời trang giữa trận** (bấm Header sang trang khác): hành vi mong đợi là BE vẫn coi là mất kết nối và đếm 15 giây; quay lại `/battle` trong 15 giây thấy banner "Bạn đang có trận dở — Tiếp tục"; bấm Tiếp tục → vào lại đúng trận. Ghi lại số giây trên banner.
8. **Trận dở ở sảnh khi socket đã kết nối sẵn** (đang ở trang khác, kết nối đã có): vào `/battle` thì banner trận dở vẫn hiện ngay (không phụ thuộc việc socket vừa kết nối).
9. **Không bấm Tiếp tục** khi có banner: Tìm trận / Tạo phòng / ô nhập mã / Vào phòng đều bị khóa kèm dòng giải thích; sau khi hết 15 giây banner biến mất, các nút **tự bật lại**, sảnh không tự nhảy sang màn kết quả; đối thủ thắng do `FORFEIT`; A tìm được trận mới.
10. **Đồng bộ giây đếm ngược:** so sánh số giây trên banner trận dở ở sảnh của A với số giây đối thủ B đang thấy ở banner mất kết nối. Nếu lệch quá 2 giây thì báo lỗi (nghi vấn: `active-match` không trả thời gian chờ còn lại nên FE chỉ ước lượng).
11. **Đối thủ mất kết nối nhưng quay lại kịp** (B F5 trong 15 giây): A không bị ảnh hưởng điểm, câu hỏi hiện tại không bị reset; banner biến mất.
12. **Đối thủ mất kết nối trong lúc nghỉ giữa vòng / ngay đếm ngược đầu**: trận vẫn tiến hành đúng; banner chỉ hiện ở trạng thái đang chơi hoặc kết quả vòng.
13. **Hai tab cùng một tài khoản** (A ở tab 1 đang chơi, mở `/battle/play/<id>` ở tab 2): xác định hành vi (cả hai cùng nhận event hay tab nào bị tính là rời); không gây forfeit sai, không crash, không gửi hai đáp án.
14. Rejoin lỗi: mở `/battle/play/<id>` của trận đã kết thúc hoặc id không tồn tại / không phải của mình → quay về `/battle` hoặc thông báo dịch, không lộ dữ liệu trận người khác.
15. Cuối mỗi kịch bản, mở `/battle/history` kiểm tra trận có trong lịch sử với kết quả đúng (trận bị hủy: ghi nhận có hiển thị hay không).

## Phần E – Lịch sử, thống kê, chi tiết trận
1. `/battle/history` có thẻ thống kê: Tổng trận, Thắng, Thua, Hòa, Tỉ lệ thắng (làm tròn một chữ số thập phân, % trong 0..100). Số liệu khớp `GET /battles/stats` và khớp số trận thật bạn đã chơi. Lỗi stats không chặn danh sách (ẩn thẻ thống kê).
2. Danh sách: mới nhất trước; mỗi dòng có tên đối thủ (hoặc chữ dự phòng nếu rỗng), chip chế độ, chip loại trận, tỉ số `điểm mình – điểm đối thủ`, huy hiệu Thắng/Thua/Hòa đúng màu, ngày giờ đổi theo ngôn ngữ; 10 dòng mỗi trang.
3. Bộ lọc kết quả / chế độ / loại trận: mỗi nhóm chọn một giá trị, kết hợp nhiều nhóm được, "Tất cả" = không gửi tham số; đổi bất kỳ bộ lọc nào về trang 1; lọc ra rỗng hiện trạng thái "không có trận khớp bộ lọc" có nút xóa bộ lọc; chưa có trận nào thì hiện "chưa có trận nào".
4. Phân trang: có hơn 10 trận thì chuyển trang đúng dữ liệu, cuộn lên đầu, nút ở trang đầu/cuối đúng. Cần tạo đủ trận hoặc dùng tài khoản đã có nhiều trận; nếu không đủ thì ghi "Cần xác nhận".
5. Trạng thái: loading; lỗi tải (tắt mạng/BE) hiện thông báo dịch và nút "Thử lại" hoạt động; nút "Quay lại sảnh".
6. Bấm một dòng → `/battle/history/<id>`: tóm tắt hai người chơi, điểm, huy hiệu của mình, chế độ, loại trận, thời gian kết thúc, số câu đúng; danh sách từng vòng: từ, đáp án đúng, cột **Bạn / Đối thủ** với đáp án đã chọn (Trắc nghiệm hiện **nội dung** phương án; Tự luận hiện chuỗi đã gõ), nhãn đúng/sai có icon (không chỉ dựa vào màu), thời gian trả lời (giây, một chữ số thập phân), điểm từng vòng; "Không trả lời" khi bỏ qua. Điểm và đáp án khớp những gì đã xảy ra trong trận.
7. Phân quyền: mở chi tiết của trận không phải của mình (đổi id trên URL) → thông báo lỗi dịch (`BATTLE_PARTICIPANT_NOT_FOUND`), không lộ dữ liệu; id không tồn tại (`BATTLE_MATCH_NOT_FOUND`); id không phải số / quá lớn → trang không crash. Gọi API không có token → 401/403.
8. Mở `/battle/history` khi A đang tìm trận ở tab khác: A ở tab kia **không** bị ảnh hưởng; trang lịch sử không tạo thêm kết nối battle hay subscribe `/user/queue/battle`.
9. Trận bị hủy/FORFEIT: đối chiếu cách thể hiện trong lịch sử và thống kê (FORFEIT tính thắng/thua đúng; thua không âm).

## Phần F – XP, toast và nhất quán
1. Trận `RANDOM`, một người có ≥ 3 câu đúng và thắng → toast "+30 XP" (khoảng 3 giây) và ở màn kết quả hiện dòng "+30 XP" thay cho ghi chú tĩnh "Cần ít nhất 3 câu đúng để nhận XP"; người thua có đủ 3 câu đúng nhận "+10 XP"; hòa cả hai nhận +10 nếu đủ 3 câu đúng.
2. Người chơi có ít hơn 3 câu đúng: **không** có toast, không có frame XP; màn kết quả vẫn hiện ghi chú tĩnh về điều kiện 3 câu đúng.
3. Trận `ROOM`, người bị xử thua `FORFEIT`, trận bị hủy: không toast, không dòng XP, không frame XP.
4. Thứ tự: `match:finished` đến trước, frame `xp-event` đến sau; toast xuất hiện khoảng ngay sau màn kết quả. Giá trị trong frame = toast = dòng ở màn kết quả = thay đổi tổng XP trên UI/API profile trước và sau trận. Báo cáo giá trị thật.
5. Giới hạn theo ngày: nếu đạt đủ số lần nhận XP trong ngày (thắng 10 lần, thua 10 lần), kiểm tra trận kế tiếp xem toast có hiện không và tổng XP thực tế có cộng không; ghi nhận mọi chênh lệch (toast hiện nhưng không cộng thật là lỗi cần báo). Nếu chưa đủ lượt trong ngày thì ghi "Cần xác nhận".
6. Toast toàn cục: hiện khi làm việc có XP ở module khác (ví dụ hoàn thành đoạn Dictation) và không lỗi console; đúng "+N XP", có `aria-live`, tự tắt, không che nút thao tác.
   Hai XP tới liền nhau: ghi nhận thực tế (xếp hàng hay cái sau đè cái trước); thiết kế mong muốn là xếp hàng hiện lần lượt.
7. Dòng XP ở màn kết quả được gán theo thời gian (kênh XP không kèm id trận). Thử: trong lúc màn kết quả của A đang hiển thị, A (ở tab khác cùng tài khoản) hoàn thành một việc có XP khác và kiểm tra dòng XP có hiện sai giá trị không; ghi nhận hành vi (đây là giới hạn đã biết).
8. Hai tab cùng một tài khoản: cả hai nhận `xp-event`, XP server chỉ cộng một lần.
9. Giá trị live bằng giá trị sau F5: tổng XP/cấp độ/streak sau F5 khớp những gì thấy lúc chơi; lên cấp (nếu có) hiển thị đúng.

## Phần G – WebSocket, hợp đồng STOMP và cô lập
G1. Kết nối và đăng ký
 - Ghi lại URL, cách xác thực (mong đợi header CONNECT; nếu token nằm trong URL thì ghi nhận là rủi ro rò rỉ qua log), CONNECT/CONNECTED, heartbeat, SUBSCRIBE.
 - Mỗi tab chỉ có ĐÚNG 1 kết nối đang mở; `/user/queue/xp-event` được SUBSCRIBE đúng một lần cho cả ứng dụng và còn sau khi vào/rời `/battle`;
   `/user/queue/battle` chỉ được SUBSCRIBE khi ở trang battle và hủy khi rời. Điều hướng qua lại, đăng xuất/đăng nhập nhiều lần không tạo thêm kết nối hay đăng ký trùng.
 - Chưa đăng nhập: không có kết nối; đăng xuất: kết nối đóng.
G2. Hợp đồng (dùng `battle-sim`/`battle-cli` hoặc client STOMP tự viết; mỗi lỗi phải nhận `error` `{code,message}` và phiên vẫn dùng tiếp được, không bị ngắt):
 - `queue/join` thiếu hoặc sai `mode` → `BATTLE_MODE_INVALID`; body không phải JSON hoặc JSON hỏng → `MALFORMED_JSON`.
 - `answer`: `matchId` không tồn tại → `BATTLE_MATCH_NOT_FOUND`; `questionId` không phải câu hiện tại → `BATTLE_QUESTION_NOT_FOUND`; trả lời hai lần → `BATTLE_QUESTION_ALREADY_ANSWERED`;
   trả lời sau hạn → `BATTLE_QUESTION_TIMEOUT`; phương án không thuộc câu hỏi / `typedAnswer` rỗng hoặc quá 100 ký tự → `BATTLE_ANSWER_INVALID`;
   gửi đáp án của trận mà mình không tham gia → từ chối, không ảnh hưởng trận đó; gửi vào trận đã kết thúc → `BATTLE_MATCH_FINISHED`.
 - `room/join` mã rỗng / sai → `BATTLE_ROOM_NOT_FOUND`; `rejoin` với trận không phải của mình → từ chối (không nhận `match:rejoined`, không lộ dữ liệu).
 - Gửi `leave` khi không ở hàng đợi/phòng: bỏ qua êm, không lỗi.
 - Gửi tới destination không tồn tại: không làm sập phiên.
G3. Cô lập người dùng (3 phiên nếu có: A, B, quan sát viên C hoặc ngữ cảnh khác)
 - Chỉ A và B nhận frame của trận của họ; frame của C không chứa dữ liệu trận A–B. Đăng xuất A rồi đăng nhập C trên cùng tab: C không nhận sự kiện của A.
 - `match:question` chỉ gửi cho hai người trong trận; kiểm tra frame không chứa đáp án đúng trước khi vòng kết thúc (`correctAnswer` chỉ xuất hiện trong `match:round-result`).
 - Quan sát (không khai thác): thử SUBSCRIBE vào destination không thuộc `/user/queue/**` hoặc đích của người khác bằng STOMP tùy chỉnh; ghi nhận có bị từ chối không
   (hiện BE chưa kiểm tra SUBSCRIBE; ghi vào "Cần xác nhận" nếu nhận được dữ liệu không phải của mình).
G4. Độ bền kết nối
 - Network "Offline" rồi "Online" ở sảnh và trong trận: client tự kết nối lại, đăng ký lại đúng một lần, không đăng ký trùng; trận đang chơi được khôi phục như Phần D.
 - Đăng xuất giữa trận: kết nối đóng, trận bị tính mất kết nối đúng quy tắc 15 giây, không crash.

## Phần H – Đa ngôn ngữ vi/en
Kiểm tra toàn bộ luồng: sảnh, hàng đợi, phòng riêng, đếm ngược, thi đấu (cả hai chế độ), kết quả vòng, kết quả trận (thắng/thua/hòa/xử thua/hủy), banner mất kết nối,
banner trận dở, lịch sử, chi tiết, thông báo lỗi, toast XP. Đổi ngôn ngữ giữa chừng (ở sảnh, trong trận, ở màn kết quả) không làm mất dữ liệu trận, không đổi đồng hồ.
Gây từng lỗi trong Phần G2 để xem thông báo hiển thị bằng cả hai ngôn ngữ. Tìm chuỗi chưa dịch, lộ key (`battle.xxx`, `api:error.xxx`), mã lỗi thô (ví dụ `BATTLE_ROOM_NOT_FOUND`), lẫn ngôn ngữ, text dài bị cắt.

## Phần I – Theme sáng/tối, Responsive & Accessibility
- Theme sáng/tối: độ tương phản của thẻ chọn chế độ, thanh thời gian, phương án trả lời (bình thường/đã chọn/đúng/sai/khóa), ô nhập gõ từ, chip "Đã trả lời", banner mất kết nối, banner trận dở, màn kết quả thắng/thua/hòa, huy hiệu lịch sử, thẻ thống kê. F5 giữ theme.
- Responsive: `375x812`, `768x1024`, `1440x900`: sảnh, thẻ chế độ, mã phòng và nút Sao chép, màn thi đấu (4 phương án, ô nhập, bàn phím ảo che ô nhập không?), bảng điểm, màn kết quả, lịch sử và bộ lọc, chi tiết trận; không tràn ngang; nút đủ lớn để bấm.
- Accessibility: điều hướng bàn phím (Tab/Enter/Escape, chọn phương án bằng phím), focus visible, `aria-live` cho đếm ngược/banner/toast/kết quả vòng, `aria-label` cho các nút icon, `role="status"` của banner mất kết nối;
  thông tin đúng/sai không chỉ truyền đạt bằng màu; thời gian còn lại được đọc được bởi trình đọc màn hình.

## Phần J – Độ ổn định và dọn dẹp
1. Chơi liên tiếp nhiều trận không cần F5: không rò timer/interval (đồng hồ không chạy trùng, không tăng tốc), không rò subscribe (frame không bị nhân đôi), bộ nhớ không tăng bất thường.
2. Mở console: không lỗi đỏ, không cảnh báo React (key, setState sau unmount) trong các luồng chính; không còn `console.log` gỡ lỗi.
3. Rời trang bằng nút Back trình duyệt giữa trận và hàng đợi: hành vi giống rời trang bằng Header (Phần D mục 7), không treo ở trạng thái "đang tìm" ma.
4. Thao tác rất nhanh (bấm Tìm trận/Hủy/Tìm trận liên tục, chọn đáp án ngay khi vòng chuyển): không lỗi, không trạng thái kẹt.

## Quy tắc báo cáo
- Chỉ báo lỗi khi đã tái hiện được; ghi rõ các bước tái hiện, kết quả thực tế vs kỳ vọng, mức độ (Cao/Trung bình/Thấp), `requestId`/`matchId` nếu có và đoạn frame WebSocket liên quan (đã che token).
- Với lỗi điểm số: ghi đủ đầu vào (thời gian trả lời, đúng/sai, giới hạn thời gian), điểm kỳ vọng theo công thức và điểm thực tế.
- Với lỗi về thời gian (15 giây, 60 giây, 2,5 giây): ghi số đo thực tế và cách đo.
- Lưu báo cáo từng vấn đề vào `qa-reports/battle/<ten-loi>.md` và tổng hợp vào `qa-reports/battle/SUMMARY.md`
  (bảng: mã, khu vực, mô tả, mức độ, trạng thái; kèm số ca đã chạy/đạt/lỗi/chưa test được theo từng Phần).
- Chụp screenshot (che thông tin nhạy cảm) vào `qa-reports/battle/screenshots/` (tên: `<khu-vực>-<kịch-bản>-<lang>-<theme>-<viewport>.png`).
- Không chắc hoặc không làm được (ví dụ cần người thứ ba, cần ghi DB để tạo thiếu thẻ từ, cần chờ qua nửa đêm, cần quá nhiều trận để thấy phân trang) thì ghi vào mục "Cần xác nhận", không bỏ qua im lặng.

## Phụ lục – Đáp án để đối chiếu

### Điểm một vòng (giới hạn 15 000 ms)
| Tình huống | Thời gian trả lời | Điểm vòng |
|---|---|---|
| Đúng, trả lời ngay | 0 ms | 100 + 50 = 150 |
| Đúng, trả lời giữa chừng | 7 500 ms | 100 + 25 = 125 |
| Đúng, trả lời gần hết giờ | 14 000 ms | 100 + round(50 × 1000/15000) = 100 + 3 = 103 |
| Đúng, trả lời sát giờ (trong 300 ms sai số) | 15 000 ms | 100 + 0 = 100 |
| Sai | bất kỳ | 0 |
| Không trả lời | — | 0 (thời gian ghi nhận là 15 000 ms) |

### Ví dụ tổng trận (10 vòng)
| Người chơi | Số câu đúng | Tổng điểm (ví dụ) | Kết quả |
|---|---|---|---|
| A | 7 | 7 × 130 = 910 | A thắng nếu B thấp hơn |
| B | 6 | 6 × 120 = 720 | B thua |
Cùng tổng điểm → Hòa (không có người thắng).

### XP
| Loại trận | Điều kiện | XP |
|---|---|---|
| RANDOM, thắng | ≥ 3 câu đúng | +30 (`BATTLE_WIN`) |
| RANDOM, thua | ≥ 3 câu đúng | +10 (`BATTLE_LOSE`) |
| RANDOM, hòa | ≥ 3 câu đúng, mỗi người | +10 (`BATTLE_LOSE`) |
| RANDOM, < 3 câu đúng | — | 0 |
| RANDOM, bị xử thua (FORFEIT) | — | 0 cho người bị xử thua; người thắng nhận nếu đủ ≥ 3 câu đúng |
| ROOM hoặc trận bị hủy | — | 0 |

### Bảng thời gian mong đợi (kiểm tra bằng đồng hồ thực tế)
| Sự kiện | Giá trị mong đợi |
|---|---|
| Đếm ngược trước câu 1 | ≈ 3 giây |
| Thời gian mỗi câu | 15 giây |
| Nghỉ giữa hai vòng | ≈ 2,5 giây |
| Hàng đợi hết hạn | 60 giây |
| Mất kết nối đến lúc xử thua / hủy | 15 giây tính từ lúc người đó mất kết nối (hủy tính từ người mất kết nối trước) |
| Toast XP | ≈ 3 giây |
