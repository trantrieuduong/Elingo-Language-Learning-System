Bạn là QA tester. Kiểm thử trang ADMIN DASHBOARD của app đang chạy ở
http://localhost:5173/admin (đã đăng nhập sẵn bằng tài khoản admin test)
bằng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật.
KHÔNG sửa code. KHÔNG bấm bất kỳ thao tác nào có thể thay đổi dữ liệu.

## Bối cảnh
- Dashboard có 4 tab: Người dùng, Doanh thu, Học tập, Cộng đồng; dữ liệu lấy từ /admin/stats/*.
- Bộ lọc: 7/30/90 ngày qua, Từ ngày – Đến ngày, Theo ngày/tuần/tháng, nút Áp dụng, nút làm mới.
- Trước khi test, đọc ./frontend/docs/FE_ADMIN_CONVENTION.md để biết quy ước thiết kế
  (font, token màu var(--adm-*), i18n namespace 'admin') và dùng làm chuẩn so sánh.

## Phần A – Độ chính xác dữ liệu (ưu tiên cao nhất)
Với MỖI tab, mỗi thẻ KPI, biểu đồ, bảng phân bổ:
1. Mở tab Network, ghi lại response của các request /admin/stats/* tương ứng.
2. Đối chiếu số hiển thị với số trong response (giá trị, đơn vị, làm tròn).
3. Tự kiểm tra tính nhất quán: phần trăm = tử/mẫu; tổng các phần = tổng; số ở thẻ
   KPI khớp với số trong biểu đồ/bảng cùng tab; "tổng lũy kế" cuối biểu đồ khớp "Tổng".
4. Kiểm tra thanh/biểu đồ stacked: độ dài các phần có khớp con số bên cạnh không.
5. Đổi bộ lọc (7/30/90 ngày, khoảng tùy chỉnh, ngày/tuần/tháng) và xác nhận:
   request gửi đi có đúng tham số, UI cập nhật đúng, số liệu thay đổi hợp lý,
   khoảng ngày hiển thị khớp khoảng ngày gửi lên API (chú ý múi giờ, ngày đầu/cuối).
6. Trường hợp biên: Từ ngày > Đến ngày, ngày ở tương lai, khoảng 1 ngày, khoảng rất dài,
   khoảng không có dữ liệu (kỳ vọng: empty state rõ ràng, không NaN/undefined/Infinity,
   không chia cho 0, không "-0%").
7. Chuyển qua lại giữa các tab nhiều lần: dữ liệu không bị lẫn tab, không gọi API thừa,
   bộ lọc giữ hay reset theo hành vi nhất quán.

## Phần B – Trạng thái hiển thị
- Loading (làm chậm mạng bằng throttling): có skeleton/spinner, không nhảy layout.
- Lỗi: chặn một request /admin/stats/* hoặc để offline → có thông báo lỗi và cách thử lại,
  không treo trắng trang, không làm hỏng các khối khác.
- Race condition: bấm Áp dụng/đổi bộ lọc liên tiếp nhanh → kết quả cuối phải khớp bộ lọc cuối.
- Biểu đồ: tooltip (đúng ngày, đúng giá trị, đúng định dạng), legend bật/tắt series,
  nhãn trục không chồng lấn, trục Y không cắt mất dữ liệu.
- Console: ghi lại mọi error/warning (kể cả key React, lỗi i18n thiếu key).

## Phần C – Đa ngôn ngữ vi/en
Lặp lại toàn bộ các tab ở cả hai ngôn ngữ (nút VI/EN trên header):
1. Còn chuỗi chưa dịch, lộ key i18n (ví dụ "admin.stats.xxx"), hoặc lẫn vi/en trong cùng màn hình.
2. Định dạng số, phần trăm, tiền tệ, ngày tháng có đổi theo ngôn ngữ và nhất quán giữa
   thẻ KPI, tooltip biểu đồ, bảng, ô chọn ngày.
3. Text tiếng Anh dài hơn có bị cắt/tràn/xuống dòng xấu trong thẻ, tab, nút, legend không.
4. Đổi ngôn ngữ giữa chừng: dữ liệu và bộ lọc giữ nguyên, biểu đồ cập nhật nhãn ngay.
5. F5 sau khi đổi ngôn ngữ: lựa chọn được giữ.

## Phần D – Theme sáng/tối
Lặp lại ở cả hai theme (nút trên header):
1. Độ tương phản chữ/nền (đặc biệt chữ phụ, placeholder, nhãn trục, số nhỏ trong thẻ).
2. Biểu đồ: màu series, lưới, tooltip, vùng fill vẫn rõ và phân biệt được ở dark mode.
3. Ô input ngày, icon lịch gốc của trình duyệt, nút đang chọn/hover/focus/disabled.
4. Không có phần tử nào còn màu cứng của theme kia (nền trắng chói, chữ đen trên nền tối).
5. F5: theme được giữ; không bị nháy sai theme lúc tải trang.

## Phần E – Responsive
Kích thước: 375x812, 768x1024, 1024x768, 1440x900 (và 1920x1080 nếu có thời gian).
1. Sidebar: hành vi ở mobile/tablet (ẩn, thu gọn hay overlay), nút "Thu gọn menu" hoạt động,
   mở/đóng menu không làm vỡ nội dung.
2. Thanh bộ lọc: xuống dòng gọn, các nút/ô ngày không tràn hay bị cắt, vùng chạm đủ lớn.
3. Các tab: cuộn ngang được hoặc xuống dòng hợp lý, tab đang chọn luôn nhìn thấy.
4. Thẻ KPI: xếp lại hợp lý (4 → 2 → 1 cột), số lớn không tràn thẻ.
5. Biểu đồ: co theo chiều rộng, nhãn trục không chồng lấn, tooltip dùng được khi chạm.
6. Không có thanh cuộn ngang ở body; bảng rộng cuộn trong vùng riêng.
7. Header: nút ngôn ngữ, theme, menu người dùng vẫn truy cập được ở 375px.

## Chiến lược chạy (để tiết kiệm thời gian)
- Tab "Người dùng": chạy ĐỦ ma trận 2 ngôn ngữ × 2 theme × 4 viewport.
- Các tab còn lại: chạy kiểm tra dữ liệu (Phần A, B) đầy đủ ở 1440px; với C, D, E chỉ chạy
  tổ hợp đại diện: (vi, sáng, 1440), (en, tối, 1440), (vi, sáng, 375), (en, tối, 375), (vi, tối, 768).

## Quy tắc
- Chỉ báo lỗi khi đã tái hiện được; ghi đúng các bước đã làm, kèm số trên UI và số trong API.
- Với lỗi dữ liệu, bắt buộc ghi "UI hiển thị: X / API trả về: Y / Kỳ vọng: Z".
- Chụp screenshot cho mỗi lỗi, lưu vào qa-reports/admin/dashboard/screenshots/
  (đặt tên theo mẫu: <tab>-<lang>-<theme>-<viewport>.png).
- Không chắc có phải lỗi hay không thì ghi vào mục "Cần xác nhận".

## Báo cáo
Đọc template .github/ISSUE_TEMPLATE/bug_report.md. Mỗi lỗi một file riêng
qa-reports/admin/dashboard/<slug>.md theo đúng cấu trúc template (giữ nguyên các mục,
điền bằng tiếng Việt, Screenshot dùng đường dẫn tương đối, Environment ghi OS, trình duyệt,
viewport, ngôn ngữ, theme). Mức độ ảnh hưởng: Critical/Major/Minor/Cosmetic
(sai số liệu hiển thị cho admin tối thiểu là Major).
Cuối cùng tạo qa-reports/admin/dashboard/SUMMARY.md gồm: bảng test case (pass/fail) theo
tab × ngôn ngữ × theme × viewport, danh sách lỗi theo mức độ, và phần chưa kiểm tra được.