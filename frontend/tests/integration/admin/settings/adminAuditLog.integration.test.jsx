import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminAuditLogPage from '@/modules/admin/pages/AdminAuditLogPage/AdminAuditLogPage'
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

const AUDIT_LOG_ITEM = {
  id: 1,
  adminId: 99,
  action: 'USER_LOCK',
  targetType: 'USER',
  targetId: '10',
  detail: 'Locked for spam',
  ipAddress: '127.0.0.1',
  createdAt: '2026-02-01T10:00:00',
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

function mockAuditApis({ listResponse, onListRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/audit-logs/actions'), () => ok(['USER_LOCK', 'USER_UNLOCK'])),
    http.get(apiUrl('/admin/audit-logs/target-types'), () => ok(['USER', 'BADGE'])),
    http.get(apiUrl('/admin/audit-logs'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onListRequest?.(Object.fromEntries(sp.entries()))
      if (typeof listResponse === 'function') return listResponse(sp)
      return ok(listResponse ?? makePage([AUDIT_LOG_ITEM]))
    }),
  )
}

function renderAuditPage(url = '/admin/settings/audit-logs') {
  window.history.replaceState({}, '', url)
  return renderPage(<AdminAuditLogPage onNavigate={vi.fn()} />)
}

describe('AdminAuditLogPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  it('loads audit logs with catalogs and filters by action and targetType', async () => {
    const user = userEvent.setup()
    const calls = []
    mockAuditApis({ onListRequest: (q) => calls.push(q) })

    renderAuditPage()

    expect(await screen.findByText('Locked for spam')).toBeInTheDocument()
    expect(calls[0]).toMatchObject({ page: '1', size: '20' })

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'USER_LOCK' })).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText(tr('admin:auditLogs.filterAction')), 'USER_LOCK')
    await waitFor(() => expect(calls.at(-1).action).toBe('USER_LOCK'))

    await user.selectOptions(screen.getByLabelText(tr('admin:auditLogs.filterTargetType')), 'USER')
    await waitFor(() => expect(calls.at(-1).targetType).toBe('USER'))
    expect(window.location.search).toContain('action=USER_LOCK')
  })

  it('shows date range validation error and skips API fetch when fromDate > toDate', async () => {
    const user = userEvent.setup()
    const calls = []
    mockAuditApis({ onListRequest: (q) => calls.push(q) })

    renderAuditPage()
    await screen.findByText('Locked for spam')

    await user.type(screen.getByLabelText(tr('admin:auditLogs.filterFrom')), '2026-05-10')
    await waitFor(() => expect(calls.at(-1).from).toBe('2026-05-10T00:00:00'))
    const countBeforeInvalid = calls.length

    await user.type(screen.getByLabelText(tr('admin:auditLogs.filterTo')), '2026-05-01')

    expect(await screen.findByText(tr('admin:auditLogs.dateRangeError'))).toBeInTheDocument()
    expect(calls.length).toBe(countBeforeInvalid)
  })

  it('opens AuditLogDetailModal when clicking view detail button', async () => {
    const user = userEvent.setup()
    mockAuditApis()

    renderAuditPage()
    await screen.findByText('Locked for spam')

    await user.click(screen.getByRole('button', { name: tr('admin:common.details') }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Locked for spam')).toBeInTheDocument()
    expect(within(dialog).getByText('127.0.0.1')).toBeInTheDocument()
  })

  it('shows error state and retries when loading audit logs fails', async () => {
    const user = userEvent.setup()
    let attempt = 0
    mockAuditApis({
      listResponse: () => {
        attempt += 1
        return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(makePage([AUDIT_LOG_ITEM]))
      },
    })

    renderAuditPage()

    expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
    expect(await screen.findByText('Locked for spam')).toBeInTheDocument()
  })
})
