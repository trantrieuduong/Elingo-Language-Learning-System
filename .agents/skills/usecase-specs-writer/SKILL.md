---
name: usecase-specs-writer
description: Viết đặc tả use case (Use Case Specification) bằng tiếng Việt cho một chức năng của hệ thống, dựa trên việc đọc codebase thực tế (frontend, backend, cấu hình, template email, file i18n...) rồi mô tả ở mức tổng quan, theo luồng người dùng, đầy đủ các trường hợp ngoại lệ. Hãy dùng skill này bất cứ khi nào người dùng nhắc đến "đặc tả use case", "đặc tả chức năng", "usecase spec", "viết spec cho chức năng X", "mô tả luồng đăng ký / đăng nhập / thanh toán...", "Main Flow / Exception Flow", hoặc yêu cầu tài liệu hóa một chức năng từ code, kể cả khi họ không nói rõ tên skill.
---

# Usecase Specs Writer

Skill này giúp viết bản đặc tả use case cho một chức năng bằng cách **đọc code thật** rồi **diễn đạt lại ở mức nghiệp vụ**. Người đọc bản đặc tả là giảng viên, BA, tester, khách hàng... họ cần hiểu người dùng làm gì và hệ thống phản hồi ra sao, không cần biết code được viết thế nào. Vì vậy hai việc quan trọng nhất là: (1) nội dung phải khớp với hành vi thực tế của code, (2) không để lộ chi tiết cài đặt.

Trước khi viết, đọc `references/example-signup.md`: đây là bản mẫu chuẩn về cấu trúc, cách trình bày và văn phong. Mọi bản đặc tả sinh ra phải giống mẫu này.

## Quy trình

### 1. Xác định use case

Lấy tên chức năng từ yêu cầu của người dùng (ví dụ "đăng ký", "quên mật khẩu", "tạo bộ thẻ"). Nếu yêu cầu mơ hồ đến mức không biết phải viết chức năng nào, hoặc phạm vi có thể hiểu theo nhiều cách khác nhau (ví dụ "đăng nhập" gồm cả đăng nhập mạng xã hội), hỏi lại để xác định chính xác yêu cầu của người dùng trước khi viết đặc tả.

### 2. Khám phá codebase

Đọc đủ các phần liên quan để nắm toàn bộ hành vi, không dừng ở một lớp. Một chức năng thường trải qua nhiều nơi:

- **Giao diện (frontend)**: trang/route, form, các trường bắt buộc, kiểm tra phía client, thông báo hiển thị, điều hướng sau mỗi kết quả, trạng thái nút, file i18n/chuỗi thông báo.
- **Backend**: điểm vào của chức năng, kiểm tra dữ liệu đầu vào, quy tắc nghiệp vụ, các trạng thái của đối tượng (ví dụ tài khoản chưa xác thực), phân quyền, các trường hợp lỗi (ExceptionHandler) và thông báo trả về (dto).
- **Cấu hình và hạ tầng**: giới hạn số lần gọi (rate limit), thời gian hết hạn, số lần thử tối đa, tác vụ chạy nền, cấu hình bảo mật xác định ai được truy cập.
- **Dịch vụ nội bộ và bên ngoài**: gửi email, lưu trữ file, kiểm duyệt nội dung, thanh toán, template email, v.v. Chỉ cần biết hệ thống làm gì với chúng và khi chúng lỗi thì chuyện gì xảy ra.

Mục tiêu khi đọc là trả lời được các câu hỏi sau:

- Ai được dùng chức năng này, cần điều kiện gì trước đó?
- Người dùng thao tác những bước nào, theo thứ tự nào?
- Hệ thống kiểm tra những gì, theo thứ tự nào, và mỗi lần kiểm tra thất bại thì người dùng thấy gì, rồi đi tiếp đâu?
- Khi thành công, dữ liệu/trạng thái nào thay đổi và người dùng được chuyển đến đâu?
- Có luồng rẽ nhánh không phải lỗi không (ví dụ "gửi lại mã", "bỏ qua", "đăng nhập bằng cách khác")?
- Có giới hạn hoặc quy tắc nghiệp vụ nào (độ dài, định dạng, thời hạn, số lần, quyền)?

Khi frontend và backend cùng kiểm tra một điều kiện, mô tả một lần, từ góc nhìn người dùng. Khi thông báo lỗi người dùng thực sự nhìn thấy khác nhau giữa các lớp, ưu tiên thông báo hiển thị cuối cùng trên giao diện (thường nằm trong file i18n hoặc hàm xử lý onError).

Không bịa. Chỉ viết những gì code thực sự làm. Nếu thấy chỗ code còn thiếu hoặc không nhất quán (ví dụ backend kiểm tra nhưng frontend không hiển thị thông báo), mô tả đúng hành vi hiện có và ghi chú nhận xét đó ở phần trả lời cho người dùng, không đưa vào bản đặc tả.

### 3. Trừu tượng hóa

Chuyển những gì đã đọc sang ngôn ngữ nghiệp vụ theo các quy tắc ở mục "Mức độ chi tiết" bên dưới. Đây là bước dễ sai nhất: code có rất nhiều chi tiết, phần lớn không thuộc về bản đặc tả.

### 4. Viết đặc tả

Dùng đúng cấu trúc và văn phong ở mục "Định dạng". Sau khi viết, tự rà soát bằng checklist cuối file này.

### 5. Lưu và trả kết quả

Hiển thị toàn bộ bản đặc tả trong câu trả lời. Nếu người dùng chỉ định nơi lưu thì lưu đúng chỗ đó; nếu không, lưu thành file `.md` đặt tên theo use case tiếng anh (ví dụ `signup.md`) vào thư mục tài liệu của dự án (như `docs/usecases/specs/<module>/`). Cuối câu trả lời, ghi ngắn gọn các giả định đã đặt và các điểm bất thường phát hiện trong code (nếu có).

## Mức độ chi tiết

Giữ ở mức tổng quan, tập trung vào luồng của người dùng. Lý do: bản đặc tả phải còn đúng khi code được refactor, và phải đọc được bởi người không biết lập trình.

**Gọi chung là "Hệ thống".** Frontend, backend, các service nội bộ và dịch vụ bên ngoài (email, lưu trữ, thanh toán...) đều gọi là "hệ thống". Không viết "frontend kiểm tra", "backend trả về", "service gửi mail", "Resend gửi email". Viết "hệ thống kiểm tra", "hệ thống gửi email".

**Không đưa vào bất kỳ thành phần nào thuộc mã nguồn**, gồm:

- tên hàm, tên biến, tên class, tên bảng, tên cột, tên file, đường dẫn, tên endpoint, tên thư viện, tên framework;
- mã trạng thái HTTP, tên header, tên công nghệ cài đặt (token, hash, cache, queue...);
- tên enum hoặc giá trị trạng thái dạng code (viết "chưa xác thực" chứ không viết tên hằng số).

**Được phép và nên đưa vào** những gì người dùng hoặc nghiệp vụ nhìn thấy được:

- tên trường trên form, tên nút, tên trang, tên màn hình bằng đúng chữ hiển thị (Ngôn ngữ tiếng Việt là mặc định);
- thông báo hiển thị cho người dùng, trích nguyên văn từ giao diện (Ngôn ngữ tiếng Việt là mặc định);
- các ràng buộc nghiệp vụ có số liệu (3-15 ký tự, 6 chữ số, tối thiểu 8 ký tự, thời hạn hiệu lực...);
- trạng thái nghiệp vụ bằng ngôn ngữ tự nhiên ("chưa xác thực", "đã khóa", "chờ duyệt").

**Cách diễn đạt cơ chế kỹ thuật** theo hành vi, không theo công nghệ. Ví dụ: không viết "Redis đếm số request vượt ngưỡng trả 429", viết "Quá nhiều yêu cầu trong thời gian ngắn => hệ thống kích hoạt cơ chế giới hạn và hiển thị thông báo lỗi ...".

**Đừng đi sâu vào bên trong**: không mô tả thuật toán mã hóa, cách sinh mã, cách truy vấn, thứ tự gọi nội bộ giữa các thành phần. Một bước như "Hệ thống tạo tài khoản, tạo mã OTP và gửi đến email của tác nhân" là đủ.

**Đầy đủ các trường hợp** nghĩa là phủ hết các nhánh người dùng có thể gặp: thiếu dữ liệu, sai định dạng, trùng lặp, không đủ quyền, không tìm thấy, hết hạn, vượt giới hạn, đối tượng ở trạng thái không phù hợp, dịch vụ bên ngoài không phản hồi (nếu code có xử lý). Mỗi trường hợp là một dòng riêng. Nhưng chỉ liệt kê những trường hợp code thực sự xử lý hoặc chắc chắn xảy ra, không thêm cho đủ số lượng.

## Định dạng

Đầu ra là **một bảng markdown hai cột** (`Thành phần` | `Nội dung`) dưới tiêu đề `### Đặc tả chức năng <tên chức năng viết thường>`, đúng như mẫu. Các hàng theo thứ tự cố định:

| Thành phần | Cách viết |
| :--- | :--- |
| **Description** | Một câu bắt đầu bằng động từ "Cho phép <actor> <làm gì>". |
| **Actor(s)** | Tên tác nhân bằng tiếng Việt (ví dụ "Khách vãng lai", "Người dùng", "Quản trị viên"). Nhiều tác nhân thì ngăn cách bằng dấu phẩy. |
| **Pre-Condition(s)** | Điều kiện phải đúng trước khi bắt đầu, câu hoàn chỉnh kết thúc bằng dấu chấm. |
| **Post-Condition(s)** | Kết quả khi luồng chính thành công (trạng thái dữ liệu, thông báo/email đã gửi...), câu hoàn chỉnh. |
| **Main Flow** | Danh sách đánh số `1.`, `2.`, ... mỗi bước cách nhau bằng `<br>`, nằm trong một ô. |
| **Alternative Flow** | Các luồng rẽ nhánh không phải lỗi; nếu không có thì ghi đúng `Không có.` |
| **Exception Flow** | Các trường hợp lỗi/ngoại lệ, mỗi trường hợp cách nhau bằng `<br>`. |
| **Business Rule(s)** | Mã quy tắc nghiệp vụ, ví dụ `BR-01`; nhiều mã thì ngăn cách bằng dấu phẩy. |

### Văn phong

- Tiếng Việt, câu ngắn, thể chủ động, không dùng thuật ngữ lập trình.
- Chủ ngữ ở bước chính: người thực hiện là "Tác nhân" (trong mẫu dùng "Tác nhân" thay vì lặp lại tên actor), phía còn lại là "Hệ thống".
- Phân biệt rõ bước của tác nhân (nhập, chọn, nhấn nút) và bước của hệ thống (kiểm tra, tải, gửi, hiển thị). Nên đặt xen kẽ hợp lý. Nếu hệ thống tự thực hiện ngay sau khi tác nhân vào trang (ví dụ tự tải danh sách), vẫn ghi thành bước riêng nhưng nhớ rằng đó không phải bước tác nhân có thể "quay lại" thao tác.
- Mỗi bước chỉ một ý chính; có thể gộp những hành động liên tục của hệ thống trong một bước (ví dụ tạo tài khoản, tạo mã và gửi email).
- Bước nhập liệu liệt kê rõ các trường bắt buộc, dùng đúng tên trường trên giao diện, ngăn cách bằng dấu phẩy.
- Bước cuối của Main Flow nói rõ hệ thống chuyển người dùng đến đâu và, nếu có mô tả/lời nhắn hiển thị, trích nguyên văn trong dấu nháy cong “…”.
- Mọi thông báo hiển thị cho người dùng đặt trong dấu nháy cong “…”, đúng nguyên văn trên giao diện, kể cả dấu câu.

**Phân loại luồng:** Alternative Flow là cách khác hoặc lựa chọn tùy ý để vẫn đạt mục tiêu thành công (lọc, làm mới, chuyển trang, gửi lại mã). Exception Flow là lỗi hoặc sự cố khiến mục tiêu không thể hoàn thành như mong đợi (dữ liệu không hợp lệ, trùng lặp, không đủ quyền, hết hạn, vượt giới hạn, dịch vụ không phản hồi). Khi phân vân, tự hỏi: hệ thống có chạy đúng như thiết kế và tác nhân có đạt mục đích không? Nếu có thì là Alternative, nếu không thì là Exception.

### Luồng ngoại lệ và rẽ nhánh

Mỗi mục có dạng:

```
**<số bước><chữ cái>.** <Điều kiện xảy ra> => hệ thống <hành động/hiển thị thông báo lỗi “…”> <vị trí hiển thị>. *<Điểm quay lại hoặc kết thúc>*
```

- **Số bước + chữ cái**: số của bước trong Main Flow tại đó tình huống xảy ra, kèm chữ cái a, b, c... theo thứ tự. Ví dụ `4a`, `4b`. Các tình huống cùng một bước đánh chữ cái liên tiếp, theo thứ tự hệ thống kiểm tra.
- **Điều kiện** là mệnh đề ngắn, mô tả tình huống ("Email đã tồn tại", "Một hoặc nhiều trường thông tin để trống"), theo sau là dấu `=>`.
- **Vị trí hiển thị**: lỗi gắn với một trường thì thêm "ngay dưới trường tương ứng"; lỗi chung thì bỏ cụm này.
- **Điểm kết thúc** viết nghiêng ở cuối mục, chọn một trong ba cách sau:
  - `*Quay lại bước N.*`: chỉ dùng khi bước N là bước **tác nhân tự thao tác** (nhập liệu, chọn, nhấn nút) và tác nhân làm lại bước đó. "Quay lại" nghĩa là người dùng thao tác lại, nên nếu bước N là bước hệ thống tự thực hiện (ví dụ tự tải danh sách) thì cách viết này sai nghĩa. Khi đó trỏ tới bước tác nhân gần nhất mà họ có thể làm lại.
  - `*Tiếp tục bước N.*`: dùng khi luồng rẽ nhánh đã xong và quay về luồng chính tại bước N, thường là bước tác nhân kế tiếp. Ví dụ sau khi lọc hoặc chuyển trang, tác nhân có thể nhấn “Chi tiết” nên viết `*Tiếp tục bước 3.*`.
  - `*Use Case dừng lại.*`: dùng khi luồng kết thúc và tác nhân không còn lựa chọn nào tiếp tục trong use case. Không dùng khi màn hình có nút cho phép thử lại; khi đó nêu nút đó trong điều kiện và kết thúc bằng `*Quay lại bước N.*` với N là bước phát sinh lỗi.
- Trường hợp tên trường thay đổi theo ngữ cảnh, dùng khung như “[Tên trường thông tin] là bắt buộc” đúng như mẫu.
- Luồng thay thế (Alternative Flow) tách rõ bước của tác nhân và bước của hệ thống thành các bước tuần tự đánh số theo chữ cái (`A.1`, `A.2`...), **không** dùng dấu `=>` để gộp hành động tác nhân và phản hồi hệ thống trong cùng một bước (trừ các điều kiện rẽ nhánh nội bộ của hệ thống như trạng thái rỗng). Ví dụ: `**A.1.** Tại bước 3 của luồng chính, tác nhân nhấn nút “Gửi lại mã”.` và `**A.2.** Hệ thống gửi mã mới đến email của tác nhân. *Quay lại bước 3.*`
  - Mỗi luồng thay thế độc lập đặt một chữ cái riêng (**A. ...**, **B. ...**); không đặt hai nhánh độc lập cùng dừng hoặc quay lại dưới cùng một chữ cái.
  - Lỗi phát sinh khi đang thực hiện một luồng thay thế (ví dụ ngày bắt đầu lớn hơn ngày kết thúc khi hệ thống lọc ở bước `A.2`) vẫn là lỗi, nên viết trong Exception Flow, đánh số theo mã bước tương ứng (`A.2a`, `A.2b`) và kết thúc theo quy tắc ở trên.
  - Trạng thái rỗng (danh sách không có bản ghi nào): nếu hệ thống hoạt động đúng thiết kế và tác nhân vẫn đạt mục đích (xem, tra cứu), đây không phải lỗi, thuộc Alternative Flow. Nếu chức năng cần có dữ liệu mới làm tiếp được (ví dụ phải chọn một bản ghi để thao tác), đây là Exception Flow.

### Business Rule(s)

`docs/business-rules.md` là nơi lưu trữ các quy tắc nghiệp vụ. Nếu code có kiểm tra một quy tắc, hãy tìm mã của nó trong file này và ghi vào bản đặc tả. Nếu không tìm thấy mã tương ứng (hoặc file không tồn tại), để trống ô, không tự đặt mã mới, và nhắc người dùng ở phần trả lời để họ bổ sung vào file quy tắc nghiệp vụ.

## Checklist trước khi trả kết quả

Rà lại bản nháp theo từng mục, sửa nếu phát hiện lỗi:

1. Có từ nào thuộc mã nguồn (tên hàm, biến, class, bảng, endpoint, đường dẫn, mã HTTP, tên thư viện/công nghệ) không? Nếu có thì bỏ hoặc diễn đạt lại bằng hành vi.
2. Có chỗ nào viết "frontend", "backend", "service", tên dịch vụ ngoài chưa? Đổi thành "hệ thống".
3. Mọi thông báo trong ngoặc “…” đã đúng nguyên văn với giao diện chưa?
4. Mỗi nhánh có điểm kết thúc đúng loại và số bước khớp với Main Flow chưa? Kiểm tra: `Quay lại bước N` chỉ trỏ tới bước tác nhân thao tác; `Use Case dừng lại` không đi kèm nút thử lại; lỗi (kể cả lỗi phát sinh trong luồng thay thế) nằm ở Exception Flow, còn trạng thái rỗng và các lựa chọn tùy ý nằm ở Alternative Flow chưa?
5. Đã phủ đủ các nhánh code xử lý, nhưng không thêm tình huống code không có chưa?
6. Thứ tự các lỗi cùng một bước có khớp thứ tự hệ thống kiểm tra thực tế không?
7. Pre/Post-Condition có đúng với trạng thái thực tế của dữ liệu sau khi thành công không?
8. Độ dài hợp lý: mỗi ô gọn, không giải thích dài dòng, không lặp lại ý giữa các bước.