import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AccountVerificationPage from '@/modules/auth/pages/AccountVerificationPage'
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

describe('AccountVerificationPage (integration)', () => {
  beforeEach(() => {
    asGuest()
  })

  describe('verify OTP', () => {
    it('verifies account with trimmed OTP, shows translated success message, and redirects to /login', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const verifySpy = vi.fn()

      server.use(
        http.post(apiUrl('/auth/account-verifications'), async ({ request }) => {
          verifySpy(await request.json())
          return ok(null)
        }),
      )

      renderPage(<AccountVerificationPage email="user@example.com" onNavigate={onNavigate} />)

      await user.type(screen.getByLabelText(tr('auth:otpLabel')), '123456')
      await user.click(screen.getByRole('button', { name: trRx('auth:submitVerify') }))

      expect(await screen.findByText(tr('api:success.ACCOUNT_VERIFIED'))).toBeInTheDocument()
      expect(verifySpy).toHaveBeenCalledWith({
        email: 'user@example.com',
        otp: '123456',
      })

      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/login'), { timeout: 2500 })
    })

    it('shows client validation error when OTP is empty and skips API call', async () => {
      const user = userEvent.setup()
      const verifySpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/account-verifications'), () => {
          verifySpy()
          return ok(null)
        }),
      )

      renderPage(<AccountVerificationPage email="user@example.com" onNavigate={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: trRx('auth:submitVerify') }))

      expect(screen.getByText(tr('auth:otpRequired'))).toBeInTheDocument()
      expect(verifySpy).not.toHaveBeenCalled()
    })

    it('disables submit and resend buttons when email prop is missing', () => {
      renderPage(<AccountVerificationPage onNavigate={vi.fn()} />)

      expect(screen.getByRole('button', { name: trRx('auth:submitVerify') })).toBeDisabled()
      expect(screen.getByRole('button', { name: tr('auth:resendCode') })).toBeDisabled()
    })

    it('displays OTP_INVALID on OTP field and TOO_MANY_REQUESTS as general alert', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/account-verifications'), () => fail(400, 'OTP_INVALID')),
      )

      renderPage(<AccountVerificationPage email="user@example.com" onNavigate={vi.fn()} />)
      await user.type(screen.getByLabelText(tr('auth:otpLabel')), '000000')
      await user.click(screen.getByRole('button', { name: trRx('auth:submitVerify') }))

      expect(await screen.findByText(tr('api:error.OTP_INVALID'))).toBeInTheDocument()

      server.use(
        http.post(apiUrl('/auth/account-verifications'), () => fail(429, 'TOO_MANY_REQUESTS')),
      )
      await user.click(screen.getByRole('button', { name: trRx('auth:submitVerify') }))

      expect(await screen.findByText(tr('api:error.TOO_MANY_REQUESTS'))).toBeInTheDocument()
    })
  })

  describe('resend verification OTP', () => {
    it('resends OTP, shows success message, and starts cooldown timer', async () => {
      const user = userEvent.setup()
      const resendSpy = vi.fn()
      server.use(
        http.post(apiUrl('/auth/account-verifications/otp'), async ({ request }) => {
          resendSpy(await request.json())
          return ok(null)
        }),
      )

      renderPage(<AccountVerificationPage email="user@example.com" onNavigate={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: tr('auth:resendCode') }))

      expect(await screen.findByText(tr('api:success.OTP_RESENT'))).toBeInTheDocument()
      expect(resendSpy).toHaveBeenCalledWith({ email: 'user@example.com' })

      const cooldownBtn = screen.getByRole('button', {
        name: tr('auth:resendAfter', { time: '1:00' }),
      })
      expect(cooldownBtn).toBeDisabled()
    })

    it('shows translated error when resend OTP fails', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(apiUrl('/auth/account-verifications/otp'), () => fail(429, 'TOO_MANY_REQUESTS')),
      )

      renderPage(<AccountVerificationPage email="user@example.com" onNavigate={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: tr('auth:resendCode') }))

      expect(await screen.findByText(tr('api:error.TOO_MANY_REQUESTS'))).toBeInTheDocument()
    })
  })

  describe.each(LANGS)('i18n (%s)', (lng) => {
    it('renders verification heading and button in the active language', async () => {
      await useLang(lng)
      renderPage(<AccountVerificationPage email="user@example.com" onNavigate={vi.fn()} />)

      expect(screen.getByRole('heading', { name: tr('auth:verifyTitle') })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: trRx('auth:submitVerify') })).toBeInTheDocument()
    })
  })
})
