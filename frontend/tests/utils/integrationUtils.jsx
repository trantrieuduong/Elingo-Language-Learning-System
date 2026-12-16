/* oxlint-disable react/only-export-components -- file helper test, không phải component để Fast Refresh */
import { http, HttpResponse } from 'msw'
import { render } from '@testing-library/react'
import App from '@/App'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { SocketErrorProvider } from '@/context/SocketErrorContext'
import { XpProvider } from '@/modules/gamification/context/XpContext'
import { NotificationProvider } from '@/modules/notification/context/NotificationContext'
import { server } from '../mocks/server'

// VITE_API_URL lấy từ .env.test (cùng nguồn với tests/mocks/handlers.js)
export const API_URL = import.meta.env.VITE_API_URL
export const apiUrl = (path) => `${API_URL}${path}`

// ---------- Builder response khớp ApiResponse<T> của backend ----------
// Backend: { success, message?, requestId?, data?, errors?: [{ code, field?, message, params? }] }
export const ok = (data, init) => HttpResponse.json({ success: true, data }, init)

export const fail = (status, code, { field, message = code, params } = {}) =>
  HttpResponse.json(
    { success: false, errors: [{ code, ...(field && { field }), message, ...(params && { params }) }] },
    { status },
  )

// ---------- Phiên đăng nhập ----------
// AuthProvider luôn gọi POST /auth/refresh rồi GET /users/me khi mount.
// Handler mặc định trong handlers.js đã luôn "đăng nhập sẵn" USER, nên:
//  - loginAs(...) để đổi user/role,
//  - asGuest() bắt buộc khi test luồng chưa đăng nhập.
export const buildUser = (overrides = {}) => ({
  id: 1,
  username: 'testuser',
  email: 'test@example.com',
  fullName: 'Test User',
  role: 'USER',
  isActive: true,
  isVerified: true,
  ...overrides,
})

// API "nền" do Provider toàn cục (NotificationProvider, ...) tự gọi khi đã đăng nhập.
// Không có handler thì MSW chỉ cảnh báo, nhưng log nhiễu sẽ che mất cảnh báo thật.
export function mockShellApis() {
  server.use(
    http.get(apiUrl('/notifications/unread-count'), () => ok({ count: 0 })),
    http.get(apiUrl('/notifications'), () => ok({ content: [], page: 1, size: 10, totalElements: 0, totalPages: 0, isLast: true })),
  )
}

export function loginAs(userOverrides = {}) {
  const user = buildUser(userOverrides)
  mockShellApis()
  server.use(
    http.post(apiUrl('/auth/refresh'), () => ok({ accessToken: `token-${user.role.toLowerCase()}` })),
    http.get(apiUrl('/users/me'), () => ok(user)),
  )
  return user
}

export const loginAsAdmin = (overrides = {}) =>
  loginAs({ id: 99, username: 'admin', role: 'ADMIN', ...overrides })

export function asGuest() {
  server.use(
    http.post(apiUrl('/auth/refresh'), () => fail(401, 'UNAUTHENTICATED')),
  )
}

// ---------- Render ----------
// Providers đúng thứ tự như main.jsx.
export function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketErrorProvider>
          <XpProvider>
            <NotificationProvider>{children}</NotificationProvider>
          </XpProvider>
        </SocketErrorProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

// Render nguyên <App /> tại một URL (custom router đọc window.location.pathname).
export function renderApp(path = '/') {
  window.history.pushState({}, '', path)
  return render(<App />, { wrapper: AppProviders })
}

// Render riêng một page nhưng vẫn có đủ Provider (page nhận onNavigate qua props).
export function renderPage(ui) {
  return render(ui, { wrapper: AppProviders })
}
