---
name: frontend-integration-test
description: Viết integration test cho frontend Elingo (Vitest + React Testing Library + MSW + jsdom) theo đúng convention và hạ tầng của dự án - render page/flow thật với AuthProvider, apiClient, i18n thật, chỉ chặn ở biên mạng bằng MSW, kiểm chứng request contract, loading/empty/error, validation, mã lỗi AppError đã dịch i18n, route guard, phân quyền, 401 refresh, STOMP. Dùng skill này bất cứ khi nào user nhắc tới viết integration test frontend, test luồng page + API, "*.integration.test.jsx", MSW, hoặc bổ sung kiểm thử tích hợp cho module/page/route phía frontend. Không dùng để viết unit test từng component/hook/Api riêng lẻ (mock *Api bằng vi.mock) và không dùng cho E2E trình duyệt thật.
---

# Elingo – Viết integration test cho frontend

Chỉ viết test (và helper test). Không tự ý sửa code production trong `src/`. Nếu phát hiện bug thật hoặc hành vi đáng ngờ ở code production, ghi rõ trong báo cáo cuối thay vì tự sửa code hoặc bẻ assertion cho khớp.

## Integration test frontend là gì ở dự án này

Render **page hoặc flow thật** với component, hook, Context (`AuthProvider`...), `apiClient.js` (interceptor, refresh 401, dịch lỗi i18n) và i18n **đều là code thật**. Chỉ chặn ở **biên mạng bằng MSW** (và vài biên ngoài như WebSocket, upload R2). Nó tương ứng với integration test backend: đi xuyên nhiều lớp thật, chỉ mock thứ ở ngoài hệ thống.

| | Unit test (`tests/unit/**`) | Integration test (`tests/integration/**`) |
|---|---|---|
| Mock ở đâu | `vi.mock` các `*Api.js`, hook, context | **MSW** ở tầng HTTP; `*Api.js`, `apiClient`, Context, hook chạy thật |
| Chứng minh | một đơn vị đúng logic | các lớp ráp lại đúng: UI → hook → Api → apiClient → request đúng → response → UI |
| Số case | nhiều nhánh nhỏ | ít hơn, đi theo luồng người dùng |

Không lặp lại các case nhánh nhỏ đã có ở unit test (format, mapper, từng prop của component). Tập trung vào thứ chỉ integration mới chứng minh được.

## Bước 1 – Xác định phạm vi

**Trường hợp A – user chỉ định module/page/route** (vd: "badge admin", "community feed", "/login", "flashcard"):
1. Tìm page, component, hook, `*Api.js`, Context trong `frontend/src/modules/<module>` (admin: `modules/admin/pages`, `modules/admin/services`).
2. Tìm route thật trong `src/App.jsx` hoặc `src/modules/admin/routes.jsx`. **Đọc đúng path trong file route, không đoán** (vd: badge admin là `/admin/badges`, không phải `/admin/gamification/badges`).
3. Xem `tests/integration/` đã có file cho feature này chưa; nếu có thì mở rộng, không tạo trùng. Các file integration có sẵn chỉ để tham khảo hạ tầng; ưu tiên bám quy tắc trong skill này hơn là bám style của chúng.

**Trường hợp B – user không chỉ định:** dùng git tìm feature mới/vừa sửa:
```bash
git branch --show-current
git status --porcelain
git diff --name-only
git diff --name-only --cached
git diff --name-only $(git merge-base HEAD dev)...HEAD
```
Chỉ lấy file trong `frontend/src`. Nếu không xác định được phạm vi từ cả yêu cầu lẫn git (hoặc không có git), hỏi user một câu ngắn.

## Bước 2 – Đọc trước khi viết

Đọc theo thứ tự:
1. `frontend/docs/FE_CONVENTIONS.md` (đặc biệt mục "Quy tắc test i18n" và API & Service Layer) và `FE_ROUTES.md` nếu test có điều hướng. Với admin đọc thêm `FE_ADMIN_CONVENTION.md`.
2. Hạ tầng test: `vitest.config.js`, `tests/setup.js`, `tests/mocks/handlers.js`, `tests/utils/i18n.js`, `tests/utils/integrationUtils.jsx` (xem Bước 3 nếu chưa có), `.env.test`.
3. Code của luồng cần test: page, component con, hook, `*Api.js` (xem chính xác nó unwrap `res.data` hay `res.data.data`), Context liên quan, `src/services/apiClient.js`.
4. **Contract backend** để dựng response MSW cho đúng. Nếu repo có `backend/`: đọc controller (path, method, status), DTO request/response, `ApiResponse`, `AppError` (mã lỗi + HTTP status). Handler MSW phải trả đúng hình dạng backend thật, không bịa field. Nếu không có backend, đọc JSDoc trong `*Api.js` và dữ liệu mock trong unit test cũ để suy ra shape.
5. Locale `src/locales/{vi,en}/<ns>.json` để lấy key dùng với `tr()`.

## Bước 3 – Hạ tầng sẵn có và helper

Những điều đã được thiết lập, **không lặp lại trong từng test**:
- `vitest.config.js`: `jsdom`, `globals: true`, alias `@` → `src`, `include: tests/**/*.{test,spec}.{js,jsx}`, `testTimeout` 10s.
- `tests/setup.js`: MSW `server.listen({ onUnhandledRequest: 'warn' })`, `server.resetHandlers()` + `cleanup()` + xóa `localStorage`/`sessionStorage` + reset URL về `/` sau mỗi test, ngôn ngữ mặc định `vi`, mock `window.google`, `matchMedia`, `IntersectionObserver`, `ResizeObserver`.
- `.env.test`: `VITE_API_URL=http://localhost:8080/api/v1/test`. Dùng `import.meta.env.VITE_API_URL`, đừng hard-code URL.
- `tests/mocks/handlers.js`: handler **mặc định** dùng chung. Lưu ý: nó trả **đã đăng nhập sẵn một USER** cho `/auth/refresh` và `/users/me`. Test chưa đăng nhập phải gọi `asGuest()`.

**Helper `tests/utils/integrationUtils.jsx`**: nếu file này chưa tồn tại trong repo, copy từ `references/integrationUtils.jsx` của skill rồi dùng. Nó cung cấp:

| Helper | Dùng để |
|---|---|
| `apiUrl(path)` | URL đầy đủ cho handler MSW |
| `ok(data, init?)` | response thành công dạng `ApiResponse` (`{ success: true, data }`) |
| `fail(status, code, { field, params }?)` | response lỗi dạng `{ success:false, errors:[{ code, field?, message }] }` |
| `loginAs(overrides)` / `loginAsAdmin()` | đăng nhập giả: stub `/auth/refresh` + `/users/me` + API nền (notifications) |
| `asGuest()` | `/auth/refresh` trả 401 |
| `renderApp(path)` | render nguyên `<App />` tại URL, bọc đúng Provider như `main.jsx` |
| `renderPage(<Page onNavigate={...} />)` | render một page với đủ Provider |
| `mockShellApis()` | handler cho API nền mà Provider toàn cục tự gọi |

Nếu feature cần Provider/endpoint nền khác, mở rộng helper thay vì copy-paste vào từng test.

## Bước 4 – Quy ước bắt buộc

> **Nguyên tắc nền:** mọi assert về hành vi UI (nút có `disabled` hay không, thông báo lỗi nào hiện, điều kiện hiện/ẩn nút, validation chạy lúc gõ hay lúc gửi) phải xuất phát từ **code hiện tại của component**, đọc ở Bước 2. Các file trong `references/` chỉ là ảnh chụp tại thời điểm viết để học cách tổ chức, không phải quy định hành vi; form này disable nút gửi, form khác có thể không.

1. **Mock ở biên, không mock lõi.**
   - HTTP: luôn MSW (`server.use(http.get(apiUrl('/x'), ...))` trong test, **không** sửa `handlers.js` cho case riêng của một test).
   - `vi.mock` chỉ dành cho ranh giới ngoài: `@/services/stompClient` (**bắt buộc** mỗi khi render `AuthProvider`/`<App />`, vì `AuthProvider` gọi `connectSocket()` khi đã đăng nhập), `@/services/uploadFile` (R2), API trình duyệt jsdom không có (`getUserMedia`, `RTCPeerConnection`, `HTMLMediaElement.play`...).
   - **Cấm** `vi.mock` các `*Api.js`, `apiClient`, Context nội bộ, hook của module: làm vậy là biến test thành unit test.
2. **Hình dạng response khớp backend.** Thành công qua `ok(...)`; lỗi qua `fail(status, 'APP_ERROR_CODE')`. Lưu ý `*Api.js` mỗi nơi unwrap một kiểu (list trả `data` là mảng, phân trang trả `data.content`, backend phân trang bắt đầu từ `page=1`).
3. **Message lỗi đã được `apiClient` dịch.** Assert bằng `tr('api:error.<CODE>')` (và `tr('api:validation.<field>.<CODE>')` cho lỗi theo field), không assert chuỗi hard-code và không assert `message` thô do handler trả.
4. **i18n.** Không hard-code chuỗi dịch. Dùng `tr('ns:key', params)`; nút có icon dùng `trRx('ns:key')` với `role`. Chỉ dùng `describe.each(LANGS)` + `useLang(lng)` cho 1–2 test kiểm text hiển thị quan trọng, không nhân đôi cả file. Dữ liệu giả của backend dùng chuỗi tùy ý (tên deck, tên huy hiệu...).
5. **Query theo cách người dùng thấy:** `getByRole` / `getByLabelText` / `getByText`. Không query theo class CSS (đặc biệt CSS Module bị băm tên). `userEvent.setup()` cho tương tác; `fireEvent` chỉ khi `userEvent` không hỗ trợ.
6. **Bất đồng bộ:** `findBy*` / `waitFor`. Không `setTimeout` cố định, không `sleep`. Debounce (400ms admin, 500ms user) thì `waitFor` với `timeout` lớn hơn debounce.
7. **Assert tác dụng ở biên, không chỉ UI.** Bắt request trong handler để kiểm: method, `searchParams` (mảng gửi dạng key lặp lại: `getAll('tags')`), body đã chuẩn hóa, header `Authorization`, và **số lần gọi** (validation client fail thì API phải `not.toHaveBeenCalled()`).
   ```js
   let body
   server.use(http.post(apiUrl('/x'), async ({ request }) => { body = await request.json(); return ok({}, { status: 201 }) }))
   ```
8. **Assert nội dung, đừng chỉ assert URL.** Test redirect/route phải kiểm cả thứ hiển thị (heading, form). Assert mỗi `window.location.pathname` dễ pass rỗng.
9. **Router tự viết (không React Router).**
   - Test một page: truyền `onNavigate={vi.fn()}` và assert được gọi với path đúng.
   - Test route guard/luồng nhiều trang: `renderApp('/path')`, rồi assert `window.location.pathname` + nội dung. `setup.js` tự reset URL về `/` sau mỗi test.
   - Điều hướng kèm state: `window.history.state` (vd `returnTo`).
10. **Cô lập.** Mỗi test tự dựng dữ liệu bằng handler. Không phụ thuộc thứ tự test. Trong cùng một file tránh test hai refresh token song song vì `apiClient` giữ state module (`isRefreshing`, `failedQueue`).
11. **Cảnh báo `[MSW] intercepted a request without a matching request handler` là tín hiệu, không phải nhiễu.** Hoặc thiếu handler (thêm vào), hoặc code production gọi API không ngờ (ghi vào báo cáo). Cảnh báo xuất hiện sau khi test đã kết thúc nghĩa là có request trễ; chờ UI ổn định bằng `findBy*` thay vì bỏ qua.
12. **Realtime (STOMP).** Mock `@/services/stompClient`, bắt callback của `subscribeTopic` để phát sự kiện giả và kiểm UI; kiểm hàm unsubscribe được gọi khi unmount.
   ```js
   import * as stomp from '@/services/stompClient'
   const emit = (payload) => stomp.subscribeTopic.mock.calls.find(([dest]) => dest === '<destination>')[1](payload)
   ```

## Bước 5 – Cấu trúc và đặt tên

- Đặt tại `frontend/tests/integration/<module>/<feature>.integration.test.jsx` (tên `camelCase`, vd `lessonList.integration.test.jsx`). Luồng liên module (route guard, auth bootstrap) đặt ở `tests/integration/app/`.
- `describe('<Feature> (integration)')` → `describe` lồng theo luồng/endpoint (`list & filter`, `create`, `delete`...) → `it('<hành vi> ...')`. Tên bằng **tiếng Anh**, mô tả hành vi quan sát được.
- Đầu file: `vi.mock` ranh giới ngoài, hằng dữ liệu mẫu (`const BADGE = {...}`), helper `mockXxxApi({...})` dựng handler cho feature. Tránh lặp handler trong từng `it`.
- Thân test theo Arrange → Act → Assert; mỗi test một ý chính.
- Import dùng alias `@/`. Tiếng Việt cho comment nghiệp vụ, tiếng Anh cho comment helper (theo FE_CONVENTIONS).

Xem `references/lessonList.integration.test.jsx` (trang danh sách phía người dùng: `LessonListPage` với filter, tìm kiếm debounce, phân trang, đồng bộ URL, mở modal chọn chế độ, báo cáo bài học) và `references/routeGuard.integration.test.jsx` (luồng cấp `<App />`) làm mẫu cấu trúc. Khi dùng làm mẫu, học cách tổ chức (helper `mockXxxApi`, bắt query trong handler, nhóm `describe`) chứ không sao chép nội dung.

### Mẹo rút ra từ test mẫu `LessonListPage`
- Page dùng `useQuerySync` chỉ ghi URL khi `window.location.pathname` đúng route của page. Trước khi render, đặt `window.history.replaceState({}, '', '/lessons')` (hoặc `/lessons?q=a&cefr=2` để test khôi phục filter từ URL).
- Nút có icon Material Symbols (`<span>flag</span>Báo cáo`) có tên accessible là `flag Báo cáo`; dùng `trRx(...)` thay vì `tr(...)` khi query theo `name`.
- Nút bị `disabled` theo điều kiện (vd gửi báo cáo cần ≥10 ký tự) thì assert `toBeDisabled()/toBeEnabled()` thay vì mong đợi thông báo lỗi mà UI không bao giờ hiện.
- Hai card cùng hiển thị một giá trị (vd thời lượng) thì dùng `getAllByText(...)` + `toHaveLength`, đừng dùng `getByText`.
- Bắt từng request vào một `vi.fn()` rồi assert `calls.slice(trước).map(...)` để chứng minh debounce chỉ gửi một request.

## Bước 6 – Kịch bản cần phủ

Chọn những mục áp dụng cho feature, đừng nhồi hết:

1. **Happy path end-to-end:** UI → request đúng → response → UI cập nhật (+ toast / modal đóng / điều hướng).
2. **Request contract:** method, URL, query (page 1-indexed, filter rỗng thì không gửi), body đã chuẩn hóa (trim, lowercase, `null` thay vì chuỗi rỗng...).
3. **Trạng thái dữ liệu:** loading, rỗng, rỗng do filter, lỗi 500, lỗi mạng (`HttpResponse.error()`), có nút thử lại/refresh nếu UI có.
4. **Validation:** phía client (API **không** được gọi) và phía server (`400` kèm `errors[].field` hiển thị đúng ô/đúng thông báo).
5. **Lỗi nghiệp vụ theo `AppError`:** `404`, `BADGE_CODE_EXISTED`, `BADGE_IN_USE`... → message dịch đúng, modal/form giữ nguyên để user sửa, dữ liệu không bị đổi sai.
6. **Xác thực & phân quyền:**
   - Guest vào route private → `/login` (kèm `returnTo`).
   - Sai role (`USER` vào `/admin/*`) → bị đẩy ra.
   - `401` → `apiClient` refresh → request được gọi lại thành công; refresh thất bại → logout + về `/login`.
   - `403` / `PREMIUM_REQUIRED` hiển thị đúng trạng thái (upsell, khóa nội dung).
7. **Danh sách:** filter đơn/kết hợp, tìm kiếm (debounce), phân trang, đồng bộ query lên URL (`useQuerySync`/`useAdminQuerySync`) và khôi phục từ URL khi mở trang.
8. **Mutation:** nút disabled khi đang submit (chống submit đôi), optimistic update + rollback khi lỗi, xóa có xác nhận.
9. **i18n:** 1–2 test text quan trọng chạy với `LANGS`.
10. **Realtime:** sự kiện STOMP cập nhật UI; cleanup khi unmount.

## Bước 7 – Trường hợp đặc biệt

- **Admin lazy-load:** `AdminRoutes` được `lazy(() => import(...))`. Lần đầu `import()` chậm nên `findBy*` cần `{ timeout: 5000 }`. DOM của admin layout lớn khiến `findByRole` rất chậm (từng làm test vượt timeout mặc định 1s); dùng `findByText(text, { selector: 'h1' }, { timeout: 5000 })`.
- **Page có redirect:** `App` render page private đúng một nhịp trước khi `useEffect` redirect, nên guest có thể bắn vài request của page đó (quan sát thấy với `/progress`). Nếu test cần log sạch thì stub các endpoint đó; nếu thấy đáng lo thì ghi vào báo cáo như một phát hiện, đừng tự sửa.
- **Infinite scroll / `IntersectionObserver`:** `setup.js` chỉ stub rỗng. Test cần kích hoạt thì ghi đè stub trong file test, lưu callback và gọi tay.
- **Upload file:** mock `@/services/uploadFile`; kiểm UI hiển thị trạng thái đang tải / lỗi và payload gửi đi chứa key trả về.
- **Google Sign-In, WebRTC, media:** đã có mock `window.google` trong setup; WebRTC/`getUserMedia` tự stub trong file test.
- **Giới hạn jsdom:** không có layout thật (kích thước, `scrollTo` thật, responsive), không kiểm dark mode/CSS. Những thứ đó thuộc E2E/Storybook, không thuộc skill này.

## Bước 8 – Chạy và kiểm tra

Chạy thật trong thư mục `frontend/`:
```bash
npx vitest run tests/integration/<module>/<feature>.integration.test.jsx
npm run test:integration          # toàn bộ nhóm integration
npm run lint                      # oxlint
```
Khi sửa/tạo helper dùng chung hoặc `handlers.js`, chạy thêm `npm run test:run` để chắc không làm vỡ unit test. Đọc kỹ log: không còn cảnh báo MSW chưa giải thích, không còn cảnh báo `act(...)`. Không khẳng định test pass nếu chưa chạy thành công sau lần chỉnh sửa cuối cùng.

Trước khi chốt, tự kiểm: mỗi test có **thật sự fail** nếu hành vi bị phá không? (Ví dụ tạm đảo điều kiện redirect hoặc sửa key body trong code rồi chạy thử, sau đó hoàn tác.) Assert chỉ kiểm "không crash" hoặc chỉ kiểm URL là assert yếu.

## Bước 9 – Báo cáo cuối (ngắn gọn)

1. Phạm vi đã thực hiện (module/route theo yêu cầu hoặc theo git diff).
2. File test đã tạo/cập nhật và số test theo từng `describe`; helper/handler dùng chung đã thêm hoặc sửa.
3. Những gì được mock ở biên (MSW endpoint nào, `vi.mock` nào) và lý do.
4. Kết quả chạy lệnh thực tế (số test, lint).
5. Điểm đáng lưu ý: bug nghi ngờ ở code production, request/hành vi lạ do cảnh báo MSW phát hiện, phần chưa test được (giới hạn jsdom, E2E) và lý do.
