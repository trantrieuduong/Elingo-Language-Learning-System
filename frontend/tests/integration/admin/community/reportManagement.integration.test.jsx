import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ReportManagementPage from '@/modules/admin/pages/ReportManagementPage/ReportManagementPage'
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

const PENDING_REPORT = {
  id: 601,
  targetType: 'POST',
  targetId: 301,
  reporterId: 10,
  reporterUsername: 'alice',
  description: 'Contains spam links',
  imageUrls: [],
  status: 'PENDING',
  createdAt: '2026-02-01T12:00:00',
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

function mockReportsApi({ listResponse, onListRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/community/reports'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onListRequest?.(Object.fromEntries(sp.entries()))
      if (typeof listResponse === 'function') return listResponse(sp)
      return ok(listResponse ?? makePage([PENDING_REPORT]))
    }),
  )
}

function renderReportsPage(url = '/admin/reports') {
  window.history.replaceState({}, '', url)
  return renderPage(<ReportManagementPage onNavigate={vi.fn()} />)
}

describe('ReportManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  it('loads PENDING reports by default with standard pagination/sort contract', async () => {
    const calls = []
    mockReportsApi({ onListRequest: (q) => calls.push(q) })

    renderReportsPage()

    expect(await screen.findByText('Contains spam links')).toBeInTheDocument()
    expect(calls[0]).toMatchObject({
      status: 'PENDING',
      page: '1',
      size: '20',
      sort: 'createdAt,desc',
    })
  })

  it('resolves a report with optional note, shows toast and reloads list', async () => {
    const user = userEvent.setup()
    let capturedBody
    let listCalls = 0
    mockReportsApi({
      onListRequest: () => {
        listCalls += 1
      },
    })
    server.use(
      http.put(apiUrl(`/admin/community/reports/${PENDING_REPORT.id}/resolve`), async ({ request }) => {
        capturedBody = await request.json()
        return ok({ ...PENDING_REPORT, status: 'RESOLVED' })
      }),
    )

    renderReportsPage()
    await screen.findByText('Contains spam links')
    const beforeReload = listCalls

    await user.click(screen.getByRole('button', { name: tr('admin:reports.actions.resolve') }))
    await user.type(
      screen.getByLabelText(trRx('admin:reports.decision.noteLabel')),
      '  Post removed  ',
    )
    await user.click(screen.getAllByRole('button', { name: tr('admin:reports.actions.resolve') }).at(-1))

    expect(await screen.findByText(tr('admin:reports.toast.resolved'))).toBeInTheDocument()
    expect(capturedBody).toEqual({ resolutionNote: 'Post removed' })
    await waitFor(() => expect(listCalls).toBeGreaterThan(beforeReload))
  })

  it('requires a resolution note when rejecting and submits trimmed note', async () => {
    const user = userEvent.setup()
    let capturedBody
    mockReportsApi()
    server.use(
      http.put(apiUrl(`/admin/community/reports/${PENDING_REPORT.id}/reject`), async ({ request }) => {
        capturedBody = await request.json()
        return ok({ ...PENDING_REPORT, status: 'REJECTED' })
      }),
    )

    renderReportsPage()
    await screen.findByText('Contains spam links')

    await user.click(screen.getByRole('button', { name: tr('admin:reports.actions.reject') }))
    const confirmBtn = screen.getAllByRole('button', { name: tr('admin:reports.actions.reject') }).at(-1)
    await user.click(confirmBtn)

    expect(await screen.findByText(tr('admin:reports.decision.noteRequired'))).toBeInTheDocument()
    expect(capturedBody).toBeUndefined()

    await user.type(screen.getByLabelText(trRx('admin:reports.decision.noteLabel')), '  No violation  ')
    await user.click(confirmBtn)

    expect(await screen.findByText(tr('admin:reports.toast.rejected'))).toBeInTheDocument()
    expect(capturedBody).toEqual({ resolutionNote: 'No violation' })
  })

  it('shows translated AppError when report was already resolved', async () => {
    const user = userEvent.setup()
    mockReportsApi()
    server.use(
      http.put(apiUrl(`/admin/community/reports/${PENDING_REPORT.id}/resolve`), () =>
        fail(409, 'REPORT_ALREADY_RESOLVED'),
      ),
    )

    renderReportsPage()
    await screen.findByText('Contains spam links')

    await user.click(screen.getByRole('button', { name: tr('admin:reports.actions.resolve') }))
    await user.click(screen.getAllByRole('button', { name: tr('admin:reports.actions.resolve') }).at(-1))

    expect(await screen.findByText(tr('api:error.REPORT_ALREADY_RESOLVED'))).toBeInTheDocument()
  })
})
