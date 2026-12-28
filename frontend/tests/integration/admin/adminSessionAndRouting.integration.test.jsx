import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import { server } from '../../mocks/server'
import {
  apiUrl,
  ok,
  fail,
  loginAs,
  loginAsAdmin,
  asGuest,
  renderApp,
} from '../../utils/integrationUtils'
import { tr } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

describe('Admin session & routing (integration)', () => {
  beforeEach(() => {
    server.use(
      http.get(apiUrl('/public/stats'), () => ok({})),
      http.get(apiUrl('/premium/plans'), () => ok([])),
    )
  })

  it('redirects guest from /admin/tags to /login', async () => {
    asGuest()
    renderApp('/admin/tags')

    await waitFor(() => expect(window.location.pathname).toBe('/login'))
    expect(await screen.findByLabelText(tr('auth:passwordLabel'))).toBeInTheDocument()
  })

  it('redirects USER role away from /admin/settings/configs to /', async () => {
    loginAs({ role: 'USER' })
    renderApp('/admin/settings/configs')

    await waitFor(() => expect(window.location.pathname).toBe('/'))
  })

  it('lazy-loads deep-linked /admin/webhook-logs?transactionId=502 and passes query to API', async () => {
    loginAsAdmin()
    let capturedTxId = null
    server.use(
      http.get(apiUrl('/admin/premium/webhook-logs'), ({ request }) => {
        capturedTxId = new URL(request.url).searchParams.get('transactionId')
        return ok({
          content: [],
          page: 1,
          size: 20,
          totalElements: 0,
          totalPages: 0,
          isLast: true,
        })
      }),
    )

    renderApp('/admin/webhook-logs?transactionId=502')

    expect(
      await screen.findByText(tr('admin:premiumWebhookLogs.title'), { selector: 'h1' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    await waitFor(() => expect(capturedTxId).toBe('502'))
  })

  it('refreshes access token on 401 and retries the admin API request successfully', async () => {
    loginAsAdmin()
    let tagCalls = 0
    let refreshCalls = 0
    server.use(
      http.post(apiUrl('/auth/refresh'), () => {
        refreshCalls += 1
        return ok({ accessToken: `refreshed-token-${refreshCalls}` })
      }),
      http.get(apiUrl('/admin/tags'), () => {
        tagCalls += 1
        if (tagCalls === 1) {
          return fail(401, 'UNAUTHENTICATED')
        }
        return ok([{ id: 1, label: 'Recovered Tag' }])
      }),
    )

    renderApp('/admin/tags')

    expect(await screen.findByText('Recovered Tag', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(tagCalls).toBe(2)
    expect(refreshCalls).toBeGreaterThanOrEqual(2)
  })
})
