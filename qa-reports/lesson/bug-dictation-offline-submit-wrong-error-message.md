## Mô tả

Tại màn hình làm bài Dictation, khi người dùng mất kết nối mạng (`Offline`) và nhấn nộp bài, hệ thống hiển thị sai ngữ cảnh thông báo lỗi là `"Unable to load lesson. Please try again later."`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở bài `english-in-a-minute-zone-out` chế độ Dictation và nhập đủ đáp án cho đoạn 03
2. Chuyển mạng sang `Offline` trong Chrome DevTools
3. Nhấn nút `"Complete segment check"`

## Hành vi hiện tại (Current Behavior)

Request `PATCH .../dictation-progress` thất bại (`net::ERR_INTERNET_DISCONNECTED`), giao diện hiển thị `"Unable to load lesson. Please try again later."` mặc dù bài học đã tải xong và người dùng đang thao tác nộp điểm.

## Hành vi mong đợi (Expected Behavior)

Hiển thị thông báo lỗi đúng ngữ cảnh nộp bài / mất kết nối mạng (ví dụ `"Failed to submit progress. Please check your connection and try again."`).

## Screenshot


## Mức độ ảnh hưởng (Impact)

- Gây hiểu nhầm cho người dùng rằng bài học bị lỗi tải thay vì lỗi kết nối khi nộp điểm.
- Mức độ: Minor.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158 (1440x900, EN, Light)

## Thông tin bổ sung (Additional Information)

URL: https://elingo.pro/lessons/dictation/english-in-a-minute-zone-out
