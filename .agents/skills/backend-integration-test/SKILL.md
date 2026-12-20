---
name: backend-integration-test
description: Viết integration test (Spring Boot Test + MockMvc + H2 + JUnit 5) cho backend Elingo theo đúng convention và hạ tầng của dự án - kế thừa BaseIntegrationTest, dùng IntegrationTestConfig làm nguồn mock RedisService chính, dùng tools.jackson.databind.ObjectMapper, kiểm chứng Security/JWT, Validation, DB state, GlobalExceptionHandler, Domain Events và Admin Audit. Dùng skill này bất cứ khi nào user nhắc tới viết integration test, test end-to-end API, test controller + DB, "*IntegrationTest", hoặc bổ sung kiểm thử tích hợp cho module/feature phía backend. Không dùng để viết unit test thuần Mockito (đã có skill backend-unit-test).
---

# Elingo – Viết integration test cho backend

Chỉ viết test. Không tự ý sửa code production. Nếu phát hiện bug thật ở code production hoặc bất tương thích giữa query MySQL với H2, ghi lại rõ ràng trong báo cáo cuối thay vì tự sửa code nguồn hoặc bẻ assertion.

## Bước 1 – Xác định phạm vi (scope)

**Trường hợp A – user chỉ định module/feature/controller** (vd: "auth", "community", "admin.users", "LessonController"):
1. Tìm trong `backend/src/main/java/com/elingo` các controller, service, repository, DTO, event và `SecurityEndpoints` liên quan tới module đó.
2. Kiểm tra xem trong `backend/src/test/java/com/elingo` đã có file `*IntegrationTest.java` tương ứng chưa; nếu đã có thì mở rộng nó, không tạo trùng.

**Trường hợp B – user không chỉ định module:** tra git để tìm endpoint/feature mới hoặc vừa sửa:
```bash
git branch --show-current
git status --porcelain
git diff --name-only
git diff --name-only --cached
git diff --name-only $(git merge-base HEAD dev)...HEAD
```
Nếu không xác định được phạm vi từ cả yêu cầu lẫn git, hỏi lại user một câu ngắn gọn.

## Bước 2 – Đọc code và nắm hạ tầng test trước khi viết

Trước khi viết test, đọc kỹ:
1. Hạ tầng integration test sẵn có:
   - `backend/src/test/java/com/elingo/BaseIntegrationTest.java`
   - `backend/src/test/java/com/elingo/IntegrationTestConfig.java`
   - `backend/src/main/resources/application-test.yml` và `application.yaml`
2. Source code của luồng cần test:
   - Controller (path, HTTP method, `@PreAuthorize`, `@Valid`, `@CurrentUserId`, param/query, status code).
   - DTO request/response (Java `record`, các annotation validation và mã lỗi).
   - Service impl (`@Transactional`, business rule, `@Audited`, `ApplicationEventPublisher`, lời gọi `RedisService` / external service).
   - Repository / Specification / Entity (các ràng buộc `NOT NULL`, `unique` constraint, quan hệ JPA).
   - `SecurityEndpoints.java` và `AppError.java` để biết chính xác endpoint là public hay authenticated và mã lỗi trả về.
3. Mở 1–2 file mẫu chuẩn trong `src/test/java` như `UserIntegrationTest.java`, `FlashcardIntegrationTest.java` hoặc `AdminDeckIntegrationTest.java` để bám sát phong cách.

## Bước 3 – Quy ước đặt tên, vị trí và kế thừa

- Đặt file dưới `backend/src/test/java/com/elingo/<module>/` (hoặc `admin/<sub-module>/`), đặt tên `<Feature>IntegrationTest.java` (vd: `AuthIntegrationTest.java`, `AdminUserIntegrationTest.java`).
- **Bắt buộc `extends BaseIntegrationTest`**. Lớp nền đã cấu hình sẵn:
  - `@SpringBootTest`
  - `@AutoConfigureMockMvc`
  - `@Transactional` (tự rollback dữ liệu H2 sau mỗi test method)
  - `@Tag("integration")` (được `IntegrationTestSuite` gom chạy)
  - `@ActiveProfiles("test")`
  - `@Import(IntegrationTestConfig.class)`
- Không gắn lặp lại các annotation trên lên class test con (trừ khi viết test WebSocket cần `webEnvironment` riêng, xem Bước 7).

## Bước 4 – Quy chuẩn Bean, Mock, ObjectMapper và Auth

Tuân thủ chặt các quy ước sau để tránh lệch với source chính và tránh làm phình Spring Test Context Cache:

1. **Dùng `IntegrationTestConfig` làm nguồn chính cho `RedisService`:**
   - `IntegrationTestConfig` đã cung cấp sẵn `@Primary` mock bean cho `RedisService`.
   - **Không** khai báo lại `@MockitoBean private RedisService redisService;` trong từng file test (việc thêm `@MockitoBean` sẽ tạo một ApplicationContext mới, làm chậm quá trình chạy suite).
   - Nếu luồng test cần stub hoặc verify `RedisService` (vd: rate limit, cache, token blacklist): inject `@Autowired private RedisService redisService;`, gọi `Mockito.reset(redisService)` trong `@BeforeEach` rồi stub hành vi mặc định (vd: `Mockito.when(redisService.incrementWithTtl(anyString(), any())).thenReturn(1L);`).

2. **Mock các dịch vụ bên ngoài khác:**
   - Chỉ dùng `@MockitoBean` (`org.springframework.test.context.bean.override.mockito.MockitoBean`) cho các phụ thuộc ngoại vi không thể gọi thật trong profile `test` (vd: `EmailService`, `OtpService`, `RateLimiterService`, `R2Service`, `GoogleTokenVerifierService`, payment gateway client...).
   - Giữ danh sách `@MockitoBean` gọn và nhất quán giữa các test cùng nhóm để Spring tái sử dụng tối đa ApplicationContext.

3. **Dùng `tools.jackson.databind.ObjectMapper` (Jackson 3):**
   - Toàn bộ `src/main/java` (Spring Boot 4) sử dụng `tools.jackson.databind.ObjectMapper`.
   - Trong test, inject trực tiếp bean từ Spring Context:
     ```java
     @Autowired
     private ObjectMapper objectMapper;
     ```
   - **Không** dùng `com.fasterxml.jackson.databind.ObjectMapper` và không tự `new ObjectMapper()`.

4. **Tạo User và sinh JWT token thật:**
   - Lưu `User` thật xuống DB bằng `UserRepository` (mã hóa mật khẩu bằng `PasswordEncoder`, bật `isActive(true)`, `isVerified(true)`, set `Role` phù hợp).
   - Sinh access token bằng `JwtService`:
     ```java
     String token = jwtService.generateAccessToken(user.getId().toString(), user.getRole().name());
     ```
   - Lưu ý: truyền `user.getRole().name()` (`"USER"` hoặc `"ADMIN"`), **không** truyền chuỗi đã có `"ROLE_"` vì `JwtAuthenticationFilter` tự ghép tiền tố `"ROLE_"`.

5. **MockMvc URL và Pagination:**
   - `application.yaml` cấu hình `server.servlet.context-path: /api/v1`, nhưng `MockMvc` chạy trực tiếp trên `DispatcherServlet` nên **không** thêm `/api/v1` vào URL (gọi `/users/me`, `/decks`, `/admin/decks`).
   - Hệ thống bật `spring.data.web.pageable.one-indexed-parameters: true` (`max-page-size: 100`), do đó trang đầu tiên là `page=1` và `$.data.page` trả về `1`.

## Bước 5 – Cấu trúc test class và kiểm chứng

- Tổ chức bằng `@Nested` theo từng endpoint/nghiệp vụ, mọi `@DisplayName` viết bằng **tiếng Anh** (đồng bộ với `backend-unit-test`).
- Tên method theo mẫu `test<Action>_<Outcome>[_<Condition>]` hoặc `shouldXxx_whenYyy` (nhất quán trong cùng một file).
- Tách helper `persistXxx(...)` để dựng dữ liệu nền và `performXxx(...)` để gọi `mockMvc.perform(...)` cho gọn, tránh lặp lại header/contentType.
- **Kiểm chứng trạng thái DB thật:** sau các thao tác ghi/xóa hoặc query `@Modifying`, gọi:
  ```java
  entityManager.flush();
  entityManager.clear();
  ```
  trước khi đọc lại từ repository để chắc chắn assertion kiểm tra dữ liệu đã ghi xuống DB chứ không phải Hibernate first-level cache.
- **Kiểm chứng Domain Events:** khi endpoint phát sự kiện (`FileAttachedEvent`, `FileDeletedEvent`, `XpGainedEvent`, `NotificationEvent`...), gắn `@RecordApplicationEvents` trên class test và `@Autowired private ApplicationEvents applicationEvents;` để assert số lượng và payload event.
- **Kiểm chứng Admin Audit (`@Audited`):** với endpoint ghi dữ liệu trong `com.elingo.admin`, kiểm tra thêm bản ghi `AdminAuditLog` được lưu qua `AdminAuditRepository` (đúng `adminId`, `action`, `targetType`, `targetId`, `detail`).
- **Kiểm chứng `ApiResponse`:**
  - Thành công: check HTTP status (`200`/`201`), `jsonPath("$.success").value(true)`, các field trọng yếu trong `$.data`.
  - Thất bại: check HTTP status, `jsonPath("$.success").value(false)`, `jsonPath("$.errors[0].code").value("<APP_ERROR_CODE>")` (và `$.errors[0].field` với lỗi validation nếu có).

## Bước 6 – Ranh giới với Unit Test & Độ phủ kịch bản

Integration test **không** lặp lại hàng loạt case toán học/nhánh phụ nội bộ đã có trong unit test. Tập trung vào những thứ chỉ integration test mới chứng minh được:

1. **Happy path end-to-end:** HTTP -> Security -> Validation -> Service -> DB -> Response JSON -> Event/Audit.
2. **Security & Authorization:**
   - Thiếu header `Authorization` (trên endpoint yêu cầu xác thực).
   - Token sai chữ ký / hết hạn / sai `token_type` (`401 UNAUTHENTICATED`).
   - Tài khoản bị khóa / chưa xác thực (nếu có kiểm tra).
   - Sai role (`Role.USER` gọi `/admin/**` -> `403`).
   - Chính sách truy cập nghiệp vụ: không phải chủ sở hữu, deck chưa publish, thiếu gói Premium (`403 PREMIUM_REQUIRED`).
3. **DTO & Path Validation:** thiếu trường bắt buộc, blank, vượt `@Size`, ID `<= 0` (`@Positive`), ràng buộc chéo `@AssertTrue` -> `400` kèm đúng `AppError` code.
4. **Business Errors & DB Constraints:** không tìm thấy (`404`), vi phạm rule nghiệp vụ, vi phạm unique constraint (`DataIntegrityViolationException` được `GlobalExceptionHandler` map sang `AppError`).
5. **Query, Filter, Specification & Pagination (cho API danh sách):** filter đơn, filter kết hợp, không có kết quả, phân trang, sort hợp lệ và sort không nằm trong whitelist (`400 INVALID_SORT` với API admin).

## Bước 7 – Trường hợp đặc biệt cần lưu ý

- **WebSocket / STOMP (`battle`, `speaking`):** `MockMvc` không kiểm thử được STOMP handshake/message. Nếu phạm vi yêu cầu test tích hợp WebSocket thật, dùng `@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)` với `WebSocketStompClient` và tự dọn dữ liệu tạo ra sau mỗi test (vì giao tiếp qua port thật không dùng chung transaction rollback của `@Transactional`).
- **Khác biệt H2 và MySQL:** `application-test.yml` dùng H2 (`H2Dialect`, `ddl-auto: update`). Các câu native query dùng cú pháp riêng của MySQL (như `MATCH ... AGAINST` hoặc hàm MySQL không tương thích H2) có thể lỗi khi chạy trên H2; nếu gặp trường hợp này, ghi nhận rõ trong báo cáo để cân nhắc Testcontainers hoặc tách test.
- **`@Async` và Scheduler:** `app.community.moderation.scheduler.enabled` đang tắt (`false`) trong `application-test.yml`. Các listener chạy `@Async` ở thread khác sẽ không thấy dữ liệu chưa commit trong `@Transactional` test; chỉ test luồng đồng bộ hoặc ghi nhận rõ giới hạn nếu gặp `@Async`.

## Bước 8 – Chạy và kiểm tra

Sau khi viết xong, chạy thực tế trong thư mục `backend/`:
```bash
./mvnw -B test -Dtest=<Feature>IntegrationTest
```
Sau khi file mới pass, chạy lại toàn bộ nhóm integration test để đảm bảo không xung đột dữ liệu hay context:
```bash
./mvnw -B test -Dgroups=integration
```
Không khẳng định test pass nếu chưa chạy thành công sau lần chỉnh sửa cuối cùng.

## Bước 9 – Báo cáo cuối (ngắn gọn)

1. Phạm vi đã thực hiện (module/endpoint theo yêu cầu hoặc theo git diff).
2. Danh sách file integration test đã tạo/cập nhật và số lượng test case theo từng `@Nested` group.
3. Các bean ngoại vi đã mock (nếu có) và cách sử dụng `IntegrationTestConfig`.
4. Kết quả chạy lệnh Maven thực tế.
5. Điểm đáng lưu ý: bug nghi ngờ ở code production, giới hạn của H2/`@Async`, hoặc phần chưa test được và lý do.
