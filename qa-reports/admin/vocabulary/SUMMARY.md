# Báo cáo tổng hợp kiểm thử (QA Summary) — ADMIN > Nội dung và học tập > Bộ từ

- **URL kiểm thử**: `http://localhost:5173/admin/decks`
- **Tài khoản**: Admin test (đã đăng nhập sẵn: `Triều Dương Trần`)
- **Tài liệu đối chiếu**: `frontend/docs/FE_ADMIN_CONVENTION.md`
- **Bản đồ chức năng**: [FEATURE_MAP.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/FEATURE_MAP.md)

---

## 1. Bảng kết quả kiểm thử theo phần

| Phần | Hạng mục kiểm thử | Kết quả | Ghi chú |
|---|---|---|---|
| **Bước 0** | Khám phá giao diện & lập `FEATURE_MAP.md` | **PASS** | Đã ghi nhận đầy đủ 2 tab chính, 2 tab con, trang chi tiết deck, trang quản lý card theo topic, các modal tạo/sửa/đổi trạng thái. |
| **Phần A** | Tìm kiếm theo tên (hoa/thường, khoảng trắng đầu/cuối, ký tự đặc biệt, XSS, chuỗi dài) | **PASS** | Không thực thi `<script>alert(1)</script>`, xử lý trim khoảng trắng, không lỗi ký tự đặc biệt. |
| **Phần A** | Tìm kiếm theo mô tả | **FAIL** | Nhập `"123 456"` (mô tả của `Test`) không ra kết quả dù nhãn/placeholder ghi tìm theo mô tả. |
| **Phần A** | Debounce & xóa ô tìm kiếm | **FAIL** | 0ms debounce (bắn 8 request cho 8 phím), bị race condition kẹt `"Không có bản ghi nào"` khi xóa sau chuỗi dài. |
| **Phần A** | Bộ lọc đơn lẻ & kết hợp | **PASS** | Kết quả và tổng số khớp API. |
| **Phần A** | Nút xóa bộ lọc & đồng bộ URL (F5) | **FAIL** | Thiếu nút "Xóa bộ lọc"; F5 làm mất bộ lọc/trang; filter dùng chung giữa tab `Hệ thống` và `Người dùng`. |
| **Phần A** | Phân trang & đối chiếu API / chi tiết | **PASS** | 1-indexed đúng chuẩn, đổi filter reset về trang 1, số chủ đề và số từ vựng khớp 100% giữa bảng, API và trang chi tiết. |
| **Phần A** | Ảnh cover trong bảng | **PARTIAL** | Hiển thị đúng `object-fit: cover`, có fallback chữ cái đầu; thiếu `loading="lazy"`. |
| **Phần B** | Tạo bộ từ `[QA]` & validation (rỗng, khoảng trắng, tiếng Việt có dấu -> slug, 0 tag/CEFR) | **PASS** | Trim khoảng trắng, sinh slug chuẩn bỏ dấu + hash 8 ký tự hex, cho phép tạo 0 tag/CEFR. |
| **Phần B** | Sửa bộ từ `[QA]` & test PUT không đổi gì / bỏ hết Tag & CEFR | **PASS** | PUT gửi đầy đủ payload không làm mất Tag/CEFR khi không sửa; bỏ hết checkbox lưu thành rỗng (`—`). |
| **Phần B** | Đổi trạng thái & quy tắc xuất bản bộ từ rỗng (0 card) | **PASS** | Backend chặn xuất bản bộ 0 từ vựng (HTTP 400 tiếng Việt & tiếng Anh chuẩn); `Bản nháp` <-> `Lưu trữ` và `Miễn phí` <-> `Premium` cập nhật đúng. |
| **Phần B** | Hành vi form (`Enter`, `Escape`, focus return, Offline error) | **PARTIAL** | `Enter` submit đúng, Offline giữ nguyên dữ liệu form và báo lỗi tiếng Việt rõ; nhưng `Escape` không đóng modal và đóng modal không trả focus về nút kích hoạt. |
| **Phần B** | Hai tab cùng mở một bộ `[QA]` | **PASS (Ghi nhận)** | Last-Write-Wins (Tab B ghi đè im lặng Tab A). Không có nút xóa bộ từ hệ thống trên UI. |
| **Phần C** | Upload ảnh & audio từ đĩa (`sample-data/` và `sample-data/invalid/`) | **BLOCKED** | MCP `chrome_devtools` báo `Access denied: path ... is not within any of the configured workspace roots` khi gọi `upload_file`. |
| **Phần C** | Audio player & hiển thị ảnh (chỉ đọc trên seed) | **PASS (Ghi nhận)** | Audio phát qua nút native (điều khiển được bằng bàn phím), không có thanh tiến độ/nút Pause riêng; ảnh `44x44px` không vỡ layout, không có lightbox phóng to. |
| **Phần D** | Tạo/xóa card riêng lẻ & xóa Topic trong bộ `[QA]` | **PARTIAL** | Xóa card riêng lẻ là xóa cứng; xóa Topic gỡ liên kết card đưa sang `Card mồ côi` và cập nhật đúng 3 thẻ thống kê; nhưng dialog xóa Topic thiếu giải thích hậu quả. |
| **Phần D** | Dọn dẹp `Card mồ côi` an toàn | **PASS** | Xóa sạch 1 card `[QA]` mồ côi an toàn, giữ lại nguyên vẹn 1 card đang có tiến độ học (`#17197`). |
| **Phần D** | Tab `Người dùng` (chỉ đọc `Test 002`) | **PASS** | Chỉ có `Xem chi tiết` và `Xóa vi phạm chính sách`; bên trong chi tiết không có sửa/xóa topic, card hay upload media. |
| **Phần E** | Đa ngôn ngữ `vi` / `en` | **PASS** | Dịch đầy đủ cả UI lẫn thông báo lỗi từ backend; giữ ngôn ngữ sau F5; Tag `#Daily`/`#Movie`/`#Entertainment` là dữ liệu tĩnh từ DB. |
| **Phần F** | Theme sáng / tối | **PASS** | Không có màu cứng sót lại, tương phản đạt chuẩn ở cả 2 chế độ. |
| **Phần G** | Responsive (`375x812`, `768x1024`, `1024x768`, `1440x900`) | **PARTIAL** | Không tràn ngang toàn trang (`docOverflow: false`), bảng cuộn ngang riêng, modal mobile cuộn tốt; vùng chạm 3 nút icon thao tác trên mobile hơi nhỏ (`32x32px`). |
| **Khác** | Accessibility nhanh | **PARTIAL** | Focus ring rõ ở 2 theme, nút modal/phân trang có `aria-label`; ô tìm kiếm thiếu `aria-label` riêng. |

---

## 2. Danh sách lỗi theo mức độ

### Critical
- *(Không có)*

### Major
1. **Tìm kiếm không tìm theo mô tả dù nhãn và placeholder ghi tìm theo mô tả** — [search-ignores-description.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/search-ignores-description.md)
2. **Ô tìm kiếm không có debounce và bị race condition khi xóa nhanh** — [search-no-debounce-and-race-condition.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/search-no-debounce-and-race-condition.md)

### Minor
3. **Thiếu nút Xóa bộ lọc trên thanh lọc và trạng thái rỗng** — [missing-clear-filter-button.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/missing-clear-filter-button.md)
4. **Bộ lọc và số trang không đồng bộ với URL và bị giữ chéo giữa hai tab con** — [filters-and-pagination-not-synced-to-url.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/filters-and-pagination-not-synced-to-url.md)
5. **Thứ tự hiển thị các badge trình độ CEFR không nhất quán giữa các lần tải** — [cefr-badge-order-inconsistent.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/cefr-badge-order-inconsistent.md)
6. **Modal Tạo/Sửa bộ từ không đóng bằng phím Escape và không trả focus khi đóng** — [modal-missing-escape-and-focus-return.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/modal-missing-escape-and-focus-return.md)
7. **Hộp thoại xác nhận xóa chủ đề không nêu rõ hậu quả đối với các card bên trong** — [delete-topic-dialog-missing-consequence.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/delete-topic-dialog-missing-consequence.md)
8. **Vùng chạm của các nút icon thao tác trong bảng ở mobile chỉ đạt `32x32px`** — [mobile-action-icon-touch-target-small.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/mobile-action-icon-touch-target-small.md)

### Cosmetic
9. **Ảnh cover trong bảng danh sách bộ từ thiếu thuộc tính `loading="lazy"`** — [cover-image-missing-lazy-loading.md](file:///d:/Dai_Hoc/TLCN/Elingo-Language-Learning-System/qa-reports/admin/vocabulary/cover-image-missing-lazy-loading.md)

---

## 3. Xác minh các điểm nghi vấn & Mục "Cần xác nhận"

1. **Thứ tự badge CEFR (`B1, A2` vs `A2, B1`)**: Đã xác nhận là lỗi (từ `B1 A2` tự đổi sang `A2 B1` giữa các lần fetch).
2. **Hai cột `CHỦ ĐỀ (TAG)` và `DANH SÁCH CHỦ ĐỀ` cùng dùng chữ "chủ đề"**: Đã xác nhận có thể gây nhầm lẫn ngữ nghĩa ở bản tiếng Việt (cột 6 là Tag phân loại, cột 7 là Topic/bài học bên trong bộ từ). Cần xác nhận với PO/Design để đổi nhãn cột 6 thành `THẺ (TAG)` hoặc `NHÃN (TAG)`.
3. **Nhãn ô tìm kiếm `TÌM THEO TÊN BỘ TỪ HOẶC MÔ TẢ...`**: Có dấu `...` ở cuối nhãn giống hệt placeholder và thiếu `aria-label` trên `<input>`.
4. **Bộ từ `Superman` ở `Bản nháp` với `2 chủ đề` nhưng `0 từ vựng`**: Quy tắc xuất bản hoạt động đúng — backend chặn không cho chuyển bộ từ `0 từ vựng` sang `Đã xuất bản`.
5. **Icon thứ ba ở cột thao tác**: Là nút `Đổi trạng thái` (`aria-label="Đổi trạng thái <Tên>"`, `title="Đổi trạng thái"`).
6. **Tag `#Entertainment`, `#Daily`, `#Movie` ở giao diện tiếng Việt**: Xác minh từ `GET /api/v1/admin/tags` cho thấy đây là dữ liệu tĩnh từ DB chỉ có 1 trường `label` tiếng Anh, không phải lỗi sót i18n ở FE.

---

## 4. Danh sách bản ghi `[QA]` đã tạo và trạng thái dọn dẹp

| Loại bản ghi | Tên / ID | Trạng thái dọn dẹp |
|---|---|---|
| Card trong topic | `[QA] card 2` | **Đã xóa** qua UI (xóa vĩnh viễn trong topic). |
| Card trong topic -> Card mồ côi | `[QA] card 1` (`#17201`) | **Đã xóa** qua UI (xóa chủ đề -> sang tab `Card mồ côi` -> `Xóa card mồ côi an toàn`). |
| Topic trong bộ `id=29` | `[QA] Topic Xoa` (`topicId=754`) | **Đã xóa** qua UI. |
| Bộ từ hệ thống | `[QA] Bộ từ Đã Sửa` (`id=28`, `Lưu trữ`, `Premium`) | **Chưa thể xóa qua UI** — Giao diện không có nút xóa bộ từ hệ thống. |
| Bộ từ hệ thống | `[QA] Bộ từ Rỗng` (`id=29`, `Bản nháp`, `Miễn phí`) | **Chưa thể xóa qua UI** — Giao diện không có nút xóa bộ từ hệ thống (topic/card bên trong đã dọn sạch). |
| Bộ từ hệ thống | `[QA] Bộ từ Rỗng` (`id=30`, `Bản nháp`, `Miễn phí`) | **Chưa thể xóa qua UI** — Giao diện không có nút xóa bộ từ hệ thống. |

*(Toàn bộ dữ liệu seed có sẵn được giữ nguyên vẹn 100%.)*

---

## 5. Phần chưa kiểm tra được & Ghi chú kỹ thuật

1. **Upload file ảnh và audio từ đĩa (Phần C)**:
   - Không thể thực hiện do giới hạn bảo mật của `chrome_devtools` MCP (`Access denied: path ... is not within any of the configured workspace roots`) khi gọi `upload_file` tới `qa-reports/admin/vocabulary/sample-data/` và `sample-data/invalid/` (các file test lỗi đã được tạo sẵn trong `qa-reports/admin/vocabulary/sample-data/invalid/` để kiểm thử thủ công).
   - Chưa kiểm chứng được: luồng PUT presigned URL -> `POST /api/v1/files/verifications`, trạng thái loading/disable khi verify, xử lý các file lỗi (`fake-image.png`, `empty-image.png`, `too-large-image.png`, `wrong-format.jpg`, `ảnh có dấu & ký tự @#!.png`, `fake-audio.mp3`), và ngắt mạng giữa lúc upload.
2. **Tìm kiếm có dấu / không dấu tiếng Việt (`"tết"` và `"tet"`)**:
   - Dữ liệu seed hiện có không có từ tiếng Việt có dấu trong tên/mô tả bộ từ nên chưa kiểm chứng được khả năng tìm không dấu.
3. **Xóa bộ từ hệ thống (`Deck`) để kiểm tra cascade xóa Topic & gỡ liên kết Card**:
   - Giao diện hiện không cung cấp chức năng xóa bộ từ hệ thống (chỉ có xóa bộ từ của người dùng với nút `Xóa vi phạm chính sách`).
4. **Kiểm tra phân quyền với tài khoản học viên / chưa đăng nhập**:
   - Phiên trình duyệt đang đăng nhập sẵn tài khoản admin test nên chưa đăng xuất để thử bằng tài khoản học viên thường (tránh làm mất phiên đăng nhập sẵn).
5. **Chụp ảnh màn hình đính kèm bug report**:
   - `take_screenshot` với `filePath` bị chặn `Access denied` bởi `chrome_devtools` MCP khi ghi ra ổ `D:\` hoặc ngoài workspace root của MCP.
