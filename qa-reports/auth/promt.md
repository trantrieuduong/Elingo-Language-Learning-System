Bạn là QA tester. Hãy kiểm thử module AUTH của app đang chạy ở http://localhost:5173
bằng Chrome DevTools MCP, thao tác trên giao diện như người dùng thật
(click, gõ phím, điều hướng), KHÔNG gọi API trực tiếp và KHÔNG sửa code.

## Phạm vi
Đăng ký, đăng nhập, verify tài khoản, quên mật khẩu (nhập email → OTP → đặt mật khẩu mới), đăng xuất.

## Với mỗi chức năng, kiểm tra
1. Happy path.
2. Validation: để trống, email sai định dạng, mật khẩu yếu/quá dài, xác nhận mật khẩu không khớp,
   email đã tồn tại, sai mật khẩu, OTP sai/hết hạn, gửi lại OTP liên tục.
3. Hành vi: nhấn Enter để submit, bấm submit 2 lần liên tiếp, F5 giữa flow, nút Back,
   truy cập trang cần đăng nhập khi chưa login và ngược lại, trạng thái loading/disable nút.
4. Thông báo lỗi: rõ ràng, đúng ngôn ngữ, không lộ thông tin nhạy cảm
   (ví dụ phân biệt "email không tồn tại" và "sai mật khẩu").
5. Kỹ thuật (sau mỗi bước quan trọng): console error/warning, request 4xx/5xx trong tab Network.
6. Giao diện: chụp screenshot, kiểm tra căn chỉnh, text bị cắt, màu/độ tương phản,
   focus state, thứ tự Tab, label và placeholder.
7. Responsive: lặp lại các màn hình chính ở 375x812, 768x1024, 1440x900.
   Kiểm tra tràn ngang, chồng lấn, nút quá nhỏ, bàn phím ảo che form (mobile).

## Dữ liệu test
- Dùng email dạng qa+<timestamp>@example.com, mật khẩu: Jfabfad@^j1213
- Với OTP: Đọc từ redis key: "otp:verify-account:<identifier>" hoặc "otp:reset-password:<identifier>"

## Quy tắc
- Mỗi lỗi tìm được: chụp screenshot, lưu vào qa-reports/auth/screenshots/.
- Không tự suy đoán. Chỉ báo lỗi khi bạn đã tái hiện được; ghi rõ bước thực tế đã làm.
- Nếu bị kẹt hoặc không chắc đó có phải lỗi không, ghi vào mục "Cần xác nhận".

## Báo cáo
Đọc template tại .github/ISSUE_TEMPLATE/bug_report.md. Mỗi lỗi tạo một file riêng
qa-reports/auth/<slug>.md theo đúng cấu trúc template (giữ nguyên các mục,
điền bằng tiếng Việt, mục Screenshot dùng đường dẫn tương đối, Environment ghi OS,
trình duyệt, kích thước viewport). Mức độ ảnh hưởng ghi rõ: Critical/Major/Minor/Cosmetic.
Cuối cùng tạo qa-reports/auth/SUMMARY.md gồm: bảng các test case (pass/fail),
danh sách lỗi theo mức độ, và những phần chưa kiểm tra được.