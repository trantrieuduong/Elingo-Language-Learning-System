---
name: usecase-diagram
description: Dùng khi cần vẽ use case diagram (tổng quan actor + use case bằng hình) cho 1 module, dựa trên usecase specs trong docs/usecases/specs/. Kích hoạt bằng `/usecase-diagram --module <tên>`. Khác skill viết đặc tả use case (doc text chi tiết từng use case). Dùng PlantUML native (không phải Mermaid workaround) — package grouping, include/extend/generalization chuẩn UML.
allowed-tools: Read, Write, Edit, Bash, Glob, Grep
user-invocable: true
argument-hint: "[--module <tên>]"
---

# /usecase-diagram — Use Case Diagram theo module (PlantUML native)

## Goal

Tạo sơ đồ Use Case (`.puml`) bằng PlantUML native cho 1 module: actors (bên ngoài system) + use cases (bên trong system boundary, gom nhóm theo package khi có domain con) + relationships (`include`, `extend`, `generalization`). Phục vụ tài liệu báo cáo, kickoff stakeholder và system scope overview — KHÔNG phải detail flow (đó là usecase specs).

**Nguồn:** usecase specs trong `docs/usecases/specs/`. Diagram chỉ phản ánh những gì spec đã mô tả, không thêm actor/UC ngoài spec.

**Đầu ra** trong `docs/usecases/diagrams/`, đặt tên theo module:
- `{module}.puml` — **source** PlantUML (text, quản lý bằng git). Xem và xuất ảnh trực tiếp qua extension PlantUML trên IDE; sửa khi gọi lại skill (tự vào update mode).

## Cấu trúc & quy ước tên module

```text
docs/
├── business-rules.md
└── usecases/
    ├── specs/
    │   ├── admin/
    │   │   ├── community/  gamification/  lessons/  premium/
    │   │   ├── system-config/  tag/  users/  vocabulary/
    │   │   └── dashboard.md
    │   ├── auth/  battle/  community/  learning/
    │   └── premium/  speaking/  user/  vocabulary/
    └── diagrams/            ← đầu ra ({module}.puml)
```

| Nguồn spec | Tên module (= tên file đầu ra) |
|---|---|
| `specs/{module}/` (`auth`, `battle`, `community`, `learning`, `premium`, `speaking`, `user`, `vocabulary`) | `{module}` -> `docs/usecases/diagrams/auth.puml`, ... |
| `specs/admin/{sub}/` (`community`, `gamification`, `lessons`, `premium`, `system-config`, `tag`, `users`, `vocabulary`) | `admin-{sub}` -> `docs/usecases/diagrams/admin-users.puml`, ... |
| `specs/admin/dashboard.md` (file lẻ) | `admin-dashboard` -> `docs/usecases/diagrams/admin-dashboard.puml` |

Module `admin` không vẽ gộp 1 diagram: mỗi sub-module một diagram riêng.

## Tại sao dùng PlantUML thay vì Mermaid

Mermaid **không có cú pháp use-case-diagram gốc**, không gom use case thành package rõ ràng và không phân biệt `include`/`extend`/`generalization` bằng ký hiệu chuẩn. PlantUML có `actor`/`usecase`/`rectangle`/`package` **native** chuẩn UML, giảm đường cắt chéo và dễ xem/xuất ảnh trực tiếp qua extension PlantUML trên IDE.

## Constraints

- **L1 approval** trước Write — trình bày đường dẫn đầu ra + số actors + danh sách use cases + package grouping (nếu có) + relationships dự kiến để người dùng duyệt trước.
- **KHÔNG L3 iterate** — PlantUML không render trực tiếp trong khung chat. Người dùng review từ extension PlantUML trên IDE; cần sửa thì gọi lại skill và nêu phần cần đổi.
- **`--module` optional** — auto-detect từ ngữ cảnh/module đang làm; mơ hồ mới hỏi lại.
- **Module không tồn tại HOẶC thư mục/file spec của module không có spec nào -> REFUSE + route sang skill viết đặc tả use case (`usecase-specs-writer`)** — không có spec thật thì không tự bịa. **Có >= 1 file spec (kể cả chưa hoàn chỉnh) -> proceed.**
- **Mỗi UC trên diagram phải truy được về 1 file spec** — tên UC bám sát title trong spec; ghi đường dẫn/map file spec vào khối comment đầu file `.puml`. UC không có spec -> KHÔNG vẽ, báo người dùng thiếu spec.
- **Vẽ theo module** — 1 module = 1 diagram = 1 file `docs/usecases/diagrams/{module}.puml` theo bảng quy ước ở trên. Không gộp nhiều module vào 1 diagram.
- **Kiểm tra cú pháp trước khi hoàn tất** — rà soát kỹ cặp dấu `{}` / `""`, alias, hướng mũi tên, không để khoảng trắng thừa ngay trước `\n`; nếu máy có `plantuml` CLI thì chạy kiểm tra syntax.
- **System boundary BẮT BUỘC** — mọi use case nằm trong 1 `rectangle "<Tên nghiệp vụ tiếng Việt>" { ... }` (ví dụ `rectangle "Quản lý người dùng"`); actor đặt bên ngoài.
- **Ngắt dòng tên UC** — tên UC bằng tiếng Việt (trừ khi người dùng yêu cầu tiếng Anh). Với tên UC dài, dùng `\n` để ngắt dòng hợp lý (không để khoảng trắng ngay trước `\n`) giúp hình oval gọn, dễ đọc khi đưa vào báo cáo.
- **Package theo domain/subsystem THẬT, KHÔNG theo ngưỡng số** — chỉ chia `package` khi có domain con thật (vd: người dùng cuối vs quản trị, hoặc các nhóm chức năng tách biệt rõ). KHÔNG chia cơ học chỉ vì số lượng UC. Ít domain -> 1 `rectangle` boundary duy nhất là đủ.
- **Relationship phải có rationale** — KHÔNG tự bịa `include`/`extend`/`generalization`. Mặc định chỉ vẽ liên kết Actor ↔ UC + system boundary. Chỉ thêm relationship khi spec chứng minh và ghi rõ lý do (kèm extension point nếu là `extend`) ở comment đầu file. Hai trường hợp thường gặp: **mẫu Xem → thao tác** (dùng `extend`, xem mục bên dưới) và `include` cho hành vi con bắt buộc, dùng lại ở nhiều UC.
- **Nối Actor vào UC gốc, không nối vào UC mở rộng** — Actor chỉ nối tới UC gốc (base) mà actor chủ động khởi tạo (UC xem, hoặc UC độc lập không thuộc quan hệ nào). KHÔNG nối Actor tới UC là **nguồn của `<<extend>>`** hay **đích của `<<include>>`**.
- **Diagram selection** — nếu module chỉ 1 actor + 1 use case -> cảnh báo "rất đơn giản, có thể bỏ qua nếu không cần thiết".

## Mẫu quan hệ Xem → thao tác (CRUD khởi từ màn hình xem)

Áp dụng khi spec cho thấy các thao tác (tạo, sửa, xóa, đổi trạng thái, khóa/mở khóa, sắp xếp thứ tự, đặt lại mật khẩu, dọn dẹp...) được khởi từ màn hình danh sách/tìm kiếm/chi tiết của đối tượng (nút thao tác ngay trên màn hình đó).

- **UC xem là UC gốc (base)**; Actor nối tới UC xem.
- **Mỗi thao tác là UC mở rộng**: `Thao tác ..> Xem : <<extend>>` (mũi tên từ thao tác sang UC xem). Actor KHÔNG nối trực tiếp tới thao tác.
- **Lý do (rationale)**: tại màn hình xem, actor có thể thực hiện thao tác hoặc không; UC xem vẫn trọn vẹn khi không có thao tác nào — đúng định nghĩa `extend` (tùy chọn, chỉ xảy ra trong hoàn cảnh cụ thể).
- **KHÔNG dùng `include` cho quan hệ thao tác → xem**: xem không phải bước bắt buộc để hoàn thành thao tác.
- **Extension point**: mỗi `extend` ghi điều kiện kích hoạt ở comment đầu file (vd "chọn Thêm mới trên danh sách", "chọn Khóa trên một người dùng"), trích file spec nguồn.
- **Thao tác trên đối tượng con** (vd chủ đề trong bộ từ, thẻ trong chủ đề) extend UC xem chứa nó, chỉ khi spec có UC xem tương ứng.
- **Khi KHÔNG áp dụng**: thao tác khởi từ chỗ khác (menu riêng, tác vụ nền, tích hợp), hoặc đối tượng không có UC xem trong spec -> Actor nối thẳng tới UC đó, không dùng `extend`, KHÔNG bịa thêm UC xem.
- `include` chỉ dùng cho hành vi con **bắt buộc** để UC gốc hoàn thành và **dùng lại ở nhiều UC** (vd xác thực email trong đăng ký), không dùng cho quan hệ xem/thao tác.

## Inputs

```text
/usecase-diagram --module <tên>    # vd: auth, learning, admin-users, admin-dashboard; tự vào update mode nếu {module}.puml đã có
/usecase-diagram --module admin    # hỏi vẽ sub-module nào, hoặc vẽ từng sub-module riêng
/usecase-diagram                   # auto-detect theo ngữ cảnh, mơ hồ thì hỏi
```

## Approach

1. **Resolve module** — lấy từ `--module` nếu có; nếu không thì auto-detect hoặc hỏi lại. Map tên module sang nguồn spec theo bảng quy ước (`admin-{sub}` -> `docs/usecases/specs/admin/{sub}/`, `admin-dashboard` -> `docs/usecases/specs/admin/dashboard.md`).
   - **Module KHÔNG tồn tại HOẶC không có file spec nào** -> từ chối tường minh và hướng dẫn chạy `usecase-specs-writer` trước. KHÔNG tự tạo spec.
   - **Có >= 1 file spec** -> tiếp tục.
2. **Validate existing** — nếu `docs/usecases/diagrams/{module}.puml` đã tồn tại -> tự chuyển sang update mode, đối chiếu spec hiện tại (UC mới/đổi tên/bị xóa, actor đổi) và báo người dùng biết đang cập nhật. Nếu `.puml` cũ dùng `include` (thao tác → xem) hoặc nối Actor thẳng vào thao tác, chuyển sang mẫu Xem → thao tác (`extend` + Actor nối UC xem).
3. **Đọc usecase specs của module** (chỉ trong phạm vi module):
   - Liệt kê toàn bộ file `.md` trong thư mục spec của module (hoặc file lẻ với `admin-dashboard`).
   - Trích xuất: **title UC**, **actor chính / actor phụ**, mục tiêu, luồng chính, luồng thay thế/ngoại lệ, điều kiện kích hoạt, **điểm khởi đầu** (thao tác bắt đầu từ màn hình/UC xem nào, hay độc lập).
   - Gom thành bảng nháp: `UCn | Tên UC | Actor | Khởi từ (UC xem nào / độc lập) | File spec`.
4. **Classify actors**:
   - Primary (tác nhân chính khởi tạo UC) — vd `Người dùng`, `Quản trị viên`.
   - Secondary (hỗ trợ / nhận kết quả).
   - System (dịch vụ bên ngoài khi spec nêu rõ vai trò tương tác) — vd `Dịch vụ Google`, `Dịch vụ Email`.
5. **Identify relationships**:
   - **Xem → thao tác**: theo mẫu ở mục trên — `Thao tác ..> Xem : <<extend>>`, ghi rationale + extension point + trích spec.
   - `include`: `Base ..> Included : <<include>>` — hành vi của UC con luôn bắt buộc để UC gốc hoàn thành và dùng lại ở nhiều UC.
   - `extend` (ngoài mẫu Xem → thao tác): `Extending ..> Base : <<extend>>` — hành vi có điều kiện chèn vào base; base vẫn trọn vẹn khi extension không xảy ra.
   - `generalization`: `Specific --|> General` — kế thừa/chuyên biệt hóa thật.
   - **Không nối mũi tên từ Actor** tới UC là nguồn của `<<extend>>` hoặc đích của `<<include>>`; Actor nối tới UC gốc (UC xem hoặc UC độc lập).
   - **Mỗi relationship đều phải ghi rationale + trích nguồn spec** trong comment đầu file; `extend` ghi thêm extension point.
6. **System boundary + package**:
   - Đặt tất cả UC trong `rectangle "<Tên nghiệp vụ tiếng Việt>" { ... }`.
   - Chia `package` bên trong boundary chỉ khi có domain con thật (tối đa 1 tầng package). Đặt mỗi UC xem cùng các thao tác `extend` nó vào chung 1 `package` để hạn chế mũi tên `<<extend>>` cắt chéo giữa các package.
7. **L1 plan preview** — trình bày gọn cho người dùng duyệt trước khi tạo/sửa file: đường dẫn `docs/usecases/diagrams/{module}.puml`, số actors, bảng UC, boundary/package, relationships dự kiến (UC xem nào là base của những thao tác nào).
8. **Write** `docs/usecases/diagrams/{module}.puml` (theo công thức PlantUML bên dưới), rà soát cú pháp và xuất báo cáo tóm tắt.
9. **Module `admin` chọn "tất cả"** — lặp các bước trên cho từng sub-module (kèm `admin-dashboard`).

## PlantUML syntax reference (native use case diagram)

```plantuml
@startuml admin-users
' Module: admin-users
' Spec nguồn: docs/usecases/specs/admin/users/
' Map UC -> spec:
'   UC1 = view-users.md
'   UC2 = lock-user.md
'   UC3 = unlock-user.md
'   UC4 = reset-user-password.md
' Actors:
'   Admin ("Quản trị viên") | Primary | Xuất hiện ở cả 4 file spec
' Relationships (mẫu Xem -> thao tác: UC1 là base, Actor chỉ nối UC1):
'   UC2 ..> UC1 : <<extend>> | Khóa tài khoản là thao tác tùy chọn tại màn hình danh sách/chi tiết người dùng | Extension point: chọn "Khóa" trên một người dùng (lock-user.md)
'   UC3 ..> UC1 : <<extend>> | Mở khóa là thao tác tùy chọn tại màn hình danh sách/chi tiết người dùng | Extension point: chọn "Mở khóa" trên người dùng đang bị khóa (unlock-user.md)
'   UC4 ..> UC1 : <<extend>> | Đặt lại mật khẩu là thao tác tùy chọn tại màn hình chi tiết người dùng | Extension point: chọn "Đặt lại mật khẩu" (reset-user-password.md)
' (tên file spec và nội dung trên chỉ là ví dụ — dùng đúng tên file spec thật)
left to right direction
skinparam packageStyle rectangle

actor "Quản trị viên" as Admin

rectangle "Quản lý người dùng" {
  usecase "Xem danh sách, tìm kiếm/lọc\nvà xem chi tiết người dùng" as UC1
  usecase "Khóa tài khoản người dùng" as UC2
  usecase "Mở khóa tài\nkhoản người dùng" as UC3
  usecase "Đặt lại mật khẩu\ncho người dùng" as UC4
}

Admin --> UC1

UC1 <.. UC2 : <<extend>>
UC1 <.. UC3 : <<extend>>
UC1 <.. UC4 : <<extend>>
@enduml
```

### Quy ước cú pháp & đặt tên

- `@startuml {module}` khớp tên file (kebab-case không có `.puml`, ví dụ `@startuml admin-users`, `@startuml auth`).
- `left to right direction` và `skinparam packageStyle rectangle` để bố cục ngang rõ ràng.
- **Actor**: `actor "Tên tiếng Việt" as Alias` (đặt NGOÀI `rectangle` boundary, kể cả external system actor).
- **System boundary**: `rectangle "<Tên nghiệp vụ tiếng Việt>" { ... }` (không dùng tiền tố `System: ...`).
- **Use case**: `usecase "Tên UC" as UCn`, dùng `\n` ngắt dòng hợp lý cho tên dài (không để khoảng trắng ngay trước `\n`), giữ hình oval gọn chỉ ghi tên UC.
- **Association Actor ↔ UC**:
  - Dùng `Actor --> UCn` (mũi tên từ actor sang UC chủ động kích hoạt; giữ nhất quán trong cùng sơ đồ, hoặc `Actor -- UCn` nếu người dùng yêu cầu chuẩn UML không hướng).
  - Chỉ nối tới **UC gốc**: UC xem (base của mẫu Xem → thao tác) hoặc UC độc lập. **Không nối** Actor tới UC là **nguồn của `<<extend>>`** (UC thao tác mở rộng) hay **đích của `<<include>>`**.
- **`extend`**: `Base <.. Extending : <<extend>>` hoặc `Extending ..> Base : <<extend>>` (mũi tên đi từ UC mở rộng sang UC gốc; ưu tiên viết `Base <.. Extending` khi dùng `left to right direction` để `Base` nằm bên trái cạnh `Actor`, tránh cắt chéo). Extension point ghi ở comment đầu file; trên hình giữ oval gọn, chỉ thêm `note on link` khi có ≤ 3 `extend` hoặc người dùng yêu cầu, tránh rối.
- **`include`**: `Base ..> Included : <<include>>` (mũi tên đi từ UC gốc sang UC được gọi). Chỉ cho hành vi con bắt buộc và dùng lại.
- **`generalization`**: `Specific --|> General`.
- **Package**: chỉ dùng `package "Tên nhóm" { ... }` bên trong `rectangle` khi có domain con thật; không lồng package nhiều tầng. Nên gộp UC xem cùng các thao tác `extend` nó vào chung 1 `package` để hạn chế mũi tên bắc ngang giữa nhiều package.

## Output Report

Sau khi ghi file `.puml`, báo ngắn gọn cho người dùng:
- Đường dẫn file đã tạo/cập nhật: `docs/usecases/diagrams/{module}.puml`
- Nguồn spec: `docs/usecases/specs/...` (số lượng file)
- Thống kê: `Actors`, `Use cases`, `Packages`, `Relationships` (tách số `extend` / `include` / `generalization`)
- Nhắc người dùng mở `.puml` bằng extension PlantUML trên IDE để xem trực tiếp hoặc xuất ảnh cho báo cáo; cần chỉnh sửa thì gọi lại `/usecase-diagram --module {module}`.

## Gotchas

- **Module/spec hoàn toàn không tồn tại** — từ chối và hướng dẫn dùng `usecase-specs-writer`; KHÔNG tự tạo spec, KHÔNG bịa actor/use case.
- **Tên file theo module** — đặt đúng `{module}.puml` theo bảng quy ước (`admin-{sub}.puml`, `admin-dashboard.puml`) để lần gọi sau nhận diện đúng update mode.
- **Lệch giữa spec và diagram** — khi spec đổi (thêm/đổi tên/xóa UC), gọi lại `/usecase-diagram --module <tên>` để cập nhật `.puml`.
- **Include ngược nghĩa cho thao tác → xem** — "Tạo/Sửa/Xóa include Xem" nghĩa là mọi thao tác đều bao gồm bước xem, và kéo theo Actor nối thẳng vào thao tác. Đúng ngữ nghĩa là thao tác `extend` UC xem, Actor nối UC xem.
- **Extend sai chỗ** — chỉ dùng cho thao tác thật sự khởi từ màn hình xem theo spec. Không có UC xem trong spec thì Actor nối thẳng thao tác, không bịa UC xem để có chỗ extend.
- **Extend thiếu điều kiện** — mỗi `extend` phải có extension point (điều kiện kích hoạt) trong comment; không ghi được thì không vẽ `extend`.
- **Quá nhiều use cases (>10)** vẫn rối dù đã chia package — cân nhắc tách thành 2 diagram theo nhóm tác nhân/miền con lớn.
- **Diagram chỉ thể hiện scope và quan hệ mức tổng quan** — luồng chi tiết từng bước nằm ở file đặc tả và sequence diagram.