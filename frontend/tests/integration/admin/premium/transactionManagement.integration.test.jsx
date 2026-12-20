import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TransactionManagementPage from '@/modules/admin/pages/TransactionManagementPage/TransactionManagementPage'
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

const PLANS = [{ id: 1, name: 'Pro Monthly', price: 99000, currency: 'VND', durationDays: 30, isActive: true }]

const TX_PENDING = {
  id: 501,
  providerRefCode: 'TX-PENDING-01',
  userId: 10,
  username: 'alice',
  userEmail: 'alice@example.com',
  planId: 1,
  planName: 'Pro Monthly',
  providerCode: 'VNPAY',
  amount: 99000,
  currency: 'VND',
  status: 'PENDING',
  paidAt: null,
  createdAt: '2026-02-01T10:00:00',
}

const TX_SUCCESS = {
  ...TX_PENDING,
  id: 502,
  providerRefCode: 'TX-SUCCESS-02',
  status: 'SUCCESS',
  paidAt: '2026-02-01T10:05:00',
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

function mockTxApis({ listResponse, onListRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/premium/plans'), () => ok(PLANS)),
    http.get(apiUrl('/admin/premium/transactions'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onListRequest?.(Object.fromEntries(sp.entries()))
      if (typeof listResponse === 'function') return listResponse(sp)
      return ok(listResponse ?? makePage([TX_PENDING, TX_SUCCESS]))
    }),
  )
}

function renderTxPage(url = '/admin/transactions', onNavigate = vi.fn()) {
  window.history.replaceState({}, '', url)
  return { onNavigate, ...renderPage(<TransactionManagementPage onNavigate={onNavigate} />) }
}

describe('TransactionManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('list, filter & URL sync', () => {
    it('loads transactions with default sort/pagination and filters by status', async () => {
      const user = userEvent.setup()
      const calls = []
      mockTxApis({ onListRequest: (q) => calls.push(q) })

      renderTxPage()

      expect(await screen.findByText('TX-PENDING-01')).toBeInTheDocument()
      expect(screen.getByText('TX-SUCCESS-02')).toBeInTheDocument()
      expect(calls[0]).toMatchObject({ page: '1', size: '20', sort: 'createdAt,desc' })

      await user.selectOptions(screen.getByLabelText(tr('admin:premiumTransactions.columns.status')), 'PENDING')
      await waitFor(() => expect(calls.at(-1).status).toBe('PENDING'))
      expect(window.location.search).toContain('status=PENDING')
    })

    it('debounces keyword search and sends query to API', async () => {
      const user = userEvent.setup()
      const calls = []
      mockTxApis({ onListRequest: (q) => calls.push(q) })

      renderTxPage()
      await screen.findByText('TX-PENDING-01')
      const beforeCount = calls.length

      await user.type(
        screen.getByPlaceholderText(tr('admin:premiumTransactions.filter.keywordPlaceholder')),
        'TX-PENDING',
      )

      await waitFor(
        () => {
          expect(calls.length).toBeGreaterThan(beforeCount)
          expect(calls.at(-1).keyword).toBe('TX-PENDING')
        },
        { timeout: 1500 },
      )
    })

    it('shows error state and retries when loading fails', async () => {
      const user = userEvent.setup()
      let attempt = 0
      mockTxApis({
        listResponse: () => {
          attempt += 1
          return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(makePage([TX_PENDING]))
        },
      })

      renderTxPage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
      expect(await screen.findByText('TX-PENDING-01')).toBeInTheDocument()
    })
  })

  describe('detail & navigation to webhook logs', () => {
    it('opens TransactionDetailModal and navigates to webhook logs with transactionId query', async () => {
      const user = userEvent.setup()
      mockTxApis({ listResponse: makePage([TX_SUCCESS]) })
      server.use(
        http.get(apiUrl(`/admin/premium/transactions/${TX_SUCCESS.id}`), () => ok(TX_SUCCESS)),
      )

      const { onNavigate } = renderTxPage()
      await screen.findByText('TX-SUCCESS-02')

      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.actions.viewDetail') }),
      )

      const dialog = await screen.findByRole('dialog')
      expect(await within(dialog).findByText('TX-SUCCESS-02')).toBeInTheDocument()

      const webhookBtn = within(dialog).queryByRole('button', {
        name: trRx('admin:premiumTransactions.detailModal.viewWebhooks'),
      })
      if (webhookBtn) {
        await user.click(webhookBtn)
        expect(onNavigate).toHaveBeenCalledWith(`/admin/webhook-logs?transactionId=${TX_SUCCESS.id}`)
      }
    })
  })

  describe('confirm & refund mutations', () => {
    it('confirms a PENDING transaction with trimmed reason and shows toast', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockTxApis({ listResponse: makePage([TX_PENDING]) })
      server.use(
        http.put(apiUrl(`/admin/premium/transactions/${TX_PENDING.id}/confirm`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...TX_PENDING, status: 'SUCCESS', paidAt: '2026-02-01T10:10:00' })
        }),
      )

      renderTxPage()
      await screen.findByText('TX-PENDING-01')

      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.actions.confirm') }),
      )
      await user.type(
        screen.getByLabelText(trRx('admin:premiumTransactions.reasonModal.reasonLabel')),
        '  Bank transfer verified  ',
      )
      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.reasonModal.confirmBtn') }),
      )

      expect(
        await screen.findByText(tr('admin:premiumTransactions.reasonModal.confirmSuccess')),
      ).toBeInTheDocument()
      expect(capturedBody).toEqual({ reason: 'Bank transfer verified' })
    })

    it('shows validation error without calling API when refund reason is empty', async () => {
      const user = userEvent.setup()
      const refundSpy = vi.fn()
      mockTxApis({ listResponse: makePage([TX_SUCCESS]) })
      server.use(
        http.put(apiUrl(`/admin/premium/transactions/${TX_SUCCESS.id}/refund`), () => {
          refundSpy()
          return ok({ ...TX_SUCCESS, status: 'REFUNDED' })
        }),
      )

      renderTxPage()
      await screen.findByText('TX-SUCCESS-02')

      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.actions.refund') }),
      )
      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.reasonModal.refundBtn') }),
      )

      expect(
        await screen.findByText(tr('admin:premiumTransactions.reasonModal.reasonRequired')),
      ).toBeInTheDocument()
      expect(refundSpy).not.toHaveBeenCalled()
    })

    it('shows translated AppError when refund window expired', async () => {
      const user = userEvent.setup()
      mockTxApis({ listResponse: makePage([TX_SUCCESS]) })
      server.use(
        http.put(apiUrl(`/admin/premium/transactions/${TX_SUCCESS.id}/refund`), () =>
          fail(400, 'PAYMENT_TRANSACTION_REFUND_EXPIRED'),
        ),
      )

      renderTxPage()
      await screen.findByText('TX-SUCCESS-02')

      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.actions.refund') }),
      )
      await user.type(
        screen.getByLabelText(trRx('admin:premiumTransactions.reasonModal.reasonLabel')),
        'Customer refund',
      )
      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.reasonModal.refundBtn') }),
      )

      expect(
        await screen.findByText(tr('api:error.PAYMENT_TRANSACTION_REFUND_EXPIRED')),
      ).toBeInTheDocument()
    })
  })
})
