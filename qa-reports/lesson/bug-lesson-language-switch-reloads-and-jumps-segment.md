## Mô tả

Tại màn hình học bài (Shadowing / Dictation), khi người dùng chuyển đổi ngôn ngữ giao diện (`EN ↔ VI`) trên thanh header, trang thực hiện tải lại bài học và tự động nhảy sang đoạn khác, làm mất trạng thái màn hình hiện tại.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở bài `english-in-a-minute-pack-rat` ở chế độ Shadowing
2. Hoàn thành đoạn 01 và giữ nguyên ở màn hình kết quả đoạn 01 (`3 / 100`)
3. Nhấn nút đổi ngôn ngữ `"EN"` → `"VI"` trên header

## Hành vi hiện tại (Current Behavior)

Trang hiển thị trạng thái `"Đang tải bài học..."` (gọi lại API tải bài), xóa màn hình kết quả đoạn 01 đang xem và tự động chuyển sang đoạn 02.

## Hành vi mong đợi (Expected Behavior)

Đổi ngôn ngữ chỉ cập nhật bản dịch văn bản trên giao diện, giữ nguyên đoạn đang mở và trạng thái làm bài/kết quả hiện tại.

## Screenshot


## Mức độ ảnh hưởng (Impact)

- Người dùng mất trạng thái đang nhập bài hoặc kết quả vừa làm nếu lỡ bấm đổi ngôn ngữ giữa chừng.
- Mức độ: Minor.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158 (1440x900, EN → VI, Light)

## Thông tin bổ sung (Additional Information)

URL: https://elingo.pro/lessons/shadowing/english-in-a-minute-pack-rat
