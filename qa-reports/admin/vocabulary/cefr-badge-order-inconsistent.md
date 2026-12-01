---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Thứ tự hiển thị các badge trình độ CEFR không nhất quán và thay đổi giữa các lần tải"
labels: bug
assignees: ""
---

## Mô tả

Danh sách các badge trình độ CEFR trên cột `TRÌNH ĐỘ CEFR` của bảng (và trong trang chi tiết) không được sắp xếp theo thứ tự cố định (A1 -> A2 -> B1 -> B2 -> C1 -> C2), dẫn đến bị đảo ngược và tự thay đổi giữa các lần fetch API.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/admin/decks`.
2. Quan sát cột `TRÌNH ĐỘ CEFR` của các bộ từ `Superman`, `3000 Oxford Vocabulary B1`, `5000 Oxford Vocabulary C1`.
3. Vào trang chi tiết của `Superman` rồi quay lại trang danh sách và quan sát lại thứ tự badge.

## Hành vi hiện tại (Current Behavior)

- Lần tải đầu: `Superman` hiển thị `B1, A2`; `3000 Oxford Vocabulary B1` hiển thị `B1, A2`; `5000 Oxford Vocabulary C1` hiển thị `C1, B2`.
- Sau khi vào chi tiết quay lại: `Superman` và `3000 Oxford Vocabulary B1` đổi thành `A2, B1`, trong khi `5000 Oxford Vocabulary C1` vẫn hiển thị `C1, B2`.

## Hành vi mong đợi (Expected Behavior)

Các badge CEFR phải luôn được sắp xếp theo thứ tự chuẩn tăng dần (`A1`, `A2`, `B1`, `B2`, `C1`, `C2`) ổn định ở mọi lần tải.

## Screenshot

Chưa đính kèm được file ảnh do giới hạn quyền ghi file của Chrome DevTools MCP (`Access denied` khi lưu ra ngoài workspace root của MCP).

## Mức độ ảnh hưởng (Impact)

- Mức độ: **Minor**
- Gây thiếu nhất quán về mặt thị giác trên bảng dữ liệu.

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (qua Chrome DevTools MCP)
- Viewport: 1440x900
- Ngôn ngữ: vi
- Theme: Sáng (Light)

## Thông tin bổ sung (Additional Information)

URL: http://localhost:5173/admin/decks
