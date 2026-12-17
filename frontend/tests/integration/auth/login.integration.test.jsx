import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from '@/modules/auth/pages/LoginPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, asGuest, buildUser, mockShellApis, renderPage } from '../../utils/integrationUtils'
import { LANGS, tr, trRx, useLang } from '../../utils/i18n'

// AuthProvider gọi connectSocket() khi đã đăng nhập -> chặn ranh giới WebSocket.
vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const mockLoginSuccess = (userOverrides = {}) => {
  const user = buildUser(userOverrides)
  const loginSpy = vi.fn()
  const meSpy = vi.fn()

  mockShellApis()
  server.use(
    http.post(apiUrl('/auth/login'), async ({ request }) => {
      loginSpy(await request.json())
      return ok({ accessToken: 'access-token-login' })
    }),
    http.get(apiUrl('/users/me'), ({ request }) => {
      meSpy(request.headers.get('authorization'))
      return ok(user)
    }),
  )

  return { user, loginSpy, meSpy }
}

describe('LoginPage (integration)', () => {
  beforeEach(() => {
    asGuest()
  })

  describe('login with credentials', () => {
    it('logs in a standard user, sends trimmed credentials, attaches Bearer token, and navigates home', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const { loginSpy, meSpy } = mockLoginSuccess({ role: 'USER' })

      renderPage(<LoginPage onNavigate={onNavigate} />)

      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), '  testuser  ')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Secret@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/'))
      expect(loginSpy).toHaveBeenCalledWith({
        username: 'testuser',
        password: 'Secret@123',
      })
      expect(meSpy).toHaveBeenCalledWith('Bearer access-token-login')
      expect(localStorage.getItem('accessToken')).toBe('access-token-login')
    })

    it('redirects a standard user to returnTo in history state after login', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      mockLoginSuccess({ role: 'USER' })
      window.history.replaceState({ returnTo: '/lessons' }, '', '/login')

      renderPage(<LoginPage onNavigate={onNavigate} />)

      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), 'testuser')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Secret@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/lessons'))
    })

    it('redirects an ADMIN user to /admin regardless of returnTo', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      mockLoginSuccess({ role: 'ADMIN' })
      window.history.replaceState({ returnTo: '/lessons' }, '', '/login')

      renderPage(<LoginPage onNavigate={onNavigate} />)

      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), 'admin')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Admin@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/admin'))
    })

    it('disables inputs and submit button while request is pending', async () => {
      const user = userEvent.setup()
      let resolveLogin
      server.use(
        http.post(
          apiUrl('/auth/login'),
          () =>
            new Promise((resolve) => {
              resolveLogin = resolve
            }),
        ),
      )

      renderPage(<LoginPage onNavigate={vi.fn()} />)

      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), 'testuser')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Secret@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      expect(screen.getByRole('button', { name: trRx('auth:submitting') })).toBeDisabled()
      expect(screen.getByLabelText(tr('auth:usernameLabel'))).toBeDisabled()
      expect(screen.getByLabelText(tr('auth:passwordLabel'))).toBeDisabled()

      resolveLogin(fail(401, 'INVALID_CREDENTIALS'))
      expect(await screen.findByText(tr('api:error.INVALID_CREDENTIALS'))).toBeInTheDocument()
    })
  })

  describe('validation & error handling', () => {
    it('shows client validation errors and does not call API when fields are empty', async () => {
      const user = userEvent.setup()
      const loginSpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/login'), () => {
          loginSpy()
          return ok({ accessToken: 'never' })
        }),
      )

      renderPage(<LoginPage onNavigate={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      expect(screen.getByText(tr('auth:usernameRequired'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:passwordRequired'))).toBeInTheDocument()
      expect(loginSpy).not.toHaveBeenCalled()
    })

    it('displays translated field validation errors returned from backend', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/login'), () =>
          fail(400, 'INVALID_FORMAT', { field: 'username' }),
        ),
      )

      renderPage(<LoginPage onNavigate={vi.fn()} />)
      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), 'bad')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Secret@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      expect(await screen.findByText(tr('api:validation.username.INVALID_FORMAT'))).toBeInTheDocument()
    })

    it('shows USER_NOT_FOUND under the username field and INVALID_CREDENTIALS as general alert', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/login'), () => fail(404, 'USER_NOT_FOUND')),
      )

      renderPage(<LoginPage onNavigate={vi.fn()} />)
      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), 'ghost')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Secret@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      expect(await screen.findByText(tr('api:error.USER_NOT_FOUND'))).toBeInTheDocument()

      server.use(
        http.post(apiUrl('/auth/login'), () => fail(401, 'INVALID_CREDENTIALS')),
      )
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))
      expect(await screen.findByText(tr('api:error.INVALID_CREDENTIALS'))).toBeInTheDocument()
    })

    it('redirects unverified accounts to /account-verification with email state', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      server.use(
        http.post(apiUrl('/auth/login'), () => fail(403, 'ACCOUNT_NOT_VERIFIED')),
      )

      renderPage(<LoginPage onNavigate={onNavigate} />)
      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), '  user@example.com  ')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Secret@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      await waitFor(() =>
        expect(onNavigate).toHaveBeenCalledWith('/account-verification', {
          email: 'user@example.com',
        }),
      )
    })

    it('shows network error message when server is unreachable', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/login'), () => HttpResponse.error()),
      )

      renderPage(<LoginPage onNavigate={vi.fn()} />)
      await user.type(screen.getByLabelText(tr('auth:usernameLabel')), 'testuser')
      await user.type(screen.getByLabelText(tr('auth:passwordLabel')), 'Secret@123')
      await user.click(screen.getByRole('button', { name: trRx('auth:submit') }))

      expect(await screen.findByText(tr('api:common.NETWORK_ERROR'))).toBeInTheDocument()
    })
  })

  describe('navigation & Google Sign-In', () => {
    it('navigates to /signup and /reset-password when footer and forgot links are clicked', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()

      renderPage(<LoginPage onNavigate={onNavigate} />)

      await user.click(screen.getByRole('link', { name: tr('auth:forgotPassword') }))
      expect(onNavigate).toHaveBeenCalledWith('/reset-password')

      await user.click(screen.getByRole('link', { name: tr('auth:signupNow') }))
      expect(onNavigate).toHaveBeenCalledWith('/signup')
    })

    it('authenticates via Google Identity callback and navigates home', async () => {
      const onNavigate = vi.fn()
      const googleSpy = vi.fn()
      const userObj = buildUser({ username: 'googleuser' })
      const rectSpy = vi
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockReturnValue({ width: 320, height: 40, top: 0, left: 0, bottom: 40, right: 320 })

      mockShellApis()
      server.use(
        http.post(apiUrl('/auth/google'), async ({ request }) => {
          googleSpy(await request.json())
          return ok({ accessToken: 'google-access-token' })
        }),
        http.get(apiUrl('/users/me'), () => ok(userObj)),
      )

      try {
        renderPage(<LoginPage onNavigate={onNavigate} />)

        const gsiScript = document.getElementById('google-gsi-script')
        expect(gsiScript).not.toBeNull()
        gsiScript.onload()

        await waitFor(() =>
          expect(window.google.accounts.id.initialize).toHaveBeenCalled(),
        )

        const { callback } = window.google.accounts.id.initialize.mock.calls[0][0]
        await callback({ credential: 'google-id-token-123' })

        await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/'))
        expect(googleSpy).toHaveBeenCalledWith({ idToken: 'google-id-token-123' })
      } finally {
        rectSpy.mockRestore()
      }
    })
  })

  describe.each(LANGS)('i18n (%s)', (lng) => {
    it('renders login heading and submit button in the active language', async () => {
      await useLang(lng)
      renderPage(<LoginPage onNavigate={vi.fn()} />)

      expect(screen.getByRole('heading', { name: tr('auth:title') })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: trRx('auth:submit') })).toBeInTheDocument()
    })
  })
})
