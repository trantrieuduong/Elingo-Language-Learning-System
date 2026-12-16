import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ResetPasswordPage from '@/modules/auth/pages/ResetPasswordPage'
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

describe('ResetPasswordPage (integration)', () => {
  beforeEach(() => {
    asGuest()
  })

  describe('send reset password OTP', () => {
    it('validates email client-side before sending OTP', async () => {
      const user = userEvent.setup()
      const sendOtpSpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/password-reset/otp'), () => {
          sendOtpSpy()
          return ok(null)
        }),
      )

      renderPage(<ResetPasswordPage onNavigate={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: trRx('auth:sendOtp') }))

      expect(screen.getByText(tr('auth:emailRequired'))).toBeInTheDocument()
      expect(sendOtpSpy).not.toHaveBeenCalled()

      await user.type(screen.getByLabelText(tr('auth:resetEmailLabel')), 'invalid-email')
      await user.click(screen.getByRole('button', { name: trRx('auth:sendOtp') }))

      expect(screen.getByText(tr('auth:emailInvalid'))).toBeInTheDocument()
      expect(sendOtpSpy).not.toHaveBeenCalled()
    })

    it('sends trimmed email for reset OTP, shows success message, and starts cooldown timer', async () => {
      const user = userEvent.setup()
      const sendOtpSpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/password-reset/otp'), async ({ request }) => {
          sendOtpSpy(await request.json())
          return ok(null)
        }),
      )

      renderPage(<ResetPasswordPage onNavigate={vi.fn()} />)
      await user.type(screen.getByLabelText(tr('auth:resetEmailLabel')), '  user@example.com  ')
      await user.click(screen.getByRole('button', { name: trRx('auth:sendOtp') }))

      expect(await screen.findByText(tr('api:success.OTP_SENT'))).toBeInTheDocument()
      expect(sendOtpSpy).toHaveBeenCalledWith({ email: 'user@example.com' })

      const cooldownBtn = screen.getByRole('button', {
        name: trRx('auth:resendOtpTimer', { time: '1:00' }),
      })
      expect(cooldownBtn).toBeDisabled()
    })

    it('maps EMAIL_NOT_EXISTED to the email field', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/password-reset/otp'), () => fail(404, 'EMAIL_NOT_EXISTED')),
      )

      renderPage(<ResetPasswordPage onNavigate={vi.fn()} />)
      await user.type(screen.getByLabelText(tr('auth:resetEmailLabel')), 'missing@example.com')
      await user.click(screen.getByRole('button', { name: trRx('auth:sendOtp') }))

      expect(await screen.findByText(tr('api:error.EMAIL_NOT_EXISTED'))).toBeInTheDocument()
    })
  })

  describe('reset password submission', () => {
    const fillValidResetForm = async (user) => {
      await user.type(screen.getByLabelText(tr('auth:resetEmailLabel')), '  user@example.com  ')
      await user.type(screen.getByLabelText(tr('auth:resetOtpLabel')), '654321')
      await user.type(screen.getByLabelText(tr('auth:resetNewPasswordLabel')), 'NewPass@123')
      await user.type(screen.getByLabelText(tr('auth:resetConfirmPasswordLabel')), 'NewPass@123')
    }

    it('resets password with trimmed email/OTP, shows success alert, and redirects to /login', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const resetSpy = vi.fn()

      server.use(
        http.post(apiUrl('/auth/password-reset'), async ({ request }) => {
          resetSpy(await request.json())
          return ok(null)
        }),
      )

      renderPage(<ResetPasswordPage onNavigate={onNavigate} />)
      await fillValidResetForm(user)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitReset') }))

      expect(await screen.findByText(tr('api:success.PASSWORD_RESET'))).toBeInTheDocument()
      expect(resetSpy).toHaveBeenCalledWith({
        email: 'user@example.com',
        otp: '654321',
        newPassword: 'NewPass@123',
      })

      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/login'), { timeout: 2500 })
    })

    it('shows client validation errors and skips API call when form is incomplete', async () => {
      const user = userEvent.setup()
      const resetSpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/password-reset'), () => {
          resetSpy()
          return ok(null)
        }),
      )

      renderPage(<ResetPasswordPage onNavigate={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitReset') }))

      expect(screen.getByText(tr('auth:emailRequired'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:resetOtpRequired'))).toBeInTheDocument()
      expect(screen.getByText(tr('auth:resetNewPasswordRequired'))).toBeInTheDocument()
      expect(resetSpy).not.toHaveBeenCalled()
    })

    it('maps OTP_INVALID and NEW_PASSWORD_SAME_AS_OLD to their respective fields', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/password-reset'), () => fail(400, 'OTP_INVALID')),
      )

      renderPage(<ResetPasswordPage onNavigate={vi.fn()} />)
      await fillValidResetForm(user)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitReset') }))

      expect(await screen.findByText(tr('api:error.OTP_INVALID'))).toBeInTheDocument()

      server.use(
        http.post(apiUrl('/auth/password-reset'), () => fail(400, 'NEW_PASSWORD_SAME_AS_OLD')),
      )
      await user.click(screen.getByRole('button', { name: trRx('auth:submitReset') }))

      expect(await screen.findByText(tr('api:error.NEW_PASSWORD_SAME_AS_OLD'))).toBeInTheDocument()
    })

    it('navigates back to /login when footer link is clicked', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()

      renderPage(<ResetPasswordPage onNavigate={onNavigate} />)
      await user.click(screen.getByRole('link', { name: tr('auth:loginLinkText') }))

      expect(onNavigate).toHaveBeenCalledWith('/login')
    })
  })

  describe.each(LANGS)('i18n (%s)', (lng) => {
    it('renders reset password heading and submit button in the active language', async () => {
      await useLang(lng)
      renderPage(<ResetPasswordPage onNavigate={vi.fn()} />)

      expect(screen.getByRole('heading', { name: tr('auth:resetTitle') })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: trRx('auth:submitReset') })).toBeInTheDocument()
    })
  })
})
