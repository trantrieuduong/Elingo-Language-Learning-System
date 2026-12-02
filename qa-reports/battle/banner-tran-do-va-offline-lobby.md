### Mô tả (Description)
Khi đang ở trong màn thi đấu `/battle/play/:matchId` và bấm trực tiếp liên kết trên Header về sảnh `/battle` ("Đấu trường từ vựng"), sảnh không hiển thị banner `"You have an active match"` để người chơi quay lại trận đấu.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Bắt đầu trận đấu giữa tài khoản A và tài khoản B (`/battle/play/:matchId`)
2. Tại tài khoản A, bấm trực tiếp mục `Đấu trường từ vựng` (`/battle`) trên Header để rời màn thi đấu về sảnh
3. Quan sát sảnh `/battle` của tài khoản A

### Hành vi hiện tại (Current Behavior)
Sảnh `/battle` **không** hiển thị banner `"You have an active match"` (chỉ khi đi vòng qua trang khác như `/leaderboard` rồi mới quay lại `/battle` thì banner mới hiện).

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
Khi rời màn thi đấu về thẳng `/battle` qua Header (trong thời gian chờ kết nối lại), sảnh vẫn hiển thị banner `"You have an active match"` kèm nút quay lại trận và khóa các nút tìm trận/tạo phòng/vào phòng.

### Mức độ ảnh hưởng (Impact)
- Người chơi lỡ bấm về sảnh `/battle` từ Header khi đang thi đấu không thấy nút quay lại trận và bị xử thua `FORFEIT` sau 15 giây.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/battle
Mức độ: Trung bình.
Nguyên nhân ghi nhận từ code: `BattleSocketProvider` bọc chung cả `/battle/play/:matchId` và `/battle` nên không bị unmount khi chuyển trực tiếp giữa 2 route này, khiến `status` giữ nguyên trạng thái đang chơi và `activeMatchId` vẫn là `null`.
