## Mô tả

Tại màn hình học Shadowing, khi ghi âm khoảng lặng ngắn (~1.5 giây), Whisper vẫn nhận diện ra văn bản nhiễu đạt điểm `3/100` và tự động upload + nộp điểm lên máy chủ thay vì cảnh báo chưa nghe rõ; đồng thời nút `"Replay this segment"` làm tăng `Attempts` (trừ 10 điểm/lần) mà không có cảnh báo trước.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở bài `english-in-a-minute-pack-rat` ở chế độ Shadowing
2. Nhấn `"Replay this segment"` và quan sát chỉ số `Attempts`
3. Ghi âm khoảng lặng (~1.5 giây âm lượng gần 0) rồi dừng ghi

## Hành vi hiện tại (Current Behavior)

- Bấm `"Replay this segment"` tăng ngay `Attempts: 1` → `Attempts: 2` (trừ 10 điểm/lần nghe lại khi nộp) mà không có thông báo cảnh báo người dùng.
- Khoảng lặng được Whisper chấm `3 / 100`, tự động upload file `.wav` lên R2 và gọi `PATCH .../shadowing-progress`.
- Ngay khi kết quả `3 / 100` hiển thị, dòng trạng thái phụ vẫn kịp hiển thị `"Recognizing & evaluating speech..."` đồng thời với kết quả.

## Hành vi mong đợi (Expected Behavior)

- Khoảng lặng hoặc bản ghi không nghe rõ cần cảnh báo người dùng thử lại và không upload/nộp điểm lên máy chủ.
- Có chú thích/cảnh báo rõ ràng khi bấm `"Replay this segment"` làm tăng số lần thử và trừ điểm.
- Khi đã có kết quả chấm, ẩn hoàn toàn trạng thái `"Recognizing & evaluating speech..."`.

## Screenshot


## Mức độ ảnh hưởng (Impact)

- Người dùng vô tình bị tính lượt thử / ghi điểm thấp khi im lặng hoặc nghe lại đoạn mẫu.
- Mức độ: Minor.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158 (1440x900, EN, Light)

## Thông tin bổ sung (Additional Information)

URL: https://elingo.pro/lessons/shadowing/english-in-a-minute-pack-rat
