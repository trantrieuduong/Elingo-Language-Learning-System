Bạn là QA tester. Kiểm thử trang ADMIN > Nội dung và học tập > BỘ TỪ
(http://localhost:5173/admin/..., đã đăng nhập sẵn bằng tài khoản admin test)
bằng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật.
KHÔNG sửa code.

## Bối cảnh
- Trang có 2 tab: "Danh sách bộ từ" và "Card mồ côi". Trong "Danh sách bộ từ" có 2 tab con
  "Hệ thống" và "Người dùng"; bộ lọc: tìm kiếm, chủ đề (Tag), trạng thái
  (Bản nháp / Lưu trữ / Đã xuất bản), phân hạng (Premium / Miễn phí), trình độ CEFR.
- Mỗi dòng có 3 icon thao tác (xem, sửa và cập nhật trạng thái) và nút
  "Tạo bộ từ hệ thống".
- Quy tắc nghiệp vụ cần kiểm chứng:
  * Card chỉ có 2 trạng thái: đang gắn (có deck + topic) hoặc mồ côi (không còn gắn).
  * Xóa topic: card của topic đó được gỡ liên kết. Xóa deck: topic bị xóa theo, card bị gỡ liên kết.
    Card mồ côi không có người học nào thì sẽ bị dọn.
  * Admin chỉ xóa nguyên bộ từ của người dùng, KHÔNG sửa/xóa topic hay card riêng lẻ của người dùng.
  * Chỉ card và cover của bộ từ HỆ THỐNG có ảnh/audio phiên âm; nội dung người dùng thì không.
  * FE gọi PUT khi cập nhật: danh sách tag/CEFR/phiên âm gửi rỗng nghĩa là xóa hết.
- Đọc ./frontend/docs/FE_ADMIN_CONVENTION.md để biết chuẩn thiết kế và i18n, dùng làm chuẩn so sánh.

## Quy tắc an toàn dữ liệu (rất quan trọng)
- Các bộ từ có sẵn (Superman, Test, Vietnamese Lunar New Year Vocabulary,
  Essential Words for the TOEFL, Essential SAT Vocabulary, ...) là dữ liệu seed:
  CHỈ ĐƯỢC XEM, KHÔNG sửa, KHÔNG xóa, KHÔNG đổi trạng thái.
- Mọi thao tác ghi (tạo/sửa/đổi trạng thái/xóa) chỉ thực hiện trên bản ghi do chính bạn tạo,
  tên bắt đầu bằng "[QA]". Với bộ từ người dùng, chỉ thao tác xóa trên bộ [QA] nếu tạo được;
  nếu không tạo được, chỉ kiểm tra UI mà không bấm xóa.
- Cuối phiên: liệt kê tất cả bản ghi [QA] đã tạo, rồi dọn dẹp qua giao diện.

## Bước 0 – Khám phá (làm trước, ghi vào qa-reports/admin/vocabulary/FEATURE_MAP.md)
Đi qua mọi màn hình và nút: danh sách, xem chi tiết (icon mắt), sửa (icon bút), icon thứ ba
(rê chuột xem tooltip, đọc aria-label; xác định chức năng), tạo mới, tab Card mồ côi,
tab con Người dùng. Ghi lại: có những màn hình/modal nào, form gồm trường gì,
có quản lý topic/card trong chi tiết bộ từ không, có phân trang/sắp xếp không.
Các bước sau chỉ test những gì thực sự tồn tại.

## Phần A – Danh sách và bộ lọc
1. Tìm kiếm: theo tên, theo mô tả, có dấu/không dấu ("tết" và "tet"), hoa/thường, khoảng trắng đầu cuối,
   ký tự đặc biệt, chuỗi như <script>alert(1)</script> (phải hiển thị nguyên văn, không thực thi),
   chuỗi rất dài, xóa ô tìm kiếm. Kiểm tra debounce (không bắn request cho mỗi phím).
2. Từng bộ lọc riêng lẻ và kết hợp nhiều bộ lọc: kết quả đúng, đếm đúng, empty state rõ ràng,
   có nút xóa bộ lọc.
3. Phân trang/sắp xếp (nếu có): số tổng, trang cuối, đổi page size, đổi bộ lọc thì về trang 1,
   F5 có giữ bộ lọc và trang không (nếu URL có query), mở link trực tiếp.
4. Đối chiếu dữ liệu từng dòng với response trong tab Network: tên, slug, mô tả, trạng thái,
   phân hạng, CEFR, tag, số chủ đề, số từ vựng. Số trong cột "Danh sách chủ đề" phải khớp
   chi tiết bộ từ khi mở ra.
5. Chuyển tab Hệ thống ↔ Người dùng ↔ Card mồ côi: dữ liệu không lẫn, bộ lọc hành xử nhất quán.
6. Ảnh cover trong bảng: lazy load, ảnh hỏng thì có fallback, tỉ lệ không méo, có alt text.

## Phần B – Tạo, sửa, đổi trạng thái (chỉ trên bản ghi [QA])
1. Tạo bộ từ hệ thống: validation từng trường (bỏ trống, chỉ khoảng trắng, quá dài, ký tự đặc biệt,
   tên có dấu → kiểm tra slug sinh ra, trùng tên), chọn 0 tag / 0 CEFR, mô tả rỗng.
2. Sau khi lưu: bản ghi xuất hiện đúng ở danh sách, dữ liệu khớp những gì đã nhập, F5 vẫn còn.
3. Sửa: mở form phải điền sẵn đúng dữ liệu; sửa từng trường; MỞ SỬA RỒI LƯU KHÔNG ĐỔI GÌ
   → tag, CEFR, ảnh, audio KHÔNG được mất (kiểm tra lỗi do PUT gửi rỗng);
   chủ động bỏ hết tag/CEFR → phải thành rỗng thật.
4. Chuyển trạng thái Bản nháp → Đã xuất bản → Lưu trữ → quay lại, và đổi Premium ↔ Miễn phí:
   mỗi bước badge và bộ lọc phải cập nhật đúng. Thử xuất bản bộ từ rỗng (0 chủ đề/0 từ vựng):
   hệ thống chặn hay cho phép, thông báo có rõ không.
5. Hành vi form: đóng khi có thay đổi chưa lưu (có cảnh báo không), phím Escape, phím Enter,
   bấm Lưu 2 lần liên tiếp (không được tạo trùng), nút Lưu bị disable khi đang gửi,
   focus quay về đúng chỗ khi đóng modal, thứ tự Tab trong form.
6. Lỗi từ server (ngắt mạng bằng network emulation "Offline", hoặc dữ liệu bị từ chối):
   thông báo hiển thị đúng và đúng ngôn ngữ, form giữ nguyên dữ liệu người dùng đã nhập.
7. Hai tab trình duyệt cùng mở một bộ [QA]: sửa ở tab A, rồi sửa tiếp ở tab B → ghi nhận hành vi
   (ghi đè hay cảnh báo xung đột). Xóa ở tab A rồi sửa/lưu ở tab B → phải có thông báo thân thiện.

## Phần C – Upload ảnh và audio
Dữ liệu mẫu nằm trong qa-reports/admin/vocabulary/sample-data/ (ảnh, audio). Liệt kê thư mục
trước khi dùng. Dùng tool upload file của Chrome DevTools MCP; nếu không upload được thì báo
lại, đừng tự suy đoán. Nếu cần file lỗi, tự tạo bằng lệnh phù hợp với OS (PowerShell hoặc bash)
và lưu vào sample-data/invalid/: file .png thực chất là text, file 0 byte, file ảnh quá lớn,
file đúng đuôi sai định dạng, tên file có dấu/khoảng trắng/ký tự đặc biệt, audio sai định dạng.

Luồng kỳ vọng: client PUT lên URL ký sẵn (staging) → gọi POST /api/v1/files/verifications
(~2 giây) → nhận URL verified → gửi trong request lưu → lưu xong ảnh nằm ở vùng upload (vĩnh viễn).
Hãy quan sát đúng chuỗi request này trong tab Network. Kiểm tra:
1. Happy path với ảnh/audio hợp lệ (đủ các định dạng có trong thư mục): xem trước hiển thị đúng,
   lưu xong, F5, ảnh/audio vẫn load, URL thuộc đúng domain media.
2. File lỗi/giả mạo: phải bị từ chối ở bước verify với thông báo rõ ràng, không cho lưu,
   không bị kẹt trạng thái "đang tải" mãi.
3. Trong lúc verify (~2 giây): có loading/progress, nút Lưu bị khóa, không thể bấm lưu khi chưa verify xong.
4. Thay ảnh, xóa ảnh, chọn ảnh rồi hủy, upload xong nhưng đóng form không lưu, upload 2 file liên tiếp nhanh,
   đổi file giữa chừng.
5. Sửa bộ từ mà không đụng đến ảnh/audio: ảnh/audio giữ nguyên sau khi lưu.
6. Ngắt mạng giữa lúc upload (network emulation): có thông báo lỗi và cho thử lại.
7. Audio player: phát/tạm dừng, thanh tiến độ, phát audio khác thì audio cũ dừng, audio lỗi 404 có thông báo,
   điều khiển được bằng bàn phím. Ảnh: phóng to/xem trước, ảnh dọc/ngang/rất lớn không làm vỡ layout.
8. Dung lượng và thời gian: ghi lại thời gian verify và tải, nêu rõ nếu >3 giây không có phản hồi.

## Phần D – Xóa và ràng buộc dữ liệu (chỉ trên bản ghi [QA])
1. Xóa bộ từ [QA] có topic và card: hộp thoại xác nhận nêu rõ hậu quả; sau khi xóa, bộ từ biến mất,
   topic biến mất theo, card không còn gắn với bộ từ nào. Kiểm tra ở tab Card mồ côi
   (card mồ côi có xuất hiện/biến mất đúng theo quy tắc không; nếu cần điều kiện mà UI không tạo
   được, ghi vào "Cần xác nhận").
2. Xóa topic trong bộ [QA] (nếu giao diện có): card của topic được gỡ liên kết đúng.
3. Tab Người dùng: xác nhận giao diện CHỈ cho xóa nguyên bộ từ, KHÔNG có nút sửa/xóa topic hay card
   riêng lẻ của người dùng, và không có upload ảnh/audio cho nội dung người dùng.
4. Hủy hộp thoại xóa: không xóa gì. Bấm xóa 2 lần liên tiếp: không lỗi, không báo sai.
5. Tab Card mồ côi: hiển thị đúng thông tin card, ảnh/audio của card, bộ lọc, empty state.

## Phần E – Đa ngôn ngữ vi/en
Lặp lại ở cả hai ngôn ngữ, gồm danh sách, form tạo/sửa, hộp thoại xác nhận, thông báo toast/lỗi,
tooltip, trạng thái rỗng. Kiểm tra: chuỗi chưa dịch, lộ key i18n, lẫn vi/en, text tiếng Anh dài bị cắt/tràn,
thông báo lỗi từ server có đổi theo ngôn ngữ không. Tag như "#Entertainment" đang hiện tiếng Anh ở
giao diện tiếng Việt: xác định đây là dữ liệu hay chuỗi i18n bị sót. Đổi ngôn ngữ khi đang mở form:
dữ liệu đã nhập không bị mất. F5: ngôn ngữ được giữ.

## Phần F – Theme sáng/tối
Lặp lại ở cả hai theme: tương phản chữ/nền (chữ mã slug màu xám nhạt, nhãn bộ lọc viết hoa, placeholder),
màu các badge trạng thái/phân hạng/CEFR/tag vẫn phân biệt được, trạng thái hover/focus/disabled của dòng và nút,
modal, dropdown, toast, vùng upload và preview, audio player. Không còn phần tử mang màu cứng của theme kia.

## Phần G – Responsive
Kích thước: 375x812, 768x1024, 1024x768, 1440x900.
1. Bảng nhiều cột (8 cột): cuộn ngang trong vùng riêng hoặc chuyển dạng thẻ; body không có thanh cuộn ngang;
   cột thao tác luôn tiếp cận được.
2. Hàng bộ lọc: xuống dòng gọn, dropdown không tràn khỏi màn hình, nút xóa bộ lọc dùng được.
3. Tab chính, tab con: không bị cắt, tab đang chọn luôn nhìn thấy.
4. Form tạo/sửa và modal: vừa màn hình mobile, cuộn được, nút Lưu/Hủy luôn với tới,
   bàn phím ảo không che nút; vùng upload dùng được bằng cảm ứng.
5. Sidebar và header ở mobile; nút "Tạo bộ từ hệ thống" không bị đẩy ra ngoài.
6. Vùng chạm các icon thao tác đủ lớn (khoảng 44px).

## Khả năng truy cập và phân quyền (nhanh)
- Icon-only buttons có aria-label/tooltip; thao tác hoàn toàn bằng bàn phím; focus nhìn thấy rõ.
- Truy cập trang bằng tài khoản người học thường hoặc khi chưa đăng nhập: phải bị chặn/chuyển hướng,
  và API admin trả 401/403 (kiểm tra trong Network). Chỉ làm bước này nếu có tài khoản người học để thử.

## Các điểm nghi vấn đã thấy ở trang danh sách (cần XÁC MINH, đừng mặc định là lỗi)
- Thứ tự badge CEFR không nhất quán: dòng Superman hiện "B1, A2", các dòng khác hiện "A1, A2".
  Xác định có sắp xếp cố định không.
- Hai cột "Chủ đề (Tag)" và "Danh sách chủ đề" cùng dùng chữ "chủ đề" cho hai khái niệm khác nhau
  (tag và topic): đánh giá mức độ gây nhầm lẫn, kiểm tra lại ở bản EN.
- Nhãn ô tìm kiếm có dấu "…" giống hệt placeholder: kiểm tra có phải copy nhầm không.
- Bộ từ "Superman" ở trạng thái Bản nháp với 2 chủ đề nhưng 0 từ vựng: kiểm tra quy tắc xuất bản.
- Icon thứ ba ở cột thao tác: chức năng là gì, có tooltip/aria-label không.

## Quy tắc báo lỗi
- Chỉ báo lỗi khi đã tái hiện được; ghi đúng các bước đã làm.
- Lỗi dữ liệu/API: ghi "UI hiển thị: X / API trả về: Y / Kỳ vọng: Z". Lỗi upload: ghi kèm chuỗi
  request quan sát được (URL, status, thời gian), đã che token/chữ ký.
- Chụp screenshot mỗi lỗi, lưu vào qa-reports/admin/vocabulary/screenshots/
  (tên: <khu-vực>-<lang>-<theme>-<viewport>.png).
- Không chắc có phải lỗi không thì ghi vào mục "Cần xác nhận".

## Chiến lược chạy
- Chạy theo thứ tự: Bước 0 → A → B → C → D, rồi E/F/G.
- E, F, G: chạy đầy đủ cho màn hình danh sách và form tạo/sửa; các màn hình khác chỉ chạy các tổ hợp đại diện:
  (vi, sáng, 1440), (en, tối, 1440), (vi, sáng, 375), (en, tối, 375), (vi, tối, 768).

## Báo cáo
Đọc template .github/ISSUE_TEMPLATE/bug_report.md. Mỗi lỗi một file riêng
qa-reports/admin/vocabulary/<slug>.md theo đúng cấu trúc template (giữ nguyên các mục,
điền bằng tiếng Việt, Screenshot dùng đường dẫn tương đối, Environment ghi OS, trình duyệt,
viewport, ngôn ngữ, theme). Mức độ ảnh hưởng: Critical/Major/Minor/Cosmetic
(mất dữ liệu, ghi sai dữ liệu, upload cho phép file giả mạo: tối thiểu Major).
Cuối cùng tạo qa-reports/admin/vocabulary/SUMMARY.md gồm: bảng test case (pass/fail) theo phần,
danh sách lỗi theo mức độ, danh sách bản ghi [QA] đã tạo/đã dọn, phần chưa kiểm tra được.
Giữ nguyên các file trong sample-data/, chỉ thêm file vào sample-data/invalid/.