Bạn là QA tester. Kiểm thử phía NGƯỜI HỌC trên môi trường **PRODUCTION**: Phòng luyện nói (Speaking) thời gian thực tại https://elingo.pro/speaking,
gồm sảnh phòng nói (danh sách phòng, tìm kiếm, lọc theo sức chứa, phân trang), tạo phòng nói, vào phòng nói (WebSocket STOMP + WebRTC audio, đồng hồ đếm thời gian, điều khiển mic, danh sách thành viên),
chat trong phòng, quyền Host (cấm/kick thành viên, quản lý danh sách bị cấm `BannedListPanel`, bỏ cấm, chuyển Host, kết thúc phòng, yêu cầu tắt mic), rời phòng & tóm tắt buổi nói (`SummaryModal`),
và lịch sử luyện nói (`SpeakingHistoryPage` + thống kê tổng thời gian/số phòng/số phiên).
KHÔNG kiểm thử trang Admin. Dùng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật. KHÔNG sửa code.

## Bối cảnh (theo code hiện tại; nếu hành vi thực tế khác, ghi "khác thiết kế / cần xác nhận")

### Route và API
- Route FE (khám phá lại ở Bước 0):
  - `/speaking` (sảnh phòng nói)
  - `/speaking/rooms/:roomCode` (phòng luyện nói)
    - **[Đính chính theo code]** Route thật trong code là `/speaking/room/:roomCode` (số ít, `roomCode` gồm 6 ký tự chữ-số). Hãy dùng route thực tế quan sát được; nếu `/speaking/rooms/...` cũng mở được hay không thì ghi lại.
  - `/speaking/history` (lịch sử luyện nói)
- REST (context path `/api/v1`):
  - `GET /speaking-rooms?page=1&size=10&keyword&maxParticipants` (danh sách phòng đang mở)
  - `GET /speaking-rooms/{roomCode}` (chi tiết phòng)
  - `GET /speaking-rooms/ice-config` (cấu hình ICE server cho WebRTC)
  - `GET /speaking-rooms/history?page=1&size=10&keyword&maxParticipants` (lịch sử phòng đã tham gia)
  - `GET /speaking-rooms/history/summary` → `{ totalSeconds, roomCount, sessionCount }`
  - `GET /speaking-rooms/{roomCode}/bans` (danh sách thành viên bị cấm — chỉ dành cho Host)
- WebSocket STOMP (`wss://elingo.pro/api/v1/ws` — xác nhận lại ở Bước 0):
  - Dùng để tạo phòng, tham gia/rời phòng, đồng bộ thành viên, chat trong phòng, tín hiệu WebRTC (offer/answer/ICE candidate), kick/ban/unban, cập nhật trạng thái mic.
  - Người dùng nhận mọi sự kiện qua MỘT kênh riêng `/user/queue/speaking`. Các sự kiện cần quan sát (tên có thể khác, ghi lại tên thật): trạng thái phòng (`room:state`), người vào/ra/mất kết nối/nối lại (`peer:joined`, `peer:left`, `peer:disconnected`, `peer:reconnected`), tín hiệu WebRTC (`signal`: `OFFER`/`ANSWER`/`ICE`/`READY`), mic (`peer:mic`, `mute:requested`), chat (`chat:message`), đổi host (`host:changed`), bị mời ra (`kicked`), phòng đóng (`room:closed`), tóm tắt (`room:left`), phòng đang tham gia của tôi (`room:active`).
- Định dạng lỗi REST: `{ success:false, errors:[{ field?, code, message }] }`. Mọi lỗi hiển thị trên UI phải là câu dịch dễ hiểu (không để lộ mã lỗi thô hoặc key i18n).

### Các thông số thiết kế đã biết (dùng làm kỳ vọng, nếu thực tế khác thì ghi lại)
- Sức chứa phòng: **2 đến 4 người** (mặc định 4). **[Đính chính]** Prompt cũ có ví dụ "2, 4, 6" – thực tế tối đa là 4.
- Form tạo phòng: **Chủ đề (tùy chọn, tối đa 255 ký tự)**, **Sức chứa (2/3/4)**, **Phòng riêng tư (bật/tắt)**. Không có trường "tên phòng" riêng. Phòng nhận **mã 6 ký tự** (chữ in hoa và số, không có `I`, `O`, `0`, `1`).
- Ô tìm kiếm: tối đa 100 ký tự. Tin nhắn chat: tối đa 500 ký tự, không lưu lịch sử.
- Phòng riêng tư: không hiện ở sảnh, chỉ vào bằng mã.
- Mỗi người chỉ ở trong **một phòng tại một thời điểm**. Đang ở phòng này mà tạo/vào phòng khác → bị chặn (`SPEAKING_ALREADY_IN_ROOM`), sảnh hiện banner "Quay lại phòng" và khóa các nút tạo/vào.
- Mất kết nối: **khách được chờ 20 giây**, **Host được chờ 5 phút** (nếu Host ở một mình thì rút còn 20 giây). Hết hạn thì bị loại khỏi phòng. Người đang xem sảnh/lịch sử (kênh vẫn đăng ký) được tính là còn online.
- Host rời khi còn người khác: hiện hộp thoại chọn **Chuyển Host rồi rời** hoặc **Kết thúc phòng**. Host hết hạn chờ khi vẫn còn người: quyền Host được chuyển; phòng không còn ai thì đóng.
- Âm thanh: WebRTC mesh P2P (2–4 người), chỉ dùng **STUN**, **không có TURN** → người ở mạng NAT đối xứng/mạng công ty có thể không nối được (ghi nhận, không tự coi là lỗi nếu chỉ xảy ra trên mạng hạn chế).
- Cặp kết nối: người có `userId` nhỏ hơn gửi OFFER. Mỗi cặp có một phiên (`sid`); bên nhận tạo lại kết nối khi có OFFER với `sid` mới và gửi `READY` khi mới vào.
- Dọn phòng: tác vụ nền mỗi **1 phút** đóng phòng còn mở nhưng không còn ai online và đã tạo trên **15 phút**; khi server khởi động lại thì đóng toàn bộ phòng đang mở.
- Chat không lưu lịch sử; người vào sau không thấy tin cũ.

### Hành vi đã biết / đã chấp nhận (ghi nhận mức "Thấp – Đã biết", không tính là lỗi mới)
1. Cùng một tài khoản mở **2 tab trong cùng một phòng**: tab này có thể đứt/nối chập chờn (sự kiện được gửi đến mọi phiên của người dùng).
2. Người ở sảnh (không bấm gì) vẫn giữ chỗ trong phòng; Host có thể mời ra.
3. Sau khi F5 hết thời gian chờ, danh sách người trong phòng có thể ngắn lại tạm thời, rồi tự đồng bộ.
4. Lịch sử không hiển thị phòng mà người dùng đang ở trong đó.
5. STUN-only: có thể không nối được âm thanh ở một số mạng.

## Tài khoản và an toàn dữ liệu (Môi trường Production: elingo.pro)
- Chỉ dùng 3 tài khoản test được cấp:
  - Tài khoản 1 (A): `phien0689@gmail.com` — Password: `VPHien@0603` (thường đóng vai Host)
  - Tài khoản 2 (B): `vanh6730@gmail.com` — Password: `VPHien@0305` (thường đóng vai Guest / người bị kick-ban)
  - Tài khoản 3 (C): `gameronline314@gmail.com` — Password: `VPHien@060305` (dùng cho kịch bản phòng đầy / nhiều người)
  TUYỆT ĐỐI không dùng tài khoản admin hay tài khoản người dùng thật khác.
- Vì đang test trên **production (`https://elingo.pro`)**:
  - Chỉ vào/tạo phòng test của chính các tài khoản QA, KHÔNG làm phiền phòng của người dùng thật đang nói chuyện.
  - Che token JWT, mật khẩu, thông tin ICE/TURN nhạy cảm trong mọi log, screenshot, báo cáo.
  - Không chạy tải lớn / spam (gửi hàng trăm tin nhắn, tạo hàng loạt phòng). Chỉ thử giới hạn tốc độ (rate-limit) ở mức vài chục thao tác nhanh, dừng ngay khi bị chặn.
  - **Dọn dẹp sau mỗi kịch bản:** cả 3 tài khoản phải rời hết phòng / kết thúc hết phòng test để không bị kẹt "đang ở trong phòng" khi chạy kịch bản kế tiếp. Cuối phiên test, xác nhận không còn phòng test nào ở sảnh.
- Giới hạn đăng nhập của BE: mỗi tài khoản khoảng 5 lần và mỗi IP khoảng 10 lần trong 10 phút. Đăng nhập một lần rồi dùng lại phiên.
- Chỉ có 3 tài khoản nên **không thể có 4 người thật** trong một phòng. Phần "phòng 4 người" đánh dấu "Cần xác nhận (thiếu tài khoản)" trừ khi có cách hợp lệ khác; không tạo thêm tài khoản mới.

## Cách tạo nhiều người dùng trong phòng
Mở các ngữ cảnh trình duyệt độc lập (Chrome DevTools MCP: `new_page` với ngữ cảnh/hồ sơ riêng hoặc cửa sổ ẩn danh riêng) để các phiên không dùng chung `localStorage`/cookie:
- Ngữ cảnh 1: Tài khoản A (`phien0689@gmail.com`)
- Ngữ cảnh 2: Tài khoản B (`vanh6730@gmail.com`)
- Ngữ cảnh 3 (khi test phòng đầy / nhiều người): Tài khoản C (`gameronline314@gmail.com`)
Thao tác hoàn toàn trên giao diện trình duyệt như người dùng thật, không dùng tool/script ngoài.
Lưu ý: nếu môi trường headless không có mic vật lý, bật cờ fake media stream của Chrome (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`) hoặc ghi nhận rõ quyền mic/audio khi kiểm tra WebRTC. `getUserMedia` chỉ hoạt động ở HTTPS/localhost; trên `https://elingo.pro` là hợp lệ.
Cách giả lập mất mạng: dùng DevTools → Network → **Offline** (hoặc `Network.emulateNetworkConditions`), và thêm một cách khác nếu Offline không làm WebSocket đứt: đóng tab, hoặc `Network.emulateNetworkConditions` rồi quan sát `wss` có đóng thật không. Ghi rõ cách đã dùng.

## Bước 0 – Khám phá (ghi vào qa-reports/speaking/FEATURE_MAP.md)
Đi qua: `/speaking`, tạo phòng, vào phòng (2 người), chat, tắt/bật mic, danh sách bị cấm, rời phòng, `/speaking/history`.
Ghi lại: route thật, URL WebSocket & các `SUBSCRIBE`/`SEND` STOMP (tên điểm đích, tên sự kiện nhận về), cấu hình ICE (`ice-config`, chỉ ghi loại STUN/TURN, che thông tin nhạy cảm), giới hạn sức chứa phòng (`maxParticipants`), giới hạn độ dài chủ đề/tin nhắn chat/từ khóa tìm kiếm, và đối chiếu với bảng "Các thông số thiết kế đã biết" ở trên (liệt kê mọi chỗ lệch).

## Phần A – Sảnh phòng nói (`/speaking`), Tìm kiếm, Lọc & Phân trang
1. Truy cập `/speaking` (chưa đăng nhập vs đã đăng nhập): xác nhận hành vi bảo vệ route. Thử cả `/speaking/history` và `/speaking/room/<mã>` khi chưa đăng nhập (đưa về đăng nhập, sau đăng nhập có quay về đúng trang không).
2. Hiển thị danh sách phòng (`RoomCard`): chủ đề, tên/avatar Host, số người hiện tại / sức chứa tối đa (ví dụ `1/4`), trạng thái phòng (còn chỗ / đã đầy), nút Tham gia. Phòng không có chủ đề hiển thị chữ thay thế hợp lý. Phòng riêng tư **không** xuất hiện ở sảnh.
3. Tìm kiếm theo từ khóa (`keyword` có debounce ~0,4 giây):
   - Nhập từ khóa khớp chủ đề → lọc đúng; xóa từ khóa → hiện lại đầy đủ.
   - Nhập từ khóa không khớp → hiển thị trạng thái rỗng (empty state) rõ ràng.
   - Gõ nhanh nhiều ký tự: chỉ gọi API sau khi dừng gõ, không hiện kết quả của từ khóa cũ (không bị "kết quả đến trễ ghi đè").
   - Ký tự đặc biệt, dấu tiếng Việt, hoa/thường, khoảng trắng đầu/cuối, chuỗi > 100 ký tự, `%`, `_`, `'`, `<script>`: không lỗi 5xx, không XSS.
4. Lọc theo sức chứa (`maxParticipants`): chọn từng mức (Tất cả, 2, 3, 4) → gọi `GET /speaking-rooms` đúng tham số; kết hợp tìm kiếm + lọc sức chứa; nút "Xóa lọc" hiện/ẩn đúng; đổi bộ lọc thì quay về trang 1.
5. Phân trang: chuyển trang nếu có > 10 phòng (nếu không đủ phòng trên production, ghi "Cần xác nhận"). Thử trang cuối, về trang đầu, đổi lọc khi đang ở trang > 1.
6. Trạng thái Loading & Lỗi mạng: mất mạng khi tải sảnh → thông báo lỗi dịch + nút Thử lại; bật mạng lại bấm Thử lại → tải được. Nút Làm mới hoạt động và bị vô hiệu trong lúc đang tải.
7. Danh sách cập nhật: A tạo phòng → B bấm Làm mới thấy phòng; phòng đóng/đầy → bấm Làm mới thì biến mất/đổi trạng thái. Bấm "Tham gia" vào phòng vừa đóng hoặc vừa đầy (danh sách đã cũ) → thông báo dịch đúng, không crash.
8. **Vào bằng mã phòng** (khối "Vào bằng mã"):
   - Mã hợp lệ (6 ký tự) → vào được. Chữ thường được tự chuyển in hoa.
   - Mã sai độ dài, có ký tự không hợp lệ (`I`, `O`, `0`, `1`, ký tự đặc biệt, khoảng trắng), để trống → báo lỗi dịch, không gửi yêu cầu.
   - Mã đúng định dạng nhưng không tồn tại → "Phòng không tồn tại" dịch rõ ràng.
   - Mã của phòng riêng tư → vào được (đây là cách duy nhất).
   - Nút Vào bị vô hiệu khi ô trống, khi đang bận, khi mất kết nối, hoặc khi đang ở phòng khác.
9. Banner trạng thái ở sảnh:
   - Mất kết nối WebSocket → banner "mất kết nối", các nút tạo/vào bị khóa; khi kết nối lại thì banner biến mất và nút mở lại.
   - Đang ở trong một phòng (dù đang xem sảnh) → banner "Quay lại phòng" + nút quay lại; tạo/vào bị khóa kèm tooltip giải thích. Banner **tự biến mất** khi phòng kết thúc / bị mời ra / hết thời gian chờ mà không cần tải lại trang.
10. Lỗi ở sảnh: các lỗi vào phòng (phòng đầy, bị cấm, phòng đã đóng, không tồn tại) hiển thị bằng thông báo (toast) tại sảnh, tự tắt, và **không** bị kẹt ở lần mở sảnh sau.

## Phần B – Tạo phòng nói (`CreateRoomModal`)
1. Mở modal Tạo phòng: kiểm tra các trường (Chủ đề tùy chọn, Sức chứa 2/3/4 – mặc định 4, công tắc Phòng riêng tư + dòng gợi ý). Đóng modal bằng nút Đóng/`Escape`/bấm nền; mở lại thì form được đặt về mặc định.
   - **[Đính chính]** Prompt cũ có "tên phòng/mô tả"; thực tế chỉ có "Chủ đề" tùy chọn. Nếu UI có thêm trường thì ghi lại.
2. Validation:
   - Chủ đề trống / chỉ nhập khoảng trắng → được phép tạo (không chủ đề) hoặc báo lỗi? Ghi nhận hành vi thật; chủ đề vượt 255 ký tự → bị chặn (`maxLength` hoặc lỗi dịch), không gửi yêu cầu sai.
   - Chủ đề có ký tự đặc biệt, emoji, HTML (`<b>`, `<script>`): lưu nguyên văn, hiển thị escape đúng ở sảnh, trong phòng, trong lịch sử.
   - Sức chứa ngoài khoảng cho phép (nếu can thiệp được) → bị từ chối hợp lệ, hiển thị lỗi dịch.
   - Bấm Tạo liên tiếp nhanh: chống double-submit, không tạo 2 phòng cùng lúc.
   - Nút Tạo bị vô hiệu khi mất kết nối / đang ở phòng khác.
3. Tạo phòng hợp lệ (A tạo phòng):
   - Tự động chuyển vào `/speaking/room/:roomCode` với vai trò Host.
   - B ở sảnh bấm làm mới (hoặc tự cập nhật) thấy phòng mới của A xuất hiện đúng thông tin (chủ đề, `1/N`).
   - Phòng riêng tư: A bật công tắc riêng tư → phòng không xuất hiện ở sảnh của B, nhưng B vào được bằng mã; trong phòng có nhãn "Riêng tư" và gợi ý chia sẻ mã.
4. Lỗi khi tạo phòng: A đang ở phòng khác → bị chặn, modal hiện lỗi dịch (không hiện lỗi đôi ở modal và toast); mất kết nối khi bấm Tạo → thông báo "mất kết nối" dịch, modal không treo ở trạng thái "đang xử lý".

## Phần C – Trong phòng nói: Tham gia, WebRTC Audio, Điều khiển & Chat
1. B tham gia phòng của A:
   - Cả hai thấy `PeerTile` của nhau (tên, avatar, nhãn Host cho A, nhãn "Bạn" cho chính mình, trạng thái mic, trạng thái kết nối: đang kết nối → đã kết nối).
   - Khi phòng chỉ có một người: hiển thị ô của mình + thẻ "đang chờ người khác" có mã phòng và nút sao chép. Khi có người thứ hai: chuyển sang lưới.
   - Tiêu đề "Người tham gia (N)" đúng số người.
   - Đồng hồ phòng (`RoomClock`) chạy đúng và đồng bộ tương đối giữa A và B; đồng hồ không nhảy về 0 khi F5.
   - Kiểm tra kết nối WebRTC (`peerManager.js`, `RemoteAudio`): không lỗi ICE/SDP nghiêm trọng trong console; nếu có mic/fake audio, kiểm tra hiệu ứng đang nói (speaking indicator) trên `SpeakingAvatar`/`PeerTile`.
2. Điều khiển phòng (`RoomControls`):
   - Bật/tắt Mic: trạng thái mic của mình đổi ngay và **đối phương nhìn thấy** icon mic tắt/bật cập nhật theo thời gian thực. Bấm tắt rồi bật liên tục nhanh: trạng thái cuối cùng đồng bộ đúng ở cả hai phía.
   - **[Đính chính]** Hiện không có nút bật/tắt Loa riêng; nếu giao diện có thì kiểm tra, nếu không có thì ghi "không áp dụng".
   - Nút Chat (có đếm tin chưa đọc), nút Rời phòng có `aria-label`/tooltip đúng.
3. Chat trong phòng (`ChatPanel`):
   - A gửi tin nhắn → B nhận ngay lập tức (và ngược lại), hiển thị đúng tên người gửi, thời gian, nội dung. Người gửi cũng thấy tin của mình.
   - Tin nhắn rỗng / chỉ khoảng trắng: không gửi. Đúng 500 ký tự: gửi được; 501 ký tự: bị chặn ở ô nhập. Tin nhắn dài / emoji / ký tự đặc biệt / thẻ HTML (`<script>`, `<b>`): escape nguyên văn, không XSS, không vỡ khung chat.
   - Cuộn tự động xuống tin nhắn mới nhất; khi đang cuộn lên đọc tin cũ mà có tin mới thì hành vi hợp lý.
   - Số tin chưa đọc tăng khi khung chat đóng và về 0 khi mở; đóng/mở khung chat không mất tin cũ trong phiên.
   - Người vào sau không thấy tin cũ (không lưu lịch sử); F5 thì tin cũ mất (ghi nhận đúng thiết kế).
   - Gửi nhanh nhiều tin liên tiếp: thứ tự đúng, không nhân đôi, nếu bị giới hạn tốc độ thì có thông báo dịch.
4. Phòng đầy (dùng 3 tài khoản A, B, C):
   - A tạo phòng sức chứa 2 người; B vào (2/2). C cố gắng vào từ sảnh, bằng mã, hoặc truy cập trực tiếp `/speaking/room/:roomCode` → bị chặn với thông báo dịch "Phòng đã đầy", không vào được phòng và **không** làm A/B bị ảnh hưởng.
   - Một người rời → C vào lại được (sau khi bấm làm mới).
5. Phòng không tồn tại / đã đóng:
   - Mở `/speaking/room/INVALID` và một mã 6 ký tự hợp lệ nhưng không tồn tại → thông báo phòng không tồn tại/đã kết thúc, có nút về sảnh, không crash, không kẹt màn hình "đang chuẩn bị".
   - Mở phòng đã đóng (từ lịch sử/đường dẫn cũ) → thông báo dịch.
6. Xin quyền micro:
   - Từ chối quyền mic → màn lỗi mic có nút "Thử lại" và "Về sảnh"; sau khi cấp lại quyền, bấm Thử lại → vào được phòng. Không có thiết bị mic → thông báo khác "không dùng được mic".
   - Cấp quyền rồi rút quyền giữa chừng (đổi thiết lập trình duyệt): ghi nhận hành vi.
   - Trong lúc đang xin quyền mic, người khác đã vào/ra: trạng thái phòng vẫn đúng sau khi vào.
7. Vào phòng bằng nhiều đường: từ thẻ phòng ở sảnh, vào bằng mã, dán trực tiếp URL phòng, từ lịch sử ("Vào lại"), từ banner "Quay lại phòng". Mọi đường đều vào đúng phòng, đúng vai trò, không hỏi lại mic nếu đã cấp.

## Phần D – Quyền Host, Cấm/Bỏ cấm (Kick/Ban) & Rời phòng
1. Phân quyền UI:
   - A (Host) thấy nút quản lý (cấm/kick thành viên, mở `BannedListPanel` có đếm số người bị cấm).
   - B (Guest) KHÔNG thấy nút cấm/kick hay `BannedListPanel`; nếu B gọi `GET /speaking-rooms/{roomCode}/bans` trực tiếp → bị từ chối (403).
   - Nút "Tắt mic người khác" chỉ hiện cho Host, chỉ trên ô người khác đã kết nối, chưa bị tắt mic và không đang mất kết nối; bấm một lần thì bị vô hiệu ~2 giây.
2. Host yêu cầu tắt mic (A bấm tắt mic B): B nhận thông báo/mic tự tắt theo thiết kế; B có thể bật lại; Host không tự yêu cầu tắt mic chính mình.
3. Host cấm thành viên (A cấm B): có hộp thoại xác nhận (Hủy thì không cấm).
   - B nhận thông báo bị cấm/kick và bị đưa ra khỏi phòng về màn "bạn đã bị mời ra"/sảnh; A thấy thông báo "đã mời X ra".
   - B cố gắng vào lại phòng đó (từ sảnh, mã, URL, lịch sử) → bị chặn với thông báo đã bị cấm khỏi phòng. Nút "Vào lại" ở lịch sử của B bị vô hiệu kèm lý do.
   - A mở `BannedListPanel` → thấy B trong danh sách bị cấm, số đếm đúng.
   - A không thể tự cấm chính mình; cấm người không còn trong phòng → lỗi dịch, không crash.
4. Host bỏ cấm (A bỏ cấm B):
   - B biến mất khỏi `BannedListPanel`, số đếm giảm.
   - B vào lại phòng của A → vào thành công như bình thường.
5. Chuyển Host: Host bấm Rời phòng khi còn người → hộp thoại `LeaveRoomDialog` liệt kê thành viên để chọn; chọn B → B thành Host (thấy nhãn Host và các nút quản lý **ngay, không cần tải lại**), A rời phòng và hiện tóm tắt. Thử: không chọn ai thì không xác nhận được; đóng hộp thoại thì ở lại; lỗi khi chuyển → hiện lỗi dịch trong hộp thoại.
6. Kết thúc phòng: Host chọn "Kết thúc phòng" → tất cả thành viên thấy màn "phòng đã đóng", phòng biến mất khỏi sảnh, banner "Quay lại phòng" của mọi người **tự biến mất**, và mọi người tạo/vào phòng khác được ngay.
7. Rời phòng (`LeaveRoomDialog` & `SummaryModal`):
   - Guest bấm Rời phòng → rời phòng ngay (hoặc có xác nhận); hiện `SummaryModal` với thời lượng đã nói, rồi về sảnh hoặc sang lịch sử bằng nút trong modal.
   - Host ở một mình bấm Rời → phòng đóng, hiện tóm tắt.
   - Host (A) rời phòng khi chỉ còn một người: ghi nhận hành vi thực tế và kiểm tra B có bị treo không.
8. Mất kết nối / F5 / đóng tab giữa phòng: xem Phần H để kiểm tra chi tiết.

## Phần E – Lịch sử luyện nói (`/speaking/history`)
1. Thẻ tổng kết (`GET /speaking-rooms/history/summary`):
   - Hiển thị Tổng thời gian nói (`totalSeconds` format đẹp), Số phòng đã tham gia (`roomCount`), Số phiên (`sessionCount`).
   - Số liệu tăng đúng sau khi hoàn thành một phiên nói ở Phần C/D (thời lượng xấp xỉ khớp với `SummaryModal`; vào lại cùng một phòng thì `sessionCount` tăng nhưng `roomCount` giữ nguyên).
2. Danh sách lịch sử (`GET /speaking-rooms/history`):
   - Gộp theo phòng, mới nhất trước; hiển thị chủ đề, mã phòng, thời điểm rời, tổng thời lượng, số lần vào (khi > 1), vai trò (Host/Guest), trạng thái phòng (đang mở/đã đóng), sức chứa.
   - Tìm kiếm theo `keyword` và lọc theo `maxParticipants` hoạt động đúng; lọc rỗng hiện empty state có nút xóa lọc; chưa có lịch sử thì hiện empty state khác.
   - Phân trang nếu > 10 dòng; đổi lọc thì về trang 1.
   - Lỗi mạng → thông báo + nút Thử lại.
3. Nút "Vào lại":
   - Phòng còn mở và được phép vào → bấm vào được, vào lại đúng phòng.
   - Phòng đã đóng → nút vô hiệu, ghi lý do "đã đóng".
   - Đã bị mời ra → nút vô hiệu, ghi lý do "bị mời ra".
   - Đang ở phòng khác → nút vô hiệu, ghi lý do "đang ở phòng khác".
   - Mất kết nối WebSocket → nút vô hiệu.
   - Sau khi B bị Host bỏ cấm, nút "Vào lại" bật lại (sau khi tải lại trang lịch sử).
4. Dữ liệu cá nhân: B không thấy lịch sử của A (đối chiếu hai tài khoản); lịch sử chỉ gồm phòng mình từng tham gia.
5. Chủ đề có ký tự đặc biệt/HTML hiển thị escape đúng; chủ đề trống hiển thị chữ thay thế.

## Phần F – Đa ngôn ngữ (vi/en), Theme, Responsive & Accessibility
- Đa ngôn ngữ `vi/en`: toàn bộ sảnh, modal tạo phòng, phòng nói, chat, bảng bị cấm, dialog rời phòng, summary, lịch sử, thông báo lỗi, màn lỗi mic, màn bị mời ra, màn phòng đóng, banner mất kết nối/quay lại phòng, nhãn trạng thái liên kết. Không lộ key i18n, không mã lỗi thô. Đổi ngôn ngữ khi đang ở trong phòng không làm đứt kết nối/âm thanh.
- Theme sáng/tối: độ tương phản của `RoomCard`, `PeerTile`, `ChatPanel`, `RoomControls`, `BannedListPanel`, `SpeakingHistoryPage`. F5 giữ theme.
- Responsive `375x812`, `768x1024`, `1440x900`: lưới `PeerTile` (1, 2, 3 người), thanh `RoomControls`, `ChatPanel` trên mobile (không che mất nút điều khiển, không tràn ngang), modal tạo phòng, hộp thoại rời phòng, `BannedListPanel`, trang lịch sử.
- Accessibility: điều hướng bàn phím (Tab đúng thứ tự, vòng focus thấy rõ), `Escape` đóng modal/panel, `aria-label` cho nút mic/rời phòng/chat/sao chép mã, công tắc riêng tư dùng `role=switch` + `aria-checked`, nhóm sức chứa dùng `radiogroup`, thông báo lỗi/banner dùng `role=alert`; có thể dùng trình đọc màn hình ở mức cơ bản.

## Phần G – Độ ổn định & Console
- Vào/ra nhiều phòng liên tiếp không F5: kiểm tra giải phóng `MediaStream` / `RTCPeerConnection` và WebSocket (không rò rỉ kết nối, không nhân đôi tin nhắn chat hay sự kiện thành viên). Chỉ báo số lượng `RTCPeerConnection` thấy trong `chrome://webrtc-internals` (hoặc cách tương đương): mỗi cặp một kết nối, về 0 sau khi rời phòng; đèn micro của trình duyệt tắt khi rời phòng.
- Console không lỗi đỏ JS, không lỗi 5xx. Không có cảnh báo React nghiêm trọng (key trùng, cập nhật state sau khi gỡ component).
- Ở lại phòng 10–15 phút (đồng hồ chạy, kết nối ổn định, không tự rớt, bộ nhớ trình duyệt không tăng bất thường).

## Phần H – Mất kết nối, F5, thời gian chờ (grace), phòng đang tham gia (QUAN TRỌNG)
Dùng đồng hồ bấm giờ; sai số ±3 giây là chấp nhận được. Mỗi kịch bản ghi lại: ai thấy gì, sau bao lâu.

**H1. F5 / tải lại trang**
1. Guest (B) F5 trong phòng → vào lại **thẳng phòng** (không bị đá về sảnh), không phải xin lại thao tác nào ngoài quyền mic (nếu đã cấp), A thấy B "đang kết nối lại" rồi trở lại bình thường, âm thanh hai chiều khôi phục.
2. Host (A) F5 trong phòng: vẫn là Host sau khi quay lại, B không bị loại, không có "đổi Host" không cần thiết, âm thanh khôi phục.
3. Phòng có 2 người: B F5 → A có biến mất khỏi danh sách của B không? (Ghi nhận: sau F5 người còn lại phải xuất hiện lại trong vài giây; nếu không hiện → lỗi Cao.)
4. F5 liên tục 3–5 lần nhanh: không nhân đôi thành viên, không kẹt "đang kết nối", không tạo nhiều `RTCPeerConnection` cho cùng một người.
5. F5 khi đang ở màn lỗi mic / đang "chuẩn bị": không treo.
6. Dán URL phòng vào tab mới (cùng tài khoản đã ở trong phòng ở tab khác): ghi nhận hành vi (xem hành vi đã biết số 1).

**H2. Rời đi rồi quay lại (SPA)**
1. B đang ở trong phòng, bấm sang trang khác trong ứng dụng (Trang chủ, Khóa học) rồi quay lại `/speaking`: banner "Quay lại phòng" hiện; bấm vào quay lại được phòng.
2. B ở sảnh nhưng không quay lại phòng: vẫn được tính là "còn trong phòng" (kênh còn đăng ký). Ghi nhận hành vi; Host vẫn mời B ra được.
3. B đóng hẳn tab (không còn đăng ký kênh): sau khoảng **20 giây** A thấy B bị loại khỏi phòng; B mở lại ứng dụng thấy không còn banner "Quay lại phòng" (ở trạng thái đã bị loại) và tạo/vào phòng khác được.
4. Quay lại phòng **trong 20 giây**: giữ nguyên chỗ, A thấy "đã kết nối lại" (không phải "vào mới").

**H3. Mất mạng (Offline)**
1. B Offline 5 giây rồi Online: UI B báo mất kết nối rồi tự nối lại, âm thanh khôi phục, không phải bấm gì.
2. B Offline **hơn 20 giây** rồi Online: B bị loại khỏi phòng sau hạn chờ; khi online lại B ghi nhận đúng hành vi (tự vào lại như thành viên mới nếu phòng còn chỗ, hoặc báo "không còn trong phòng" + nút về sảnh). Ghi lại hành vi thực tế, ghi rõ nếu B bị kẹt hoặc đang ở trạng thái hỗn hợp (UI còn trong phòng nhưng server đã loại).
3. A (Host) Offline 30–60 giây rồi Online: A **vẫn là Host** (thời gian chờ Host dài hơn, B vẫn trong phòng, có nhãn "Host đang mất kết nối" hoặc tương đương, không ai tạm quyền).
4. A (Host) Offline trong khi B ở trong phòng và **B rời phòng** → phòng còn lại một mình Host đang chờ: thời gian chờ rút ngắn còn ~20 giây; sau đó phòng đóng. Ghi lại.
5. Cả hai cùng mất mạng: sau đó cả hai online lại → trạng thái phòng khôi phục hoặc đóng hợp lý, không kẹt.
6. Mạng chập chờn (Offline/Online liên tục vài lần): không nhân đôi `PeerTile`, không nhân đôi tin nhắn, không kẹt "đang kết nối".
7. Hiển thị: ô người bị mất kết nối có huy hiệu trạng thái chờ (khác nhau cho khách và Host); banner "đang kết nối lại" ở phía người mất mạng; khi quay lại thì huy hiệu biến mất.

**H4. Phòng đang tham gia (banner, `room:active`) – đồng bộ giữa các trang**
1. Tạo/vào phòng → sảnh và lịch sử hiển thị trạng thái "đang ở phòng X" đúng (banner ở sảnh; nút "Quay lại phòng" thay vì "Vào lại" ở lịch sử cho đúng phòng đó nếu hiển thị).
2. Rời phòng bình thường → banner biến mất **ngay**, tạo/vào phòng khác được.
3. Bị mời ra / hết hạn chờ / Host kết thúc phòng → banner ở sảnh của người đó **tự biến mất không cần F5**, và các nút tạo/vào mở lại.
4. Đăng xuất rồi đăng nhập lại khi đang ở trong phòng: ghi nhận (banner có hiện lại không, quay lại phòng được không).
5. Đăng nhập cùng tài khoản ở **thiết bị/ngữ cảnh thứ hai** khi đang ở phòng: ghi nhận (xem hành vi đã biết số 1); tài khoản không bị khóa vĩnh viễn trong phòng.
6. Đăng xuất khi đang ở trong phòng: người còn lại thấy B rời phòng sau thời gian chờ, âm thanh của B dừng, WebSocket đóng.

## Phần I – WebRTC & âm thanh chuyên sâu
Dùng fake media stream để có âm thanh thật; kiểm tra bằng `chrome://webrtc-internals` hoặc công cụ tương đương trong DevTools.
1. Mỗi cặp người dùng có **đúng một** `RTCPeerConnection`; `connectionState`/`iceConnectionState` là `connected`; luồng âm thanh vào (`inbound-rtp` kind=audio) có `packetsReceived` tăng dần; cặp ứng viên đã chọn là `host` hoặc `srflx` (không có `relay` vì không có TURN).
2. Hai chiều: A nghe B và B nghe A; kiểm tra phần tử `<audio>` ẩn của mỗi peer có `srcObject` và đang phát.
3. Tắt mic của B → A không nhận âm thanh (hoặc nhận im lặng) và thấy icon mic tắt; bật lại → âm thanh trở lại mà **không phải kết nối lại**.
4. Trạng thái liên kết trên `PeerTile`: "đang kết nối" → "đã kết nối" → khi lỗi hiển thị "kết nối lỗi/thử lại" rồi tự phục hồi hoặc có hướng dẫn. Không treo vĩnh viễn ở "đang kết nối" (đo thời gian: bình thường < ~5–10 giây).
5. **Không phụ thuộc thứ tự vào phòng:** thử cả hai thứ tự — người có `userId` nhỏ vào trước, và người có `userId` lớn vào trước. Ghi `userId` mỗi tài khoản nếu thấy được. Cả hai thứ tự đều nối được.
6. **Người vào sau, người ở trước F5, người vào trước F5 rồi vào lại:** kết nối đều dựng lại đúng; không còn tín hiệu "cũ" gây hỏng kết nối (cả hai phía đều ra `connected`).
7. Tín hiệu bất thường (nếu quan sát được trong tab Network → WS): khi mới có người vào sẽ có một loạt khung tín hiệu (OFFER/ANSWER/ICE) rồi **dừng**; không được lặp vô hạn. Số khung ICE không tăng mãi.
8. Mạng khác nhau: nếu có thể, thử một người ở mạng khác (4G/hotspot) để kiểm tra NAT; ghi nhận nếu không nối được (xem hành vi đã biết số 5), không tính là lỗi nếu chỉ do thiếu TURN.
9. Đổi thiết bị mic/rút mic giữa phòng: ghi nhận hành vi (không crash; nếu mất mic thì có thông báo hợp lý hoặc ghi "cần xác nhận").
10. Chất lượng: không có tiếng vọng/hú khi hai tab cùng máy (ghi chú nếu có là do thiết bị test, không tính là lỗi).
11. Dùng `ice-config` trực tiếp: `GET /speaking-rooms/ice-config` cần đăng nhập, trả về danh sách STUN hợp lệ; chưa đăng nhập → 401.

## Phần J – Phòng nhiều người (3 người với A, B, C)
1. A tạo phòng sức chứa 3 (hoặc 4), B và C lần lượt vào: ba người đều thấy đủ ba ô; **3 cặp kết nối** (A–B, A–C, B–C) đều `connected`; mỗi người nghe được hai người còn lại.
2. Người thứ ba vào phòng không làm đứt kết nối giữa hai người trước (đối chiếu `webrtc-internals` trước/sau).
3. Một người rời giữa chừng (B rời): A và C vẫn nghe nhau; ô B biến mất; số người cập nhật.
4. Host chuyển cho một người trong ba: người được chọn thấy nút Host ngay; người còn lại thấy thông báo "X là Host mới".
5. Host rời (không chuyển, đóng tab): sau thời gian chờ của Host (5 phút — **chỉ kiểm tra ở mức rút ngắn bằng cách mô phỏng khi còn một mình, tránh chờ đủ 5 phút nếu không cần**), xác nhận quyền Host được chuyển cho một trong hai người còn lại và có thông báo.
6. Kick một trong ba: hai người còn lại vẫn kết nối bình thường.
7. Chat: tin nhắn tới cả hai người còn lại; số chưa đọc đúng ở từng người.
8. Mic: tắt mic một người → hai người kia đều thấy icon cập nhật.
9. Phòng 4 người: **không kiểm tra được thật** (chỉ có 3 tài khoản) → ghi "Cần xác nhận"; có thể kiểm tra gián tiếp bằng cách quan sát giao diện lưới 4 ô nếu thực hiện được hợp lệ.

## Phần K – Phòng riêng tư, mã phòng & liên kết
1. Phòng riêng tư không có ở sảnh của người khác, không hiện trong `GET /speaking-rooms` (kiểm tra qua tab Network).
2. Vào phòng riêng tư bằng mã đúng → vào được. Sai mã → lỗi dịch. Đoán mã ngẫu nhiên vài lần (**tối đa 5–10 lần**) → không vào được, không có thông tin rò rỉ.
3. Có thể chia sẻ mã: nút sao chép hiện "Đã chép" rồi trở lại; dán mã vào ô "Vào bằng mã" của người khác → vào được.
4. Dán trực tiếp URL phòng riêng tư cho người chưa có mã: ghi nhận (vào được hay không, theo thiết kế).
5. Mã phòng không phân biệt hoa/thường khi nhập; URL có mã chữ thường: ghi nhận.
6. Phòng đã đóng: mã không dùng lại được để vào; tạo phòng mới sinh mã mới.

## Phần L – Phân quyền, bảo mật & gọi API trực tiếp
Gọi bằng chính phiên của tài khoản test (không dùng công cụ ngoài ngoài trình duyệt, ví dụ `fetch` trong console DevTools hoặc trang Network):
1. Chưa đăng nhập: `GET /speaking-rooms`, `/speaking-rooms/history`, `/speaking-rooms/history/summary`, `/speaking-rooms/ice-config`, `/speaking-rooms/{code}/bans` → 401 với thông báo chuẩn; không rò rỉ thông tin.
2. Guest gọi `GET /speaking-rooms/{code}/bans` → 403; người không ở trong phòng gọi → 403/404 hợp lý.
3. Tham số bất thường: `page=0`, `page=-1`, `page=abc`, `size=0`, `size=1000`, `maxParticipants=1/5/abc`, `keyword` > 100 ký tự → lỗi 400 dịch hoặc được chuẩn hóa, **không** 5xx, không trả toàn bộ dữ liệu.
4. Phòng riêng tư không lộ ở `GET /speaking-rooms/{code}` cho người không phải thành viên? Ghi nhận đúng/sai so với thiết kế.
5. WebSocket (quan sát ở Network → WS, không tự dựng kết nối ngoài giao diện): khi chưa đăng nhập hoặc token hết hạn → kết nối bị từ chối/đóng hợp lý; khi token hết hạn giữa phòng → ghi nhận (tự làm mới hay đá ra, có hướng dẫn đăng nhập lại).
6. Quyền Host chỉ ở phía server: Guest không thể kick/ban/chuyển Host/kết thúc phòng ngay cả khi cố ý kích hoạt (ở mức giao diện; nếu không có cách hợp lệ để thử bằng UI thì ghi "không áp dụng").
7. Tín hiệu giả mạo: không thể gửi tín hiệu đến người không ở cùng phòng (ghi nhận nếu thử được qua giao diện; nếu không thì "không áp dụng").
8. XSS & chèn nội dung: chủ đề, tin nhắn chat, tên hiển thị chứa HTML/script/`javascript:`/`onerror=` → luôn hiển thị nguyên văn (escape), không chạy script, ở mọi nơi: thẻ phòng, header phòng, chat, thông báo, lịch sử, tóm tắt.
9. Không có thông tin nhạy cảm (JWT, mật khẩu, thông tin TURN nếu có) lộ trong URL, console log, DOM.
10. Lỗi hiển thị cho người dùng luôn là câu dịch (vi/en), không lộ stack trace, mã nội bộ, hay tên bảng.

## Phần M – Đồng thời & tình huống đặc biệt (race)
1. **Hai người cùng vào chỗ cuối:** phòng 2 người đã có A; B và C bấm Vào gần như đồng thời (dùng hai ngữ cảnh, bấm sát nhau): chỉ **một** người vào được, người còn lại nhận "Phòng đã đầy"; không có phòng 3/2.
2. Host kết thúc phòng đúng lúc B đang bấm Vào: B nhận thông báo phòng đã đóng, không kẹt.
3. Host cấm B đúng lúc B đang bấm Vào/F5: B bị chặn hoặc bị đưa ra; không để B kẹt giữa chừng.
4. Hai người cùng bấm Rời phòng (Host và Guest) cùng lúc: phòng đóng gọn, không có người "ma", tóm tắt đúng cho cả hai.
5. Host rời đúng lúc có người đang vào: người vào nhận trạng thái đúng (phòng đã chuyển Host hoặc đã đóng).
6. Tạo phòng liên tiếp nhanh bằng hai tab của cùng một tài khoản: chỉ một phòng được tạo, tab còn lại nhận "đang ở phòng khác".
7. Cùng một tài khoản vào phòng từ sảnh ở hai tab gần như đồng thời: không tạo hai thành viên trùng.
8. Bấm Rời phòng rồi bấm Vào lại ngay lập tức (trong < 2 giây): trạng thái cuối cùng nhất quán (trong phòng hoặc ở ngoài), không kẹt.
9. Bấm nút "Quay lại phòng" liên tục nhiều lần: không gửi nhiều yêu cầu vào phòng hoặc nhân đôi thành viên.

## Phần N – Giới hạn đầu vào, giới hạn tốc độ & tình huống lỗi từ máy chủ
1. Giá trị biên: chủ đề đúng 255 / 256 ký tự; chat đúng 500 / 501 ký tự; từ khóa tìm kiếm đúng 100 / 101 ký tự; sức chứa 2, 4 (và 1, 5 nếu can thiệp được) → hành vi đúng và thông báo dịch.
2. Chuỗi toàn emoji (ký tự ghép), chữ Việt có dấu tổ hợp, RTL, ký tự điều khiển: hiển thị đúng, không vỡ bố cục, số đếm ký tự nhất quán giữa UI và server.
3. Giới hạn tốc độ: gửi nhiều tin chat nhanh liên tiếp (vài chục, **không spam hàng trăm**) / bấm Vào phòng liên tục → nếu có chặn thì thông báo dịch rõ ràng và tự phục hồi sau một lúc; không bị khóa tài khoản vĩnh viễn; dừng ngay khi thấy bị chặn.
4. Máy chủ lỗi/khởi động lại (không thể chủ động gây ra trên production): nếu tình cờ gặp, ghi nhận UI báo mất kết nối và tự nối lại, người dùng không kẹt "đang ở trong phòng"; **không cố ý gây ra**.
5. Phiên hết hạn (token hết hạn) khi đang ở sảnh/lịch sử: các API trả 401 → hành vi đăng nhập lại hợp lý, không lặp vô hạn.
6. Tab ẩn lâu (nền ≥ 5 phút) rồi quay lại: kết nối WebSocket/WebRTC vẫn sống hoặc tự khôi phục; đồng hồ phòng đúng; không bị loại oan nếu tab ở nền nhưng vẫn kết nối.
7. Máy ngủ / khóa màn hình rồi mở lại: ghi nhận hành vi (có thể bị loại do quá hạn chờ — chấp nhận nếu có thông báo rõ).

## Phần O – Trải nghiệm & nhất quán giao diện
1. Các trạng thái luôn có phản hồi: đang tải (loading), rỗng (empty), lỗi (error), không bao giờ để màn hình trắng/đứng im không phản hồi; nút có trạng thái "đang xử lý" khi chờ.
2. Toast: thông báo thành công/lỗi tự tắt (khoảng vài giây), không chồng chất, không che nút điều khiển.
3. Tên hiển thị dài, tên có emoji/HTML, avatar không có ảnh → hiển thị hợp lý (chữ cái đầu), không vỡ lưới.
4. Đồng hồ, thời lượng, ngày giờ: đúng múi giờ người dùng, định dạng theo ngôn ngữ; thời lượng dưới 1 phút/trên 1 giờ hiển thị đúng.
5. Trình duyệt khác (nếu có thể): Chrome là chính; thử thêm Edge/Firefox/Safari nếu môi trường cho phép, ghi nhận lệch về WebRTC/mic.
6. Điều hướng: nút Back/Forward của trình duyệt trong các trang Speaking (sảnh ↔ phòng ↔ lịch sử) hoạt động hợp lý, **không** đưa người dùng vào lại phòng đã rời, không vòng lặp chuyển trang.
7. Cuộn trang, focus, nội dung không nhảy khi trạng thái thay đổi (ví dụ banner mất kết nối xuất hiện/biến mất).

## Quy tắc báo cáo
- Chỉ báo lỗi khi đã tái hiện được; ghi rõ các bước tái hiện, kết quả thực tế vs kỳ vọng, mức độ (Cao/Trung bình/Thấp), `roomCode`/`requestId` nếu có, thời điểm, tài khoản, ngôn ngữ/theme/viewport, bước nào là mạng/WebRTC/giao diện.
- Với lỗi liên quan thời gian (grace/offline) ghi cụ thể: thời điểm hành động, thời điểm thấy kết quả, số giây chênh.
- Phân loại các điểm trùng với mục "Hành vi đã biết / đã chấp nhận" là "Thấp – Đã biết" và không tính vào số lỗi mới, nhưng nếu thực tế **nặng hơn** mô tả (ví dụ kẹt vĩnh viễn thay vì tự hết) thì báo là lỗi mới.
- Lưu báo cáo từng vấn đề vào `qa-reports/speaking/<ten-loi>.md` và tổng hợp vào `qa-reports/speaking/SUMMARY.md`
  (bảng: mã, khu vực, mô tả, mức độ, trạng thái; kèm số ca đã chạy/đạt/lỗi/chưa test được theo từng Phần A→O).
- Chụp screenshot (che thông tin nhạy cảm) vào `qa-reports/speaking/screenshots/` (tên: `<khu-vực>-<kịch-bản>-<lang>-<theme>-<viewport>.png`).
- Trường hợp nào không test được (ví dụ thiếu mic vật lý cho audio thật, chưa đủ >10 phòng để phân trang, thiếu tài khoản thứ tư cho phòng 4 người, không gây được mất kết nối thật với server) thì ghi vào mục "Cần xác nhận", không bỏ qua im lặng.
- Cuối phiên: liệt kê (a) các phần chưa chạy và lý do, (b) danh sách mọi phòng test đã tạo và xác nhận đã dọn sạch, (c) các chỗ hành vi thực tế khác với bảng "Các thông số thiết kế đã biết".
