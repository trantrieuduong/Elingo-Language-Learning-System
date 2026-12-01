---
name: Bug Report
about: Báo cáo lỗi trong hệ thống Elingo
title: "[BUG] Nhập chuỗi tìm kiếm dài (~120 ký tự) gây lỗi HTTP 400 và hiển thị vùng trống không có thông báo"
labels: bug
assignees: ""
---

## Mô tả

Ô tìm kiếm bộ từ trên trang `/decks` không giới hạn độ dài đầu vào. Khi người dùng nhập chuỗi dài (120 ký tự), backend trả về HTTP `400` nhưng giao diện không hiển thị trạng thái rỗng (empty state) hay thông báo lỗi, chỉ để lại vùng danh sách trống.

## Các bước tái hiện lỗi (Steps to Reproduce)

1. Mở trang `http://localhost:5173/decks`.
2. Nhập chuỗi gồm 120 ký tự chữ `a` vào ô tìm kiếm `Tìm kiếm theo tên bộ từ vựng...`.
3. Chờ debounce gọi API `GET /api/v1/decks`.

## Hành vi hiện tại (Current Behavior)

- API `GET http://localhost:8080/api/v1/decks?page=1&size=9&ownerType=SYSTEM&q=aaaa...` trả về **HTTP 400** (`AxiosError: Yêu cầu không hợp lệ.`).
- Giao diện danh sách bộ từ chỉ hiển thị khoảng trắng trống, không có thông báo *"Không tìm thấy bộ từ vựng"* hay thông báo giới hạn ký tự tìm kiếm.

## Hành vi mong đợi (Expected Behavior)

- Giới hạn `maxLength` hợp lý trên ô tìm kiếm (khớp với validation của backend, ví dụ 100 ký tự) hoặc hiển thị thông báo lỗi / empty state thân thiện khi API trả về lỗi 400.

## Screenshot

Không áp dụng (quan sát trên Network và DOM).

## Mức độ ảnh hưởng (Impact)

- Gây trải nghiệm khó hiểu khi người dùng dán nhầm đoạn văn bản dài vào ô tìm kiếm.
- Mức độ: **Minor**

## Môi trường kiểm thử (Environment)

- Hệ điều hành: Windows
- Trình duyệt: Chrome (DevTools MCP), viewport `1440x900`
- Ngôn ngữ / Theme: `vi` / `Light`
- Tài khoản QA: `qa0001` (Free)

## Thông tin bổ sung (Additional Information)

URL: `http://localhost:5173/decks`
API liên quan: `GET http://localhost:8080/api/v1/decks?page=1&size=9&ownerType=SYSTEM&q=...` (`400`)
