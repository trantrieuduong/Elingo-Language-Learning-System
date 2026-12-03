## Mô tả

Tại trang làm bài Dictation, khi người dùng nhấn nộp điểm một đoạn trong điều kiện mạng chậm và chuyển ngay sang đoạn khác trước khi API phản hồi, kết quả của đoạn cũ hiển thị đè lên màn hình của đoạn mới.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở bài học ở chế độ Dictation (ví dụ `english-in-a-minute-zone-out`)
2. Bật throttling mạng `Slow 3G` trong Chrome DevTools
3. Nhập đúng đáp án cho đoạn 03 (`"Zone out."`) và nhấn `"Complete segment check"`
4. Trong khi request `PATCH .../dictation-progress` đang chờ phản hồi, nhấn ngay vào đoạn 02 ở sidebar bên phải

## Hành vi hiện tại (Current Behavior)

Giao diện chuyển sang đoạn 02 (`02 90` đang được chọn ở sidebar), nhưng khi response của đoạn 03 trả về, vùng nội dung chính của đoạn 02 lại hiển thị kết quả `Passed / Current score: 100 / Best score: 100` của đoạn 03 thay vì biểu mẫu nhập liệu của đoạn 02.

## Hành vi mong đợi (Expected Behavior)

Khi người dùng đã chuyển sang đoạn khác trước khi response trả về, kết quả cũ không được ghi đè lên giao diện của đoạn đang xem (chỉ cập nhật điểm vào sidebar của đoạn đã nộp).

## Screenshot


## Mức độ ảnh hưởng (Impact)

- Gây nhầm lẫn điểm số và trạng thái hoàn thành của từng đoạn cho người học khi mạng chậm hoặc thao tác nhanh.
- Mức độ: Minor.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158 (1440x900, EN, Light)

## Thông tin bổ sung (Additional Information)

URL: https://elingo.pro/lessons/dictation/english-in-a-minute-zone-out
- Tài khoản QA: Free (`userId: 10`). Đoạn 02 có `Best score: 90` nhưng màn hình đoạn 02 hiển thị `Current score: 100`, `Best score: 100`.
