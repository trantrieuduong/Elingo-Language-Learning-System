---
name: ui-screen-annotator
description: >-
  Truy cập trang web, chèn lớp đánh số đỏ (DOM overlay) trực tiếp lên các phần tử
  tương tác, chụp ảnh màn hình và xuất bảng mô tả 3 cột (STT, Loại, Ý nghĩa) phục vụ
  báo cáo. Dùng khi người dùng yêu cầu "đánh số giao diện", "chụp màn hình làm báo cáo",
  "mô tả đối tượng màn hình", hoặc muốn xuất tài liệu UI kèm ảnh có số thứ tự.
---

# UI Screen Annotator

Quy trình chụp màn hình giao diện web, chèn lớp đánh số đỏ (DOM overlay) trực tiếp lên các phần tử tương tác và xuất bảng báo cáo chuẩn gồm 3 cột `STT`, `Loại`, `Ý nghĩa`.

Xem ví dụ chuẩn tại:
- Ảnh mẫu: [admin-dashboard.png](./references/admin-dashboard.png)
- Bảng mô tả mẫu: [admin-dashboard.md](./references/admin-dashboard.md)

## Quy trình thực hiện

### 1. Xác định phạm vi trước khi thao tác
- Xác định URL và tên màn hình cần chụp.
- Xác định phạm vi đánh số **tùy theo yêu cầu cụ thể của người dùng**:
  - **Toàn bộ màn hình** (`sidebar` + `header` + `main`): phù hợp cho màn hình tổng quan đầu tiên hoặc khi cần giới thiệu đầy đủ khung điều hướng.
  - **Chỉ vùng nội dung chính** (`main`): phù hợp cho các trang con trong báo cáo để tránh lặp lại thanh menu/header ở mọi hình.
  - **Nhóm phần tử chỉ định** (vd: chỉ bộ lọc, bảng dữ liệu, hoặc biểu mẫu).
- Nếu người dùng chưa nêu rõ phạm vi, có thể chọn phạm vi hợp lý nhất cho ngữ cảnh (ưu tiên `main` cho các trang con lặp khung layout, hoặc toàn màn hình cho trang tổng quan) và ghi chú rõ trong phản hồi.

### 2. Truy cập trang bằng `browser` subagent
Giao nhiệm vụ cho `browser` subagent với các yêu cầu sau:
1. Mở đúng URL yêu cầu và chờ dữ liệu/biểu đồ tải xong hoàn toàn.
2. Nếu bị chuyển hướng sang trang đăng nhập hoặc gặp CAPTCHA/xác thực, **dừng lại ngay** và báo người dùng (tuyệt đối không đoán mật khẩu hay tìm cách vượt bảo vệ).
3. Đặt kích thước viewport rộng dễ nhìn (khuyến nghị `1440x900`).
4. **An toàn dữ liệu:** Không bấm xóa, sửa hoặc gửi biểu mẫu làm thay đổi dữ liệu thật trên hệ thống.

### 3. Chèn DOM overlay đánh số đỏ
Chạy JavaScript trên trang qua DevTools với các nguyên tắc:
- Tạo container lớp phủ riêng:
  - `id="__report_number_overlay__"`
  - `position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;`
- Quét các phần tử tương tác theo phạm vi đã chọn: `a`, `button`, `input`, `select`, `textarea`, `[role="button"]`, `[role="tab"]`, `[role="combobox"]`.
- Lọc bỏ phần tử ẩn (`display: none`, `visibility: hidden`, `opacity: 0`, `width < 12` hoặc `height < 12`, nằm ngoài viewport hoặc bị che).
- Tránh đánh số trùng lặp: nếu một thẻ `a` hoặc `button` bọc icon/span bên trong thì chỉ lấy phần tử tương tác ngoài cùng.
- Kiểu hiển thị chuẩn (đồng nhất với ảnh mẫu):
  - Khung viền quanh phần tử: `border: 2px solid rgba(220, 38, 38, 0.85); border-radius: 6px;`
  - Badge số thứ tự: vòng tròn đỏ `background: #dc2626; color: #fff; font-weight: 700; font-size: 13px; width: 22px; height: 22px; border-radius: 9999px; border: 2px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center;`
  - Vị trí badge: căn **bên ngoài/giữa phía trên** phần tử (hoặc **bên trái** đối với mục trong `sidebar`) để không chồng lấp nhau và không che mất chữ trên nút/ô nhập.
- Thứ tự đánh số: từ trên xuống dưới, từ trái sang phải (nếu lấy toàn bộ thì gom nhóm theo `sidebar` -> `header` -> `main`).

### 4. Chụp màn hình và trích xuất metadata
1. Chụp ảnh màn hình PNG sau khi đã gắn overlay.
2. Kiểm tra lại ảnh chụp bằng `read_file`:
   - Các số có rõ ràng, không đè chữ, không chồng lấp nhau hay không?
   - Nếu có điểm nào bị che chữ hoặc lệch vị trí, chỉnh lại vị trí badge rồi chụp lại.
3. Thu thập mảng JSON metadata cho từng phần tử gồm:
   - `stt` (số nguyên bắt đầu từ `1`)
   - `tag` (viết dạng `<button>`, `<a>`, `<input>`, `<select>`, `<textarea>`, ...)
   - `text` (text hiển thị ngắn gọn)
   - `placeholder` / `ariaLabel` / `title`
   - `href` (nếu là thẻ `<a>`)
   - `section` (`sidebar`, `header`, `main`)
   - `rect` (`x`, `y`, `width`, `height`)

### 5. Viết bảng mô tả 3 cột
- Nếu màn hình thuộc dự án hiện tại (vd: `frontend/` của Elingo), đối chiếu thêm component thực tế để viết cột `Ý nghĩa` sát nghiệp vụ.
- Xuất bảng Markdown đúng 3 cột cố định (không tự ý thêm cột `Biến cố` trừ khi người dùng yêu cầu):

```markdown
| STT | Loại | Ý nghĩa |
| --- | --- | --- |
| 1 | `<button>` | ... |
```

### 6. Lưu vào tài liệu dự án (khi được yêu cầu)
Chia tài liệu theo từng module dưới `docs/ui-annotations/<module>/` (ví dụ: `admin`, `auth`, `lesson`, ...):
- Lưu ảnh vào `docs/ui-annotations/<module>/images/<ten-man-hinh>.png`.
- Lưu file tài liệu Markdown vào `docs/ui-annotations/<module>/<ten-man-hinh>.md` gồm:
  - Tiêu đề màn hình
  - Thông tin tham chiếu: URL, ngày chụp, kích thước viewport, phạm vi đánh số
  - Ảnh nhúng đường dẫn tương đối (`./images/<ten-man-hinh>.png`)
  - Bảng mô tả 3 cột `STT | Loại | Ý nghĩa`

## Quy tắc trình bày
- Viết bằng tiếng Việt có dấu tự nhiên, rõ ràng, ngắn gọn.
- Không sử dụng emoji, sticker hay ký tự trang trí.
- Không bịa nội dung cho các phần tử chưa nhìn thấy rõ trên màn hình.
