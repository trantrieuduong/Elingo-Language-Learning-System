// LƯU Ý: file mẫu này khớp với code của LessonListPage/ReportModal tại thời điểm viết.
// Học cách tổ chức; mọi assert hành vi (disabled, thông báo lỗi, điều kiện hiện nút) phải xác nhận lại từ code hiện tại.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LessonListPage from '@/modules/learning/lesson/pages/LessonListPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderPage, loginAs, asGuest } from '../../utils/integrationUtils'
import { tr, trRx, LANGS, useLang } from '../../utils/i18n'

// Chỉ mock ranh giới ngoài: WebSocket (AuthProvider tự kết nối) và upload R2 (ReportModal).
vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))
vi.mock('@/services/uploadFile', () => ({ uploadFileForVerification: vi.fn() }))

// ---------- Dữ liệu mẫu (khớp LessonResponse / PageResponse của backend) ----------
const CEFR_LEVELS = [
  { id: 1, label: 'A1' },
  { id: 2, label: 'A2' },
]
const TAGS = [
  { id: 10, label: 'Travel' },
  { id: 11, label: 'Food' },
]

const buildLesson = (overrides = {}) => ({
  id: 1,
  title: 'Ordering coffee',
  slug: 'ordering-coffee',
  description: 'Learn to order a coffee',
  isPremium: false,
  durationMs: 125000,
  sourceUrl: 'https://www.youtube.com/watch?v=abc123xyz00',
  thumbnailUrl: null,
  publishedAt: '2026-11-01T08:00:00',
  tags: [TAGS[0]],
  cefrLevels: [CEFR_LEVELS[0]],
  userProgress: null,
  ...overrides,
})

const LESSON_A = buildLesson()
const LESSON_B = buildLesson({ id: 2, title: 'At the airport', slug: 'at-the-airport', isPremium: true })

const buildPage = (content, { page = 1, totalPages = 1 } = {}) => ({
  content,
  page,
  size: 9,
  totalElements: content.length,
  totalPages,
  isLast: page >= totalPages,
})

// Dựng handler cho GET /lessons; `onRequest` nhận URLSearchParams của từng request để assert.
// `respond` quyết định trả gì theo query (mặc định luôn trả 1 trang chứa LESSON_A, LESSON_B).
function mockLessonApi({ onRequest, respond } = {}) {
  server.use(
    http.get(apiUrl('/cefr-levels'), () => ok(CEFR_LEVELS)),
    http.get(apiUrl('/tags'), () => ok(TAGS)),
    http.get(apiUrl('/lessons'), ({ request }) => {
      const params = new URL(request.url).searchParams
      onRequest?.(params)
      return respond ? respond(params) : ok(buildPage([LESSON_A, LESSON_B]))
    }),
  )
}

const lastParams = (spy) => spy.mock.calls.at(-1)[0]
const renderLessonList = (onNavigate = vi.fn()) => {
  window.history.replaceState({}, '', '/lessons')
  renderPage(<LessonListPage onNavigate={onNavigate} />)
  return onNavigate
}

describe('Lesson list (integration)', () => {
  beforeEach(() => {
    loginAs()
  })

  describe('listing', () => {
    it('loads lessons with the default query and shows card details', async () => {
      const onRequest = vi.fn()
      mockLessonApi({ onRequest })
      renderLessonList()

      expect(await screen.findByText(LESSON_A.title)).toBeInTheDocument()
      expect(screen.getByText(LESSON_B.title)).toBeInTheDocument()
      expect(screen.getAllByText('02:05')).toHaveLength(2) // durationMs 125000 -> hiển thị mm:ss trên cả 2 card
      expect(screen.getByText(tr('learning:lessonList.premium'))).toBeInTheDocument() // chỉ LESSON_B là premium

      const first = onRequest.mock.calls[0][0]
      expect(first.get('page')).toBe('1')
      expect(first.has('keyword')).toBe(false)
      expect(first.has('cefrLevelIds')).toBe(false)
      expect(first.has('tagIds')).toBe(false)
    })

    it('shows the empty state when the API returns no lessons', async () => {
      mockLessonApi({ respond: () => ok(buildPage([])) })
      renderLessonList()

      expect(await screen.findByText(tr('learning:lessonList.emptyTitle'))).toBeInTheDocument()
      expect(screen.getByText(tr('learning:lessonList.emptyDefault'))).toBeInTheDocument()
    })

    it('shows a retryable error state on 500 and recovers after retry', async () => {
      let shouldFail = true
      mockLessonApi({ respond: () => (shouldFail ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(buildPage([LESSON_A]))) })
      const user = userEvent.setup()
      renderLessonList()

      expect(await screen.findByText(tr('common:loadError'))).toBeInTheDocument()

      shouldFail = false
      await user.click(screen.getByRole('button', { name: tr('common:retry') }))

      expect(await screen.findByText(LESSON_A.title)).toBeInTheDocument()
      expect(screen.queryByText(tr('common:loadError'))).not.toBeInTheDocument()
    })
  })

  describe('filter, search and pagination', () => {
    it('sends cefrLevelIds and syncs the URL when a CEFR pill is selected', async () => {
      const onRequest = vi.fn()
      mockLessonApi({ onRequest })
      const user = userEvent.setup()
      renderLessonList()
      await screen.findByText(LESSON_A.title)

      await user.click(await screen.findByRole('button', { name: 'A2' }))

      await waitFor(() => expect(lastParams(onRequest).getAll('cefrLevelIds')).toEqual(['2']))
      expect(window.location.search).toBe('?cefr=2')
    })

    it('sends repeated tagIds keys for multiple tags, and clears them with the clear-filters button', async () => {
      const onRequest = vi.fn()
      mockLessonApi({ onRequest })
      const user = userEvent.setup()
      renderLessonList()
      await screen.findByText(LESSON_A.title)

      await user.click(await screen.findByRole('button', { name: 'Travel' }))
      await user.click(screen.getByRole('button', { name: 'Food' }))
      // Mảng được gửi dạng key lặp lại (tagIds=10&tagIds=11) chứ không phải tagIds[]
      await waitFor(() => expect(lastParams(onRequest).getAll('tagIds')).toEqual(['10', '11']))

      await user.click(screen.getByRole('button', { name: trRx('common:filter.clearFilters') }))

      await waitFor(() => expect(lastParams(onRequest).has('tagIds')).toBe(false))
      expect(window.location.search).toBe('')
    })

    it('debounces the search box into a single keyword request', async () => {
      const onRequest = vi.fn()
      mockLessonApi({ onRequest })
      const user = userEvent.setup()
      renderLessonList()
      await screen.findByText(LESSON_A.title)
      const callsBeforeTyping = onRequest.mock.calls.length

      await user.type(screen.getByPlaceholderText(tr('learning:lessonList.searchPlaceholder')), 'coffee')

      // Debounce 500ms: chờ request có keyword hoàn chỉnh, không phải từng phím
      await waitFor(() => expect(lastParams(onRequest).get('keyword')).toBe('coffee'), { timeout: 3000 })
      const keywordCalls = onRequest.mock.calls.slice(callsBeforeTyping).map(([p]) => p.get('keyword'))
      expect(keywordCalls).toEqual(['coffee'])
      expect(window.location.search).toBe('?q=coffee')
    })

    it('requests the chosen page and shows the filtered empty state with a way out', async () => {
      const onRequest = vi.fn()
      mockLessonApi({
        onRequest,
        respond: (params) => {
          if (params.get('keyword') === 'nothing') return ok(buildPage([]))
          return ok(buildPage([LESSON_A], { page: Number(params.get('page')), totalPages: 3 }))
        },
      })
      const user = userEvent.setup()
      renderLessonList()
      await screen.findByText(LESSON_A.title)

      await user.click(screen.getByRole('button', { name: '2' }))
      await waitFor(() => expect(lastParams(onRequest).get('page')).toBe('2'))
      expect(window.location.search).toBe('?page=2')

      // Tìm kiếm không có kết quả -> trang quay về 1 và hiện empty state "do bộ lọc"
      await user.type(screen.getByPlaceholderText(tr('learning:lessonList.searchPlaceholder')), 'nothing')
      expect(await screen.findByText(tr('learning:lessonList.emptyFilter'), {}, { timeout: 3000 })).toBeInTheDocument()
      expect(lastParams(onRequest).get('page')).toBe('1')
    })

    it('restores filters, keyword and page from the URL on first load', async () => {
      const onRequest = vi.fn()
      mockLessonApi({ onRequest })
      window.history.replaceState({}, '', '/lessons?q=coffee&cefr=2&tag=10&page=2')
      renderPage(<LessonListPage onNavigate={vi.fn()} />)

      await screen.findByText(LESSON_A.title)
      const params = onRequest.mock.calls.at(-1)[0]
      expect(params.get('keyword')).toBe('coffee')
      expect(params.getAll('cefrLevelIds')).toEqual(['2'])
      expect(params.getAll('tagIds')).toEqual(['10'])
      expect(params.get('page')).toBe('2')
    })
  })

  describe('opening a lesson', () => {
    it('shows the progress of each mode and navigates with returnTo when a mode is chosen', async () => {
      const inProgress = buildLesson({
        userProgress: { dictationStatus: 'IN_PROGRESS', dictationProgressPct: 40.4, shadowingStatus: 'COMPLETED', shadowingProgressPct: 100 },
      })
      mockLessonApi({ respond: () => ok(buildPage([inProgress])) })
      const user = userEvent.setup()
      const onNavigate = renderLessonList()

      await user.click(await screen.findByText(inProgress.title))
      const dialog = await screen.findByRole('dialog')

      expect(within(dialog).getByText(tr('learning:lessonMode.progressPct', { pct: 40 }))).toBeInTheDocument()
      expect(within(dialog).getByText(tr('learning:lessonMode.completedPct'))).toBeInTheDocument()

      await user.click(within(dialog).getByText(tr('learning:lessonMode.dictationDesc')))

      expect(onNavigate).toHaveBeenCalledWith('/lessons/dictation/ordering-coffee', { returnTo: '/lessons' })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  describe('reporting a lesson', () => {
    async function openReportForm(user) {
      await user.click((await screen.findAllByRole('button', { name: 'More options' }))[0])
      // Nút option có thêm icon (text 'flag') nên tên accessible không khớp chính xác -> dùng regex
      await user.click(await screen.findByRole('button', { name: trRx('report:report') }))
      return screen.findByLabelText(trRx('report:descriptionLabel'))
    }

    it('posts the report and shows a success toast', async () => {
      mockLessonApi()
      let body
      server.use(http.post(apiUrl('/reports'), async ({ request }) => {
        body = await request.json()
        return ok({ id: 5 }, { status: 201 })
      }))
      const user = userEvent.setup()
      renderLessonList()

      const textarea = await openReportForm(user)
      await user.type(textarea, '  Contains inappropriate content  ')
      await user.click(screen.getByRole('button', { name: tr('report:submit') }))

      expect(await screen.findByText(tr('report:successMessage'))).toBeInTheDocument()
      expect(body).toEqual({
        targetType: 'LESSON',
        targetId: LESSON_A.id,
        description: 'Contains inappropriate content',
        imageUrls: [],
      })
    })

    it('does not call the API when submitting an empty description', async () => {
      mockLessonApi()
      const post = vi.fn()
      server.use(http.post(apiUrl('/reports'), () => { post(); return ok({}) }))
      const user = userEvent.setup()
      renderLessonList()

      await openReportForm(user)
      // Dù nút bị disabled hay form tự validate lúc gửi, request không được phép đi ra
      await user.click(screen.getByRole('button', { name: tr('report:submit') }))

      expect(post).not.toHaveBeenCalled()
      expect(screen.getByLabelText(trRx('report:descriptionLabel'))).toBeInTheDocument() // form vẫn mở
    })

    it('keeps the form open and shows the translated error when the backend rejects', async () => {
      mockLessonApi()
      server.use(http.post(apiUrl('/reports'), () => fail(404, 'LESSON_NOT_FOUND')))
      const user = userEvent.setup()
      renderLessonList()

      const textarea = await openReportForm(user)
      await user.type(textarea, 'This lesson is broken for sure')
      await user.click(screen.getByRole('button', { name: tr('report:submit') }))

      expect(await screen.findByText(tr('api:error.LESSON_NOT_FOUND'))).toBeInTheDocument()
      expect(screen.getByLabelText(trRx('report:descriptionLabel'))).toBeInTheDocument()
    })

    it('hides the options menu for guests', async () => {
      asGuest()
      mockLessonApi()
      renderLessonList()

      await screen.findByText(LESSON_A.title)
      expect(screen.queryByRole('button', { name: 'More options' })).not.toBeInTheDocument()
    })
  })

  describe.each(LANGS)('i18n [%s]', (lng) => {
    it('renders the empty state in the active language', async () => {
      await useLang(lng)
      mockLessonApi({ respond: () => ok(buildPage([])) })
      renderLessonList()

      expect(await screen.findByText(tr('learning:lessonList.emptyTitle'))).toBeInTheDocument()
    })
  })
})
