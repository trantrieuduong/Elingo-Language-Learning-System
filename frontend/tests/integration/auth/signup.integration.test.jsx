import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SignupPage from '@/modules/auth/pages/SignupPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, asGuest, renderPage } from '../../utils/integrationUtils'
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

describe('SignupPage (integration)', () => {
  beforeEach(() => {
    asGuest()
  })

  const fillValidForm = async (user) => {
    await user.type(screen.getByLabelText(tr('auth:fullNameLabel')), '  Nguyen Van A  ')
    await user.type(screen.getByLabelText(tr('auth:usernameSignupLabel')), 'anguyen1')
    await user.type(screen.getByLabelText(tr('auth:emailLabel')), '  an123@example.com  ')
    await user.type(screen.getByLabelText(tr('auth:passwordSignupLabel')), 'StrongPass@1')
    await user.type(screen.getByLabelText(tr('auth:confirmPasswordLabel')), 'StrongPass@1')
  }

  describe('signup flow', () => {
    it('submits trimmed signup payload and navigates to /account-verification with email state', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const signupSpy = vi.fn()

      server.use(
        http.post(apiUrl('/auth/signup'), async ({ request }) => {
          signupSpy(await request.json())
          return ok({ id: 10, username: 'anguyen1', email: 'an123@example.com' })
        }),
      )

      renderPage(<SignupPage onNavigate={onNavigate} />)
      await fillValidForm(user)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitSignup') }))

      await waitFor(() =>
        expect(onNavigate).toHaveBeenCalledWith('/account-verification', {
          email: 'an123@example.com',
        }),
      )
      expect(signupSpy).toHaveBeenCalledWith({
        username: 'anguyen1',
        email: 'an123@example.com',
        fullName: 'Nguyen Van A',
        password: 'StrongPass@1',
      })
    })

    it('navigates to /login when the login link is clicked', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()

      renderPage(<SignupPage onNavigate={onNavigate} />)
      await user.click(screen.getByRole('link', { name: tr('auth:loginLink') }))

      expect(onNavigate).toHaveBeenCalledWith('/login')
    })
  })

  describe('validation & error handling', () => {
    it('shows client validation errors and skips API call on empty submit', async () => {
      const user = userEvent.setup()
      const signupSpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/signup'), () => {
          signupSpy()
          return ok({})
        }),
      )

      renderPage(<SignupPage onNavigate={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitSignup') }))

      expect(screen.getByText(tr('auth:fullNameRequired'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:usernameSignupRequired'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:emailRequired'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:passwordSignupRequired'))).toBeInTheDocument()
      expect(signupSpy).not.toHaveBeenCalled()
    })

    it('validates invalid username, email, weak password, and mismatched confirmation client-side', async () => {
      const user = userEvent.setup()
      const signupSpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/signup'), () => {
          signupSpy()
          return ok({})
        }),
      )

      renderPage(<SignupPage onNavigate={vi.fn()} />)
      await user.type(screen.getByLabelText(tr('auth:fullNameLabel')), 'Nguyen Van A')
      await user.type(screen.getByLabelText(tr('auth:usernameSignupLabel')), 'a!')
      await user.type(screen.getByLabelText(tr('auth:emailLabel')), 'not-an-email')
      await user.type(screen.getByLabelText(tr('auth:passwordSignupLabel')), 'weak')
      await user.type(screen.getByLabelText(tr('auth:confirmPasswordLabel')), 'different')
      await user.click(screen.getByRole('button', { name: trRx('auth:submitSignup') }))

      expect(screen.getByText(tr('auth:usernameSignupInvalid'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:emailInvalid'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:passwordSignupInvalid'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:confirmPasswordMismatch'))).toBeInTheDocument()
      expect(signupSpy).not.toHaveBeenCalled()
    })

    it('maps USERNAME_EXISTED and EMAIL_EXISTED AppErrors to their fields', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/signup'), () => fail(409, 'USERNAME_EXISTED')),
      )

      renderPage(<SignupPage onNavigate={vi.fn()} />)
      await fillValidForm(user)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitSignup') }))

      expect(await screen.findByText(tr('api:error.USERNAME_EXISTED'))).toBeInTheDocument()

      server.use(
        http.post(apiUrl('/auth/signup'), () => fail(409, 'EMAIL_EXISTED')),
      )
      await user.click(screen.getByRole('button', { name: trRx('auth:submitSignup') }))

      expect(await screen.findByText(tr('api:error.EMAIL_EXISTED'))).toBeInTheDocument()
    })

    it('displays translated server field validation errors and general rate-limit errors', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/signup'), () =>
          fail(400, 'INVALID_FORMAT', { field: 'email' }),
        ),
      )

      renderPage(<SignupPage onNavigate={vi.fn()} />)
      await fillValidForm(user)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitSignup') }))

      expect(await screen.findByText(tr('api:validation.email.INVALID_FORMAT'))).toBeInTheDocument()

      server.use(
        http.post(apiUrl('/auth/signup'), () => fail(429, 'TOO_MANY_REQUESTS')),
      )
      await user.click(screen.getByRole('button', { name: trRx('auth:submitSignup') }))

      expect(await screen.findByText(tr('api:error.TOO_MANY_REQUESTS'))).toBeInTheDocument()
    })
  })

  describe.each(LANGS)('i18n (%s)', (lng) => {
    it('renders signup heading and submit button in the active language', async () => {
      await useLang(lng)
      renderPage(<SignupPage onNavigate={vi.fn()} />)

      expect(screen.getByRole('heading', { name: tr('auth:signupTitle') })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: trRx('auth:submitSignup') })).toBeInTheDocument()
    })
  })
})
