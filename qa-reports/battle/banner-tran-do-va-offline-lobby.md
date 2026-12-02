### Mô tả (Description)
Khi đang ở trong màn thi đấu `/battle/play/:matchId` và bấm trực tiếp liên kết trên Header về sảnh `/battle` ("Đấu trường từ vựng"), banner `"You have an active match"` không hiển thị để người chơi quay lại trận; ngoài ra khi đi vòng từ trang khác về `/battle`, banner trận dở có hiện nhưng không có đồng hồ đếm ngược số giây còn lại (trong khi đối thủ thấy đếm ngược).

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Bắt đầu trận đấu giữa tài khoản A và tài khoản B (`/battle/play/:matchId`)
2. Tại tài khoản A, bấm trực tiếp mục `Đấu trường từ vựng` (`/battle`) trên Header để rời màn thi đấu về sảnh
3. Quan sát sảnh `/battle` của tài khoản A
4. (Trường hợp phụ) Lặp lại bằng cách bấm sang trang khác (ví dụ `/leaderboard`) rồi mới quay lại `/battle` và quan sát nội dung banner của A so với banner đối thủ của B

### Hành vi hiện tại (Current Behavior)
- Khi bấm trực tiếp về `/battle` từ `/battle/play/:matchId`: sảnh **không** hiển thị banner `"You have an active match"` (do `BattleSocketProvider` không bị unmount khi chuyển giữa `/battle/play/:matchId` và `/battle`, khiến `status` vẫn giữ trạng thái đang chơi và `activeMatchId` vẫn là `null`).
- Khi đi vòng qua trang khác rồi về `/battle`: banner có hiện `"You have an active match — Return soon, or you will forfeit the match."` cùng nút `Continue`, nhưng không có số giây đếm ngược đồng bộ với đối thủ.

### Screenshot
Chưa có

### Hành vi mong đợi (Expected Behavior)
- Dù rời màn thi đấu bằng cách về thẳng `/battle` hay đi qua trang khác rồi quay lại `/battle`, sảnh đều hiển thị banner `"You have an active match"` kèm số giây chờ còn lại đồng bộ với đối thủ và nút quay lại trận.

### Mức độ ảnh hưởng (Impact)
- Người chơi lỡ bấm về sảnh `/battle` từ Header khi đang thi đấu không thấy nút quay lại trận và bị xử thua `FORFEIT` sau 15 giây.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/battle
Mức độ: Trung bình.
Ghi nhận thêm khi bật DevTools Network `Offline` ~2 giây tại `/battle`: các nút `Find Match`, `Create Room`, `Join Room` chưa chuyển sang khóa ngay.
