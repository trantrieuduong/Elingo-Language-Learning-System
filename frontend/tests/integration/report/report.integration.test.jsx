import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ReportPage from '@/modules/report/pages/ReportPage'
import ReportModal from '@/modules/report/components/ReportModal/ReportModal'
import { useReportModal } from '@/modules/report/hooks/useReportModal'
import { uploadFileForVerification } from '@/services/uploadFile'
import { server } from '../../mocks/server'
import {
  apiUrl,
  ok,
  fail,
  renderApp,
  renderPage,
  loginAs,
  asGuest,
} from '../../utils/integrationUtils'
import { tr, trRx, LANGS, useLang } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))
vi.mock('@/services/uploadFile', () => ({
  uploadFileForVerification: vi.fn(),
}))

const buildReport = (overrides = {}) => ({
  id: 1,
  targetType: 'POST',
  targetId: 101,
  description: 'This post contains spam links and misleading ads.',
  status: 'PENDING',
  imageUrls: [],
  resolutionNote: null,
  resolvedAt: null,
  createdAt: '2026-11-10T09:30:00',
  ...overrides,
})

const REPORT_PENDING = buildReport()
const REPORT_RESOLVED = buildReport({
  id: 2,
  targetType: 'COMMENT',
  targetId: 202,
  description: 'Offensive language in comment section.',
  status: 'RESOLVED',
  imageUrls: ['https://cdn.example.com/evidence-1.png'],
  resolutionNote: 'Comment has been removed.',
  resolvedAt: '2026-11-11T14:15:00',
  createdAt: '2026-11-09T11:00:00',
})

const buildPage = (content, { page = 1, totalPages = 1 } = {}) => ({
  content,
  page,
  size: 10,
  totalElements: content.length,
  totalPages,
  isLast: page >= totalPages,
})

function mockReportsApi({ onListRequest, respondList, onDetailRequest, respondDetail } = {}) {
  server.use(
    http.get(apiUrl('/reports'), ({ request }) => {
      const params = new URL(request.url).searchParams
      onListRequest?.(params, request)
      return respondList
        ? respondList(params, request)
        : ok(buildPage([REPORT_PENDING, REPORT_RESOLVED]))
    }),
    http.get(apiUrl('/reports/:reportId'), ({ params, request }) => {
      onDetailRequest?.(params.reportId, request)
      return respondDetail
        ? respondDetail(params.reportId, request)
        : ok(REPORT_PENDING)
    }),
  )
}

function renderReportPage(path = '/reports', onNavigate = vi.fn()) {
  window.history.replaceState({}, '', path)
  renderPage(<ReportPage onNavigate={onNavigate} />)
  return onNavigate
}

// Kết hợp useReportModal + ReportModal như cách các page thật sử dụng
function ReportTriggerHarness({ targetType = 'POST', targetId = 42, targetLabel = 'Sample post', onSuccess }) {
  const {
    isReportOpen,
    targetType: activeType,
    targetId: activeId,
    targetLabel: activeLabel,
    openReport,
    closeReport,
  } = useReportModal()

  return (
    <div>
      <button
        type="button"
        onClick={() => openReport({ targetType, targetId, targetLabel })}
      >
        Open report
      </button>
      <ReportModal
        isOpen={isReportOpen}
        onClose={closeReport}
        targetType={activeType}
        targetId={activeId}
        targetLabel={activeLabel}
        onSuccess={onSuccess}
      />
    </div>
  )
}

describe('Report module (integration)', () => {
  beforeEach(() => {
    loginAs()
    localStorage.setItem('accessToken', 'user-access-token')
    window.scrollTo = vi.fn()
    let blobCounter = 0
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:mock-preview-${++blobCounter}`)
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  })

  describe('ReportPage (/reports)', () => {
    describe('listing & states', () => {
      it('loads user reports with default pagination and auth header', async () => {
        const onListRequest = vi.fn()
        mockReportsApi({ onListRequest })

        renderReportPage()

        expect(await screen.findByText(REPORT_PENDING.description)).toBeInTheDocument()
        expect(screen.getByText(REPORT_RESOLVED.description)).toBeInTheDocument()
        expect(screen.getByText(tr('report:targetTypes.POST'))).toBeInTheDocument()
        expect(screen.getByText(tr('report:targetTypes.COMMENT'))).toBeInTheDocument()
        expect(screen.getByText(tr('report:status.PENDING'))).toBeInTheDocument()
        expect(screen.getByText(tr('report:status.RESOLVED'))).toBeInTheDocument()

        const [params, req] = onListRequest.mock.calls[0]
        expect(params.get('page')).toBe('1')
        expect(params.get('size')).toBe('10')
        expect(req.headers.get('Authorization')).toBe('Bearer user-access-token')
      })

      it('shows the empty state when user has no reports', async () => {
        mockReportsApi({ respondList: () => ok(buildPage([])) })

        renderReportPage()

        expect(await screen.findByText(tr('report:emptyTitle'))).toBeInTheDocument()
        expect(screen.getByText(tr('report:emptyDescription'))).toBeInTheDocument()
      })

      it('shows translated server error on 500 and recovers on retry', async () => {
        let shouldFail = true
        mockReportsApi({
          respondList: () =>
            shouldFail ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(buildPage([REPORT_PENDING])),
        })
        const user = userEvent.setup()

        renderReportPage()

        expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()

        shouldFail = false
        await user.click(screen.getByRole('button', { name: tr('common:retry') }))

        expect(await screen.findByText(REPORT_PENDING.description)).toBeInTheDocument()
        expect(screen.queryByText(tr('api:error.INTERNAL_SERVER_ERROR'))).not.toBeInTheDocument()
      })

      it('shows fallback error message on network failure', async () => {
        mockReportsApi({ respondList: () => HttpResponse.error() })

        renderReportPage()

        expect(await screen.findByText(tr('report:errors.loadFailed'))).toBeInTheDocument()
        expect(screen.getByRole('button', { name: tr('common:retry') })).toBeInTheDocument()
      })
    })

    describe('report detail modal', () => {
      it('shows initial report data immediately and updates with fresh detail from GET /reports/:id', async () => {
        const freshDetail = buildReport({
          id: REPORT_PENDING.id,
          status: 'RESOLVED',
          resolutionNote: 'Confirmed violation and removed.',
          resolvedAt: '2026-11-12T10:00:00',
          imageUrls: ['https://cdn.example.com/fresh-proof.png'],
        })
        const onDetailRequest = vi.fn()
        mockReportsApi({
          respondList: () => ok(buildPage([REPORT_PENDING])),
          onDetailRequest,
          respondDetail: () => ok(freshDetail),
        })
        const user = userEvent.setup()

        renderReportPage()
        await screen.findByText(REPORT_PENDING.description)

        await user.click(screen.getByTitle(tr('report:viewDetails')))

        const dialog = await screen.findByRole('dialog')
        expect(within(dialog).getByText(tr('report:detailModalTitle'))).toBeInTheDocument()
        expect(within(dialog).getByText(REPORT_PENDING.description)).toBeInTheDocument()

        // Stale-while-revalidate: cập nhật theo response mới nhất từ GET /reports/:id
        expect(await within(dialog).findByText('Confirmed violation and removed.')).toBeInTheDocument()
        expect(within(dialog).getByText(tr('report:status.RESOLVED'))).toBeInTheDocument()
        expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'https://cdn.example.com/fresh-proof.png')
        expect(onDetailRequest).toHaveBeenCalledWith(String(REPORT_PENDING.id), expect.any(Request))
      })

      it('keeps displaying initial report data if background detail fetch fails', async () => {
        mockReportsApi({
          respondList: () => ok(buildPage([REPORT_PENDING])),
          respondDetail: () => fail(500, 'INTERNAL_SERVER_ERROR'),
        })
        const user = userEvent.setup()

        renderReportPage()
        await screen.findByText(REPORT_PENDING.description)

        await user.click(screen.getByTitle(tr('report:viewDetails')))

        const dialog = await screen.findByRole('dialog')
        await waitFor(() => {
          expect(within(dialog).getByText(REPORT_PENDING.description)).toBeInTheDocument()
          expect(within(dialog).getByText(tr('report:noResolutionNote'))).toBeInTheDocument()
          expect(within(dialog).getByText(tr('report:noImages'))).toBeInTheDocument()
        })
      })
    })
  })

  describe('ReportModal & useReportModal (create report)', () => {
    it('submits a report with trimmed description and closes modal on success', async () => {
      let submittedBody
      server.use(
        http.post(apiUrl('/reports'), async ({ request }) => {
          submittedBody = await request.json()
          return ok(buildReport({ id: 99 }), { status: 201 })
        }),
      )
      const onSuccess = vi.fn()
      const user = userEvent.setup()

      renderPage(<ReportTriggerHarness targetType="DECK" targetId={77} targetLabel="IELTS Core" onSuccess={onSuccess} />)
      await user.click(screen.getByRole('button', { name: 'Open report' }))

      expect(screen.getByRole('heading', { name: trRx('report:modalTitle') })).toBeInTheDocument()
      expect(screen.getByText(tr('report:targetTypes.DECK'))).toBeInTheDocument()
      expect(screen.getByText('IELTS Core')).toBeInTheDocument()

      await user.type(screen.getByLabelText(trRx('report:descriptionLabel')), '   Inaccurate translations in deck   ')
      await user.click(screen.getByRole('button', { name: tr('report:submit') }))

      await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
      expect(submittedBody).toEqual({
        targetType: 'DECK',
        targetId: 77,
        description: 'Inaccurate translations in deck',
        imageUrls: [],
      })
      expect(screen.queryByRole('heading', { name: trRx('report:modalTitle') })).not.toBeInTheDocument()
    })

    it('shows translated business error and keeps modal open when backend rejects', async () => {
      server.use(
        http.post(apiUrl('/reports'), () => fail(409, 'REPORT_ALREADY_EXISTS')),
      )
      const user = userEvent.setup()

      renderPage(<ReportTriggerHarness />)
      await user.click(screen.getByRole('button', { name: 'Open report' }))

      await user.type(screen.getByLabelText(trRx('report:descriptionLabel')), 'Duplicate violation report description.')
      await user.click(screen.getByRole('button', { name: tr('report:submit') }))

      expect(await screen.findByText(tr('api:error.REPORT_ALREADY_EXISTS'))).toBeInTheDocument()
      expect(screen.getByLabelText(trRx('report:descriptionLabel'))).toBeInTheDocument()
    })
  })
})
