## Mô tả

Tại trang danh sách bài học `/lessons`, khi người dùng đang ở trang > 1 và chọn một bộ lọc (ví dụ cấp độ `A2`), frontend gửi 2 request API liên tiếp với số trang cũ rồi mới gửi `page=1`.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `/lessons` và mở tab Network trong DevTools
2. Nhấn chuyển sang trang 2
3. Nhấn chọn chip lọc `"A2"`

## Hành vi hiện tại (Current Behavior)

Trình duyệt phát sinh 2 request liên tiếp:
1. `GET /api/v1/lessons?cefrLevelIds=2&page=2 [200]`
2. `GET /api/v1/lessons?cefrLevelIds=2&page=1 [200]`

## Hành vi mong đợi (Expected Behavior)

Khi đổi bộ lọc hoặc từ khóa tìm kiếm, frontend reset về `page=1` trước khi gọi API để chỉ phát sinh đúng 1 request `page=1`.

## Screenshot


## Mức độ ảnh hưởng (Impact)

- Tạo request API dư thừa và tiềm ẩn race condition nếu response của `page=2` trả về sau `page=1`.
- Mức độ: Minor.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

## Thông tin bổ sung (Additional Information)

URL: https://elingo.pro/lessons
