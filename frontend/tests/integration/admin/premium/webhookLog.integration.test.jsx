import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WebhookLogPage from '@/modules/admin/pages/WebhookLogPage/WebhookLogPage'
import { server } from '../../../mocks/server'
import { apiUrl, ok, fail, loginAsAdmin, renderPage } from '../../../utils/integrationUtils'
import { tr, trRx } from '../../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const LOG_ITEM = {
  id: 801,
  providerId: 2,
  providerCode: 'VNPAY',
  transactionId: 502,
  eventId: 'evt_abc123',
  signatureValid: true,
  status: 'PROCESSED',
  receivedAt: '2026-02-01T10:05:00',
  processedAt: '2026-02-01T10:05:01',
}

const makePage = (content, overrides = {}) => ({
  content,
  page: 1,
  size: 20,
  totalElements: content.length,
  totalPages: 1,
  isLast: true,
  ...overrides,
})

function mockWebhookApi({ listResponse, onListRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/premium/webhook-logs'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onListRequest?.(Object.fromEntries(sp.entries()))
      if (typeof listResponse === 'function') return listResponse(sp)
      return ok(listResponse ?? makePage([LOG_ITEM]))
    }),
  )
}

function renderWebhookPage({ url = '/admin/webhook-logs', initialTransactionId = '' } = {}) {
  window.history.replaceState({}, '', url)
  return renderPage(
    <WebhookLogPage initialTransactionId={initialTransactionId} onNavigate={vi.fn()} />,
  )
}

describe('WebhookLogPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  it('initializes transactionId filter from initialTransactionId prop', async () => {
    const calls = []
    mockWebhookApi({ onListRequest: (q) => calls.push(q) })

    renderWebhookPage({ initialTransactionId: '502' })

    expect(await screen.findByText('evt_abc123')).toBeInTheDocument()
    expect(calls[0]).toMatchObject({
      transactionId: '502',
      page: '1',
      size: '20',
      sort: 'receivedAt,desc',
    })
  })

  it('filters by status and signature validity and syncs URL', async () => {
    const user = userEvent.setup()
    const calls = []
    mockWebhookApi({ onListRequest: (q) => calls.push(q) })

    renderWebhookPage()
    await screen.findByText('evt_abc123')

    await user.selectOptions(screen.getByLabelText(tr('admin:premiumWebhookLogs.columns.status')), 'FAILED')
    await waitFor(() => expect(calls.at(-1).status).toBe('FAILED'))

    await user.selectOptions(screen.getByLabelText(tr('admin:premiumWebhookLogs.columns.signature')), 'false')
    await waitFor(() => expect(calls.at(-1).signatureValid).toBe('false'))
    expect(window.location.search).toContain('signatureValid=false')
  })

  it('opens detail modal and fetches webhook raw payload', async () => {
    const user = userEvent.setup()
    mockWebhookApi()
    server.use(
      http.get(apiUrl(`/admin/premium/webhook-logs/${LOG_ITEM.id}`), () =>
        ok({ ...LOG_ITEM, rawPayload: '{"event":"paid"}' }),
      ),
    )

    renderWebhookPage()
    await screen.findByText('evt_abc123')

    await user.click(
      screen.getByRole('button', { name: trRx('admin:premiumWebhookLogs.actions.viewDetail') }),
    )

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText(/evt_abc123/)).toBeInTheDocument()
  })

  it('shows error state and retries when loading webhook logs fails', async () => {
    const user = userEvent.setup()
    let attempt = 0
    mockWebhookApi({
      listResponse: () => {
        attempt += 1
        return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(makePage([LOG_ITEM]))
      },
    })

    renderWebhookPage()

    expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
    expect(await screen.findByText('evt_abc123')).toBeInTheDocument()
  })
})
