## Mô tả

Tại trang danh sách bài học `/lessons`, tồn tại các lỗi về khả năng truy cập (Accessibility), đa ngôn ngữ (i18n) và kích thước vùng chạm trên màn hình di động (`375x812`).

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở `https://elingo.pro/lessons` ở chế độ Tiếng Việt (`VI`) và viewport `375x812` (mobile/touch)
2. Kiểm tra `aria-label` của nút `...` trên thẻ bài học và các nút icon trên header
3. Nhấn mở modal `Lesson options` rồi nhấn phím `Escape`
4. Đo kích thước các chip lọc Cấp độ / Chủ đề

## Hành vi hiện tại (Current Behavior)

- Nút `...` trên thẻ bài học vẫn mang `aria-label="More options"` cứng tiếng Anh khi giao diện đang là Tiếng Việt (`VI`).
- Mở modal `Lesson options` không đóng được bằng phím `Escape` và focus không chuyển vào trong modal.
- Các chip lọc Cấp độ (`Tất cả`, `A1`..`C2`) và Chủ đề (`Communication`, `Conversation`...) có chiều cao `34px` (< ngưỡng `44px` chuẩn touch).
- Các nút icon trên header (`dark_mode`, `notifications`, `account_circle`, `menu`) thiếu `aria-label`.

## Hành vi mong đợi (Expected Behavior)

- `aria-label` của nút `...` và các nút icon header được dịch đầy đủ theo ngôn ngữ `VI/EN`.
- Modal `Lesson options` hỗ trợ đóng bằng phím `Escape` và quản lý focus đúng chuẩn.
- Các chip lọc trên mobile đạt chiều cao tối thiểu `44px` để dễ chạm.

## Screenshot


## Mức độ ảnh hưởng (Impact)

- Giảm khả năng sử dụng cho người dùng trình đọc màn hình (screen reader), người dùng bàn phím và thao tác chạm trên thiết bị di động.
- Mức độ: Minor / Cosmetic.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158 (375x812 mobile/touch & 1440x900, VI & EN, Dark & Light)

## Thông tin bổ sung (Additional Information)

URL: https://elingo.pro/lessons
