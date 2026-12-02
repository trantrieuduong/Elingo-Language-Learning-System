### Mô tả (Description)
Tại màn hình kết quả cuối trận đấu `RANDOM` (`/battle/play/:matchId`), khi người chơi thắng và đạt đủ từ 3 câu đúng trở lên (hệ thống đã cộng +30 XP vào tổng XP), màn hình kết quả không hiển thị dòng `+30 XP`.

### Các bước tái hiện lỗi (Steps to Reproduce)
1. Đăng nhập tài khoản A và tài khoản B, tìm trận `RANDOM` chế độ Trắc nghiệm (`https://elingo.pro/battle`)
2. Chơi hết 10 vòng trận #317 sao cho tài khoản A thắng (`355` vs `253`) và trả lời đúng `3/10` câu (≥ 3 câu)
3. Quan sát màn hình kết quả cuối trận của tài khoản A (`/battle/play/317`) và đối chiếu với API `GET /api/v1/users/5/levels`

### Hành vi hiện tại (Current Behavior)
- Trên màn hình kết quả của tài khoản A chỉ hiển thị tiêu đề thắng, điểm số (`355` vs `253`), số câu đúng (`Correct 3/10`) và các nút `Play Again` / `View History` — **không** hiển thị dòng `+30 XP`.
- Trong khi đó, kiểm tra API `GET /api/v1/users/5/levels` xác nhận `totalXp` đã tăng từ `30` lên `65` (đã cộng XP).

### Screenshot
[ket-qua-victory-en-light-1440x900.png](./screenshots/ket-qua-victory-en-light-1440x900.png)

### Hành vi mong đợi (Expected Behavior)
Khi nhận được XP từ trận `RANDOM` (≥ 3 câu đúng), màn hình kết quả hiển thị rõ dòng `+30 XP` (hoặc `+10 XP` khi thua/hòa đủ 3 câu đúng).

### Mức độ ảnh hưởng (Impact)
- Người chơi không nhìn thấy phần thưởng XP nhận được ngay trên màn hình kết quả sau trận đấu.

### Môi trường kiểm thử (Environment)
- Hệ điều hành: Windows 11
- Trình duyệt: Chrome 158

### Thông tin bổ sung (Additional Information)
URL: https://elingo.pro/battle
Mức độ: Trung bình.
