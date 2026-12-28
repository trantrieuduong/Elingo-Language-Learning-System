# Elingo

Elingo là nền tảng học ngoại ngữ trực tuyến tích hợp nhiều phương pháp luyện tập (Flashcard, Lesson, Dictation, Shadowing), tương tác thời gian thực (Battle đối kháng, phòng luyện nói Speaking Room), cộng đồng học tập và hệ thống gamification (XP, cấp độ, chuỗi ngày học, huy hiệu, bảng xếp hạng).

- **Website chính thức:** [https://elingo.pro](https://elingo.pro)
- **Kho mã nguồn:** [trantrieuduong/Elingo-Language-Learning-System](https://github.com/trantrieuduong/Elingo-Language-Learning-System)

---

## 1. Tổng quan dự án

Hệ thống được thiết kế theo kiến trúc tách biệt gồm các thành phần chính sau:

| Thành phần | Công nghệ chính | Vai trò |
| --- | --- | --- |
| `backend/` | Spring Boot 4.1.1 (Java 21, Maven), MySQL 9.7, Redis 7, WebSocket/STOMP, JWT, Google OAuth, Cloudflare R2 (AWS S3 SDK), Swagger/OpenAPI, ffmpeg | API REST và WebSocket thời gian thực, xử lý nghiệp vụ học tập, gamification theo hướng sự kiện (event-driven), phân quyền và lưu trữ media. |
| `frontend/` | React 19, Vite 8, JavaScript, Vanilla CSS (Liquid Glass Minimalism), Axios, i18next, `@stomp/stompjs`, `@huggingface/transformers` | Giao diện người dùng và trang quản trị (SPA), triển khai qua Cloudflare (Wrangler). |
| `moderation-service/` | Python 3.11, FastAPI, Uvicorn, PyTorch (CPU), Transformers (`nd-khoa/vihsd-uit-visobert-v2`) | Dịch vụ nội bộ kiểm duyệt nội dung văn bản tiếng Việt bằng mô hình ViSoBERT. |

### Các phân hệ chức năng chính

Backend và Frontend được tổ chức song song theo từng module nghiệp vụ:

- **auth**: Đăng ký, đăng nhập (JWT, Google OAuth), làm mới token, quên/đặt lại mật khẩu, xác thực email.
- **user**: Hồ sơ cá nhân, cài đặt tài khoản, theo dõi người dùng.
- **vocabulary**: Quản lý bộ từ vựng (deck), từ vựng và tiến độ ôn tập.
- **learning**: Bốn phân hệ luyện tập độc lập dùng chung dữ liệu bài học/bộ từ:
  - `flashcard`: Ôn tập thẻ từ vựng.
  - `lesson`: Bài học theo cấu trúc và đoạn nội dung.
  - `dictation`: Luyện nghe chép chính tả.
  - `shadowing`: Luyện nói nhại theo audio.
- **gamification**: Hệ thống thưởng dựa trên sự kiện (event-driven) từ các module học tập (XP, cấp độ, streak, bảng xếp hạng).
- **progress**: Tổng hợp thống kê học tập (chỉ đọc dữ liệu từ các module khác, tách biệt khỏi `gamification`).
- **battle**: Thi đấu đối kháng thời gian thực qua WebSocket/STOMP.
- **speaking**: Phòng luyện nói thời gian thực (signaling WebRTC).
- **community**: Bài đăng, bình luận, tương tác cộng đồng kết hợp kiểm duyệt tự động qua `moderation-service`.
- **notification**: Thông báo hệ thống và thông báo thời gian thực.
- **premium**: Quản lý gói dịch vụ, nâng cấp và thanh toán.
- **report**: Báo cáo nội dung vi phạm.
- **admin**: Quản trị người dùng, nội dung, từ vựng, báo cáo, gói dịch vụ, bảng điều khiển thống kê và audit log.

---

## 2. Thành viên thực hiện

| Họ và tên | MSSV | GitHub |
| --- | --- | --- |
| **TRẦN TRIỀU DƯƠNG** | `23110200` | [https://github.com/trantrieuduong](https://github.com/trantrieuduong) |
| **VĂN PHÚ HIỀN** | `23110213` | [https://github.com/VanPhuHien](https://github.com/VanPhuHien) |
| **VÕ LÊ KHÁNH DUY** | `23110196` | [https://github.com/VoLeKhanhDuy-2005](https://github.com/VoLeKhanhDuy-2005) |

---

## 3. Yêu cầu dự án

### Môi trường phát triển (Local)

- **Backend (`backend/`)**
  - Java **21** (JDK 21)
  - Maven (hoặc sử dụng `mvnw` / `mvnw.cmd` có sẵn trong thư mục `backend/`)
  - **MySQL** (bộ mã hóa `utf8mb4`, collation `utf8mb4_unicode_ci`)
  - **Redis** (lưu cache, phiên/token)
  - **ffmpeg** (cần thiết nếu chạy các luồng xử lý video ở local; trong Docker image đã cài sẵn)
  - Các biến môi trường cấu hình kết nối DB, Redis, JWT, Google OAuth, Mail SMTP, Cloudflare R2 và Moderation Service.

- **Frontend (`frontend/`)**
  - **Node.js** và **npm**
  - Cấu hình biến môi trường trong `.env` dựa trên `frontend/.env.example` (tiền tố `VITE_`).

- **Moderation Service (`moderation-service/`)**
  - **Python 3.11+** (khuyến nghị dùng môi trường ảo `.venv`)
  - Hoặc chạy thông qua **Docker** (tải sẵn mô hình HuggingFace khi build image).

### Môi trường triển khai (Production)

Cấu hình `backend/docker-compose.yml` hiện được tối ưu cho VPS Ubuntu 24.04 với thông số tối thiểu:

- **CPU:** 2 vCPU
- **RAM:** 8 GB (ngân sách container khoảng 6.6 GB: MySQL `1536m`, Redis `512m`, Backend `2560m`, Moderation Service `2g`, Nginx `128m`)
- **Ổ cứng:** 40 GB SSD
- **Phần mềm:** Docker, Docker Compose, Nginx (reverse proxy), `rclone` (sao lưu lên Cloudflare R2).

Chi tiết quy trình triển khai và vận hành xem tại [docs/deploy.md](docs/deploy.md).

---

## 4. Cấu trúc dự án

```text
Elingo-Language-Learning-System/
├── backend/                        # Mã nguồn Backend (Spring Boot 4.1.1, Java 21, Maven)
│   ├── src/
│   │   ├── main/java/com/elingo/
│   │   │   ├── admin/              # Quản trị hệ thống & audit log
│   │   │   ├── auth/               # Xác thực JWT, Google OAuth, OTP
│   │   │   ├── battle/             # Thi đấu đối kháng (WebSocket/STOMP)
│   │   │   ├── common/             # ApiResponse, exception handler, event, util
│   │   │   ├── community/          # Bài đăng, bình luận cộng đồng
│   │   │   ├── config/             # Cấu hình Spring, Security, Redis, WebSocket...
│   │   │   ├── file/               # Tải lên/lưu trữ file (Cloudflare R2)
│   │   │   ├── gamification/       # XP, level, streak (event-driven)
│   │   │   ├── learning/           # Luyện tập: dictation, flashcard, lesson, shadowing
│   │   │   ├── notification/       # Thông báo
│   │   │   ├── premium/            # Gói dịch vụ & thanh toán
│   │   │   ├── progress/           # Thống kê tiến độ học tập
│   │   │   ├── report/             # Báo cáo vi phạm
│   │   │   ├── speaking/           # Phòng luyện nói (WebRTC signaling)
│   │   │   ├── user/               # Hồ sơ người dùng
│   │   │   └── vocabulary/         # Từ vựng và bộ thẻ (deck)
│   │   └── test/                   # Unit test & Integration test (JUnit 5, Mockito, H2)
│   ├── nginx/                      # Cấu hình reverse proxy Nginx (default.conf)
│   ├── ops/                        # Script vận hành: backup, giám sát, đẩy log, thông báo
│   ├── docker-compose.yml          # Khởi chạy MySQL, Redis, Moderation, Backend, Nginx
│   ├── Dockerfile                  # Build đa tầng (JDK 21 -> JRE 21 + ffmpeg)
│   └── pom.xml                     # Cấu hình Maven, dependencies, JaCoCo, Sonar
│
├── frontend/                       # Mã nguồn Frontend (React 19, Vite 8, JavaScript)
│   ├── docs/                       # Quy chuẩn FE: conventions, design system, routes, components
│   ├── src/
│   │   ├── context/                # Trạng thái toàn cục (AuthContext, ThemeContext...)
│   │   ├── hooks/                  # Custom hooks
│   │   ├── locales/                # Tệp ngôn ngữ i18n
│   │   ├── modules/                # Các phân hệ tương ứng với backend
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   ├── battle/
│   │   │   ├── community/
│   │   │   ├── gamification/
│   │   │   ├── home/
│   │   │   ├── learning/           # dictation, flashcard, lesson, shadowing
│   │   │   ├── notification/
│   │   │   ├── premium/
│   │   │   ├── progress/
│   │   │   ├── report/
│   │   │   ├── speaking/
│   │   │   ├── user/
│   │   │   └── vocabulary/
│   │   ├── services/               # apiClient (Axios singleton) và các service dùng chung
│   │   ├── utils/                  # Tiện ích
│   │   ├── App.jsx
│   │   ├── i18n.js
│   │   └── main.jsx
│   ├── tests/                      # Unit test & Integration test (Vitest, RTL, MSW)
│   ├── .storybook/                 # Cấu hình Storybook
│   ├── package.json                # Dependencies & scripts
│   ├── vite.config.js
│   ├── vitest.config.js
│   └── wrangler.jsonc              # Cấu hình triển khai SPA (Cloudflare)
│
├── moderation-service/             # Dịch vụ kiểm duyệt nội dung AI (FastAPI + ViSoBERT)
│   ├── app/
│   │   ├── classifier.py           # Nạp mô hình & phân loại văn bản
│   │   ├── config.py               # Cấu hình biến môi trường
│   │   ├── main.py                 # Khởi tạo ứng dụng FastAPI
│   │   ├── routes.py               # Endpoint nội bộ (/health, /v1/moderate/text)
│   │   └── schemas.py              # Pydantic schemas
│   ├── tests/                      # Test API & classifier (pytest)
│   ├── Dockerfile
│   └── requirements.txt
│
├── docs/                           # Tài liệu thiết kế và vận hành dự án
│   ├── backend/                    # Quy tắc vòng đời thẻ từ, tải lên file
│   ├── diagrams/                   # Sơ đồ hệ thống, deployment, ERD, flowchart, sequence diagram
│   ├── project-architecture/       # Kiến trúc chi tiết Backend & Frontend
│   ├── usecases/                   # Sơ đồ & đặc tả Use Case theo từng module
│   ├── business-rules.md           # Quy tắc nghiệp vụ
│   ├── database-schema.md          # Thiết kế cơ sở dữ liệu MySQL
│   ├── database-tables-description.md
│   └── deploy.md                   # Hướng dẫn triển khai VPS & vận hành
│
├── .github/
│   ├── workflows/                  # Pipeline CI/CD (dev/main cho backend, frontend, moderation-service)
│   ├── ISSUE_TEMPLATE/             # Mẫu báo cáo lỗi
│   └── COMMIT_CONVENTION.md        # Quy ước commit
├── .agents/                        # Quy tắc và kỹ năng hỗ trợ quy trình làm việc nhóm
├── .gitleaks.toml                  # Cấu hình quét bí mật (secrets)
└── README.md
```

---

## 5. Hướng dẫn chạy nhanh (Local)

### Backend

```bash
cd backend
./mvnw spring-boot:run
```

Các lệnh hữu ích khác:

```bash
./mvnw test                                 # Chạy toàn bộ test (kèm báo cáo JaCoCo)
./mvnw test -Dtest=ClassName#methodName     # Chạy một phương thức test cụ thể
./mvnw clean package                        # Đóng gói file JAR
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Các lệnh hữu ích khác:

```bash
npm run build            # Build bản production vào thư mục dist/
npm run preview          # Xem thử bản production
npm run lint             # Kiểm tra mã nguồn bằng oxlint
npm run check-format     # Kiểm tra định dạng bằng Prettier
npm run test:run         # Chạy toàn bộ test với Vitest
npm run test:coverage    # Chạy test và xuất báo cáo coverage
npm run storybook        # Khởi chạy Storybook tại cổng 6006
```

### Moderation Service

```bash
cd moderation-service
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1
```

---

## 6. Tài liệu tham khảo nội bộ

- [Kiến trúc Backend](docs/project-architecture/backend-architecture.md)
- [Kiến trúc Frontend](docs/project-architecture/frontend-architecture.md)
- [Thiết kế cơ sở dữ liệu (MySQL)](docs/database-schema.md)
- [Quy tắc nghiệp vụ](docs/business-rules.md)
- [Hướng dẫn triển khai VPS](docs/deploy.md)
- [Quy chuẩn Frontend](frontend/docs/FE_CONVENTIONS.md)
- [Hệ thống thiết kế giao diện (Design System)](frontend/docs/FE_DESIGN_SYSTEM.md)
- [Quy ước Commit](.github/COMMIT_CONVENTION.md)
