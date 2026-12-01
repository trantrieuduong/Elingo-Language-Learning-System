# FEATURE_MAP - Trang ADMIN > Nội dung và học tập > Bộ từ

- **URL chính**: `http://localhost:5173/admin/decks`
- **Tiêu đề trang**: Quản lý Bộ từ — Kiểm duyệt bộ từ người dùng và quản trị nội dung bộ từ hệ thống
- **Nút hành động chính**: `Tạo bộ từ hệ thống` (chỉ hiển thị ở tab `Danh sách bộ từ`, ẩn ở tab `Card mồ côi`)

## 1. Cấu trúc Tab & Điều hướng
1. **Tab chính 1: `Danh sách bộ từ`** (mặc định)
   - **Tab con 1: `Hệ thống`** (mặc định)
   - **Tab con 2: `Người dùng`**
2. **Tab chính 2: `Card mồ côi`**

## 2. Tab `Danh sách bộ từ` -> `Hệ thống`
- **Thanh tìm kiếm & Bộ lọc**:
  - Ô tìm kiếm: Nhãn `TÌM THEO TÊN BỘ TỪ HOẶC MÔ TẢ...`, placeholder `Tìm theo tên bộ từ hoặc mô tả...` (chưa có `aria-label`).
  - `CHỦ ĐỀ (TAG)`: `Tất cả chủ đề (Tag)`, `#Daily`, `#Movie`, `#Entertainment`
  - `TRẠNG THÁI`: `Tất cả trạng thái`, `Bản nháp`, `Đã xuất bản`, `Lưu trữ`
  - `PHÂN HẠNG`: `Tất cả phân hạng`, `Miễn phí`, `Premium`
  - `TRÌNH ĐỘ CEFR`: `Tất cả trình độ CEFR`, `A1`, `A2`, `B1`, `B2`, `C1`, `C2`
  - Nút xóa bộ lọc: Không hiển thị mặc định khi chưa lọc.
- **Sắp xếp**: Không có chức năng sắp xếp theo cột (`<th>` không có button/icon sort).
- **Bảng dữ liệu (8 cột)**:
  1. `TÊN BỘ TỪ`: Ảnh cover (nếu có), tên bộ từ (link tới `/admin/decks/<id>`), mã slug, mô tả ngắn.
  2. `LOẠI SỞ HỮU`: `Hệ thống`
  3. `TRẠNG THÁI`: `Bản nháp` / `Đã xuất bản` / `Lưu trữ`
  4. `PHÂN HẠNG`: `Miễn phí` / `Premium`
  5. `TRÌNH ĐỘ CEFR`: Danh sách badge CEFR hoặc `—`
  6. `CHỦ ĐỀ (TAG)`: Danh sách tag (vd: `#Entertainment`) hoặc `—`
  7. `DANH SÁCH CHỦ ĐỀ`: Số chủ đề và số từ vựng (vd: `2 chủ đề` / `0 từ vựng`)
  8. `THAO TÁC`: 3 nút icon:
     - `Xem chi tiết <Tên>` (`title="Xem chi tiết"`) -> điều hướng tới `/admin/decks/<id>`
     - `Chỉnh sửa thông tin <Tên>` (`title="Chỉnh sửa thông tin"`) -> mở modal Sửa
     - `Đổi trạng thái <Tên>` (`title="Đổi trạng thái"`) -> mở modal/menu đổi trạng thái
- **Phân trang**: `Tổng số: <N> mục • Trang <X> / <Y>`, nút `Trang trước`, ô nhập số trang (`Đến trang`), nút `Trang sau`. Kích thước trang mặc định: 20 mục/trang (không có combobox chọn page size).

## 3. Tab `Danh sách bộ từ` -> `Người dùng`
- Thanh tìm kiếm, bộ lọc, cấu trúc 8 cột và phân trang giống tab `Hệ thống`.
- **Khác biệt ở cột `THAO TÁC`**: Chỉ có 2 nút:
  - `Xem chi tiết <Tên>` (`title="Xem chi tiết"`)
  - `Xóa vi phạm chính sách <Tên>` (`title="Xóa vi phạm chính sách"`)

## 4. Màn hình Chi tiết bộ từ (`/admin/decks/<id>`)
- **Breadcrumb**: `Elingo > Bộ từ > #<id>`
- **Header chi tiết**: Tên bộ từ, nút `Chỉnh sửa thông tin`, nút `Đổi trạng thái`, các badge (slug, loại sở hữu, trạng thái, phân hạng, CEFR, tag).
- **Quản lý Chủ đề (Topic) bên trong chi tiết**:
  - Có mục `Danh sách Chủ đề` và nút `Thêm chủ đề mới`.
  - Bảng 4 cột: `THỨ TỰ`, `TÊN CHỦ ĐỀ` (link tới `/admin/decks/<deckId>/topics/<topicId>` để xem/quản lý thẻ từ vựng), `SỐ TỪ VỰNG`, `THAO TÁC`.
  - 5 nút thao tác mỗi dòng chủ đề: `Xem thẻ từ vựng`, `Di chuyển lên`, `Di chuyển xuống`, `Đổi tên chủ đề`, `Xóa chủ đề`.

## 5. Modal Tạo mới & Modal Sửa bộ từ hệ thống
- **Modal Tạo mới** (`Tạo bộ từ hệ thống`):
  - `Tên bộ từ *` (textbox, bắt buộc)
  - `Mô tả` (textarea)
  - `Đường dẫn ảnh bìa` (nút `Tải ảnh lên`, ghi chú `Định dạng JPG, PNG, WEBP tối đa 5MB`)
  - `Nội dung Premium` (checkbox)
  - `Chọn các trình độ CEFR` (checkboxes: `A1`, `A2`, `B1`, `B2`, `C1`, `C2`)
  - `Chọn các thẻ chủ đề` (checkboxes: `#Daily`, `#Movie`, `#Entertainment`)
  - Nút `Hủy bỏ`, `Tạo mới` (disabled khi tên trống).
- **Modal Sửa** (`Chỉnh sửa thông tin`):
  - Các trường tương tự Modal Tạo mới; phần `Đường dẫn ảnh bìa` hiển thị ảnh preview kèm nút `Đổi ảnh khác`, `Gỡ ảnh`.
  - Nút `Hủy bỏ`, `Lưu thay đổi`.

## 6. Tab `Card mồ côi`
- Không có ô tìm kiếm, bộ lọc và nút `Tạo bộ từ hệ thống`.
- **3 Thẻ thống kê**:
  - `Tổng card mồ côi` ("Thẻ tách rời không còn thuộc chủ đề nào")
  - `An toàn để xóa` ("Chưa có dữ liệu ôn tập của học viên")
  - `Giữ lại do đang học` ("Đang gắn với tiến độ học của học viên")
- **Khu vực `Dọn dẹp chủ động card mồ côi`**: Nút `Làm mới`, nút `Xóa card mồ côi an toàn`.
- **Bảng 4 cột** (không có cột thao tác): `ID`, `THUẬT NGỮ & PHIÊN ÂM`, `NGHĨA TIẾNG VIỆT`, `TÀI NGUYÊN MEDIA`.
- **Phân trang**: `Tổng số: <N> card • Trang <X> / <Y>`.
