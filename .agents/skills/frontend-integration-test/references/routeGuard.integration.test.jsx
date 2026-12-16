import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import { server } from '../../mocks/server'
import { apiUrl, ok, loginAs, loginAsAdmin, asGuest, renderApp } from '../../utils/integrationUtils'
import { tr } from '../../utils/i18n'

// AuthProvider gọi connectSocket() khi đã đăng nhập -> chặn ranh giới WebSocket.
vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

describe('Route guard & session bootstrap (integration)', () => {
  // /progress được App render 1 nhịp trước khi redirect -> chặn request nền của nó cho sạch log
  beforeEach(() => {
    server.use(
      http.get(apiUrl('/progress/overview'), () => ok({})),
      http.get(apiUrl('/progress/skills'), () => ok([])),
      http.get(apiUrl('/progress/daily'), () => ok([])),
      // Landing page ('/') là đích redirect của nhiều case bên dưới
      http.get(apiUrl('/public/stats'), () => ok({})),
      http.get(apiUrl('/premium/plans'), () => ok([])),
    )
  })

  it('redirects a guest from a private route to /login', async () => {
    asGuest()
    renderApp('/progress')

    await waitFor(() => expect(window.location.pathname).toBe('/login'))
    expect(await screen.findByLabelText(tr('auth:passwordLabel'))).toBeInTheDocument()
  })

  it('remembers the original path in history state as returnTo', async () => {
    asGuest()
    renderApp('/progress')

    await waitFor(() => expect(window.location.pathname).toBe('/login'))
    expect(window.history.state?.returnTo).toBe('/progress')
  })

  it('redirects a guest away from /admin as well', async () => {
    asGuest()
    renderApp('/admin')

    await waitFor(() => expect(window.location.pathname).toBe('/login'))
  })

  it('sends a non-admin user away from /admin/*', async () => {
    loginAs({ role: 'USER' })
    renderApp('/admin')

    await waitFor(() => expect(window.location.pathname).toBe('/'))
  })

  it('keeps an admin on /admin/*', async () => {
    loginAsAdmin()
    server.use(
      http.get(apiUrl('/admin/gamification/badges'), () => ok([])),
      http.get(apiUrl('/admin/gamification/badges/condition-types'), () => ok([])),
    )
    renderApp('/admin/badges')

    // Admin route được lazy-load (import() lần đầu chậm) -> nới timeout của findBy* lên 5s.
    // Dùng selector 'h1' thay cho findByRole: query theo role rất chậm trên DOM lớn của admin layout.
    expect(
      await screen.findByText(tr('admin:badges.title'), { selector: 'h1' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin/badges')
  })

  it('moves a logged-in user away from /login', async () => {
    loginAs({ role: 'USER' })
    renderApp('/login')

    await waitFor(() => expect(window.location.pathname).toBe('/'))
  })

  it('treats a failed /users/me after refresh as a guest', async () => {
    server.use(http.get(apiUrl('/users/me'), () => new Response(null, { status: 500 })))
    renderApp('/progress')

    await waitFor(() => expect(window.location.pathname).toBe('/login'))
  })
})
