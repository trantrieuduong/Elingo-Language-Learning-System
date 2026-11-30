# Tổng hợp kết quả kiểm thử Admin Dashboard (`/admin`)

- **Đối tượng kiểm thử**: Trang Admin Dashboard (`http://localhost:5173/admin`)
- **Môi trường**: Windows, Google Chrome (DevTools MCP), tài khoản admin test đã đăng nhập sẵn
- **Tài liệu đối chiếu**: `frontend/docs/FE_ADMIN_CONVENTION.md`
- **Tổng số lỗi ghi nhận**: **11 lỗi** (4 Major, 6 Minor, 1 Cosmetic) và **5 điểm cần xác nhận**

---

## 1. Bảng Test Case tổng hợp (Tab × Ngôn ngữ × Theme × Viewport)

### A. Tab Người dùng (Users) — Ma trận đầy đủ 2 × 2 × 4

| Tab | Ngôn ngữ | Theme | Viewport | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Người dùng | VI | Light | 1440×900 | **FAIL** | Số liệu KPI khớp API; lỗi stacked bar Tình trạng tài khoản (Major), lặp nhãn trục Y DAU (Minor), lỗi validation ngày/400 (Major), lỗi nút Thử lại & ẩn partial data (Major) |
| Người dùng | VI | Light | 1024×768 | **PASS** (có lưu ý) | Bố cục ổn, không tràn ngang; dấu `|` nằm lẻ cuối hàng 1 |
| Người dùng | VI | Light | 768×1024 | **PASS** | Sidebar thu thành hamburger, thẻ KPI xếp 2 cột gọn |
| Người dùng | VI | Light | 375×812 | **FAIL** | Nút `Theo tháng` xuống 2 dòng (Minor), không tràn ngang (`scrollWidth = 375`) |
| Người dùng | VI | Dark | 1440×900 | **FAIL** | Độ tương phản tốt, nhưng bị FOUC nháy trắng khi F5 (Cosmetic) |
| Người dùng | VI | Dark | 1024×768 | **PASS** | Tương phản và bố cục đạt |
| Người dùng | VI | Dark | 768×1024 | **PASS** | Tương phản và bố cục đạt |
| Người dùng | VI | Dark | 375×812 | **PASS** (có lưu ý) | Sidebar overlay hoạt động tốt; vẫn còn lỗi nút `Theo tháng` xuống dòng ở VI |
| Người dùng | EN | Light | 1440×900 | **PASS** | Dịch đủ 100%, không lộ key i18n, giữ filter khi đổi ngôn ngữ và giữ EN sau F5 |
| Người dùng | EN | Light | 1024×768 | **PASS** | Bố cục 2 dòng gọn |
| Người dùng | EN | Light | 768×1024 | **PASS** | Đạt |
| Người dùng | EN | Light | 375×812 | **PASS** | Không tràn ngang, nút `Monthly` hiển thị 1 dòng |
| Người dùng | EN | Dark | 1440×900 | **PASS** | Tương phản tốt, không tràn chữ |
| Người dùng | EN | Dark | 1024×768 | **PASS** | Đạt |
| Người dùng | EN | Dark | 768×1024 | **PASS** | Đạt |
| Người dùng | EN | Dark | 375×812 | **PASS** (có lưu ý) | Không tràn ngang, tab cuối trên thanh tab bị cắt nhẹ mép phải |

### B. Các tab còn lại — Tổ hợp đại diện

| Tab | Ngôn ngữ | Theme | Viewport | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Doanh thu | VI | Light | 1440×900 | **FAIL** | KPI & biểu đồ khớp API; thiếu đơn vị tiền tệ ở card Cơ cấu doanh thu theo gói & thiếu empty state khi không có dữ liệu (Minor) |
| Doanh thu | EN | Dark | 1440×900 | **PASS** | Định dạng `VND 632,000`, dark mode rõ nét |
| Doanh thu | VI | Light | 375×812 | **PASS** (có lưu ý) | Không tràn body (`375 <= 375`), tab cuối bị cắt nhẹ mép phải (Minor) |
| Doanh thu | EN | Dark | 375×812 | **PASS** | Tương phản tốt, không tràn ngang |
| Doanh thu | VI | Dark | 768×1024 | **PASS** | Tốt |
| Học tập | VI | Light | 1440×900 | **FAIL** | Số liệu khớp API; chồng nhãn trục X `11-27`/`11-28`, lặp nhãn trục Y ở 7 ngày, không có tooltip biểu đồ cột chồng (Minor), còn chữ `Dictation/Shadowing/Battle/CheckIn` (Minor) |
| Học tập | EN | Dark | 1440×900 | **PASS** (có lưu ý) | Tương phản tốt; nhãn `CheckIn` thiếu dấu cách |
| Học tập | VI | Light | 375×812 | **FAIL** | Bảng Top bộ thẻ / Top bài học tràn ngang kéo giãn viewport lên `441px` (Major) |
| Học tập | EN | Dark | 375×812 | **FAIL** | Bảng tràn ngang kéo giãn viewport lên `431px`, lộ nền trắng bên phải ở Dark mode (Major) |
| Học tập | VI | Dark | 768×1024 | **PASS** | Tốt |
| Cộng đồng | VI | Light | 1440×900 | **FAIL** | Lặp nhãn trục Y `0, 1, 2, 2, 3` (Minor), lộ enum thô `clean/offensive/hate/sexual/DECK/POST` (Minor), thiếu empty state ở 2 card breakdown (Minor) |
| Cộng đồng | EN | Dark | 1440×900 | **PASS** (có lưu ý) | Dark mode rõ; enum vẫn hiển thị thô |
| Cộng đồng | VI | Light | 375×812 | **PASS** | Không tràn ngang (`375 <= 375`) |
| Cộng đồng | EN | Dark | 375×812 | **PASS** | Không tràn ngang |
| Cộng đồng | VI | Dark | 768×1024 | **PASS** | Tốt |

### C. Trạng thái hiển thị (Phần B) & Điều hướng

| Hạng mục | Kết quả | Ghi chú |
|---|---|---|
| Loading State (Slow 3G) | **Partial Pass** | KPI có skeleton; biểu đồ và card breakdown ẩn đi làm chiều cao trang thay đổi khi tải xong |
| Error State (Chặn 1 API / Offline) | **FAIL** | Nút `Thử lại` không hoạt động; lỗi 1 API làm ẩn toàn bộ dữ liệu các API thành công (Major) |
| Race Condition (Đổi filter nhanh) | **PASS** | Kết quả cuối khớp bộ lọc cuối, không bị response cũ ghi đè |
| Sidebar thu gọn / mở rộng (1440×900) | **PASS** | Thu gọn `260px -> 72px`, click dropdown khi đang thu gọn tự mở rộng lại `260px` |
| Console Errors / Warnings | **PASS** | Không có lỗi/cảnh báo React hay i18n phát sinh từ code ứng dụng ở luồng bình thường |

---

## 2. Danh sách lỗi theo mức độ

### Major (4)
1. **Thanh phân bổ Tình trạng tài khoản ghép hai chỉ số không loại trừ nhau vào cùng stacked bar** — [users-account-status-stacked-bar-wrong-proportion.md](../admin/dashboard/users-account-status-stacked-bar-wrong-proportion.md)
2. **Nút Thử lại trên màn hình lỗi không hoạt động và lỗi 1 API làm ẩn toàn bộ dữ liệu các API thành công** — [error-state-retry-button-not-working-and-hides-partial-data.md](../admin/dashboard/error-state-retry-button-not-working-and-hides-partial-data.md)
3. **Bộ lọc ngày không kiểm tra hợp lệ ở client và hiển thị lỗi kỹ thuật tiếng Anh khi API trả HTTP 400** — [date-filter-no-client-validation-and-raw-400-error.md](../admin/dashboard/date-filter-no-client-validation-and-raw-400-error.md)
4. **Bảng dữ liệu ở tab Học tập bị tràn ngang và làm vỡ chiều rộng viewport trên mobile 375px** — [learning-mobile-table-overflow-375px.md](../admin/dashboard/learning-mobile-table-overflow-375px.md)

### Minor (6)
5. **Nhãn trục Y trên các biểu đồ bị lặp giá trị số nguyên khi giá trị lớn nhất nhỏ** — [charts-y-axis-duplicate-integer-labels.md](../admin/dashboard/charts-y-axis-duplicate-integer-labels.md)
6. **Biểu đồ tab Học tập bị chồng lấn nhãn trục X và thiếu tooltip khi di chuột** — [learning-chart-x-axis-overlap-and-missing-tooltip.md](../admin/dashboard/learning-chart-x-axis-overlap-and-missing-tooltip.md)
7. **Thiếu empty state ở các card phân bổ khi không có dữ liệu và thiếu đơn vị tiền tệ tại tab Doanh thu** — [revenue-community-empty-state-and-currency-format.md](../admin/dashboard/revenue-community-empty-state-and-currency-format.md)
8. **Còn nhãn enum và thuật ngữ tiếng Anh chưa được bản địa hóa ở tab Học tập và Cộng đồng** — [i18n-untranslated-enums-and-skill-labels.md](../admin/dashboard/i18n-untranslated-enums-and-skill-labels.md)
9. **Nút Theo tháng xuống 2 dòng và thanh tab bị cắt nhẹ ở màn hình mobile 375px** — [mobile-granularity-wrap-and-tab-clipping-375px.md](../admin/dashboard/mobile-granularity-wrap-and-tab-clipping-375px.md)
10. **Gọi trùng lặp API 2 lần khi mount/chuyển tab và gọi lại API breakdown không phụ thuộc ngày khi đổi bộ lọc** — [duplicate-api-calls-and-unnecessary-breakdown-refetch.md](../admin/dashboard/duplicate-api-calls-and-unnecessary-breakdown-refetch.md)

### Cosmetic (1)
11. **Trang bị nháy nền trắng ngắn (FOUC) khi tải lại (F5) ở chế độ Dark mode** — [dark-mode-fouc-flash-on-reload.md](../admin/dashboard/dark-mode-fouc-flash-on-reload.md)

---

## 3. Cần xác nhận (Ambiguous / Product Decisions)

1. **Tương tác bật/tắt legend và tooltip trên biểu đồ tab Người dùng**: Legend trên biểu đồ hiện là văn bản tĩnh, không hỗ trợ click để bật/tắt series. Ngoài ra cần xác nhận biểu đồ area/line ở tab Người dùng có thiết kế tooltip khi hover vật lý hay chỉ hỗ trợ ở tab Doanh thu và Cộng đồng.
2. **Card "Phân bổ theo cấp độ học tập" (tab Người dùng)**: Tổng các cấp độ hiển thị là 3 (`3.3%`), còn 86/89 người dùng chưa có cấp độ không hiển thị, khiến thanh bar trống ~96.7%. Cần xác nhận có cần bổ sung nhóm "Chưa xếp hạng / Cấp 0" hay không.
3. **KPI "Tỷ lệ AI tự động duyệt" (tab Cộng đồng)**: API trả `autoApproveCount: 5`, `autoRejectCount: 3`, `totalActions: 8`, `automationRate: 100.0`. Nhãn `100%` phản ánh tổng xử lý tự động (`(5+3)/8`), nhưng tiêu đề dịch là "tự động **duyệt**" và phụ đề chỉ ghi `5 duyệt tự động`, dễ gây hiểu nhầm với `5/8 = 62.5%`.
4. **KPI "Tổng bài viết thảo luận" (tab Cộng đồng)**: Khi lọc khoảng ngày `2020-01-01`..`2020-01-31`, `totalPosts` vẫn hiển thị `7` (toàn thời gian) trong khi `totalLikes` và `totalComments` hiển thị `0` (theo bộ lọc).
5. **Tiêu đề bảng "Top bài học có tỷ lệ hoàn thành cao" (tab Học tập)**: API trả về `learnerCount` nhưng tiêu đề VI ghi "tỷ lệ hoàn thành cao", EN ghi "Top Completed Lessons" / cột "COMPLETIONS" — cần xác nhận lại ngữ nghĩa dữ liệu.

---

## 4. Phần chưa kiểm tra được

- **Viewport 1920×1080**: Chưa kiểm tra riêng do tập trung vào 4 viewport chính (`375×812`, `768×1024`, `1024×768`, `1440×900`).
- **Hành vi gọi trùng API trên bản build Production**: Chỉ mới quan sát ở môi trường dev (`localhost:5173`), chưa kiểm chứng trên build production không có React `StrictMode`.
- **Dữ liệu số lớn trên toàn bộ các biểu đồ**: Một số chỉ số hiện có giá trị nhỏ hoặc bằng `0` (như `Shadowing: 0`, `DAU: 0..2`) nên chưa kiểm thử được khả năng co giãn/format trục Y khi giá trị đạt hàng chục nghìn/hàng triệu trên tab Người dùng và Học tập.
