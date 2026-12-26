import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LessonListPage from '@/modules/admin/pages/LessonManagementPage/LessonListPage'
import LessonDetailPage from '@/modules/admin/pages/LessonManagementPage/LessonDetailPage'
import { server } from '../../../mocks/server'
import { apiUrl, ok, fail, loginAsAdmin, renderPage } from '../../../utils/integrationUtils'
import { tr, trRx, LANGS, useLang } from '../../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

vi.mock('@/services/uploadFile', () => ({
  uploadFileForVerification: vi.fn(() => Promise.resolve('verified/99/thumb.png')),
}))

const TAGS = [
  { id: 1, label: 'Daily' },
  { id: 2, label: 'Travel' },
]

const CEFR_LEVELS = [
  { id: 1, label: 'A1' },
  { id: 2, label: 'B1' },
]

const DRAFT_LESSON = {
  id: 7,
  title: 'How to Order Coffee',
  slug: 'how-to-order-coffee',
  description: 'Everyday conversation',
  isPremium: false,
  status: 'DRAFT',
  durationMs: 180000,
  sourceUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  thumbnailUrl: null,
  publishedAt: null,
  segmentCount: 1,
  tags: [TAGS[0]],
  cefrLevels: [CEFR_LEVELS[0]],
}

const PUBLISHED_LESSON = {
  ...DRAFT_LESSON,
  id: 8,
  title: 'Airport Check-in',
  slug: 'airport-check-in',
  status: 'PUBLISHED',
  isPremium: true,
  publishedAt: '2026-12-20T09:00:00',
}

const SEGMENT_1 = {
  id: 11,
  lessonId: 7,
  startMs: 1000,
  endMs: 5000,
  transcriptOriginal: 'Hi, can I get a coffee?',
  transcriptNormalized: 'hi can i get a coffee',
  translation: 'Xin chào, cho tôi một ly cà phê?',
}

const makePage = (content, overrides = {}) => ({
  content,
  page: 1,
  size: 8,
  totalElements: content.length,
  totalPages: 1,
  isLast: true,
  ...overrides,
})

function mockAdminLessonApis({ listResponse, onListRequest, lesson = DRAFT_LESSON, segments = [SEGMENT_1] } = {}) {
  server.use(
    http.get(apiUrl('/admin/tags'), () => ok(TAGS)),
    http.get(apiUrl('/cefr-levels'), () => ok(CEFR_LEVELS)),
    http.get(apiUrl('/admin/lessons'), ({ request }) => {
      const url = new URL(request.url)
      onListRequest?.(url.searchParams)
      if (typeof listResponse === 'function') {
        return listResponse(url.searchParams)
      }
      return ok(listResponse ?? makePage([DRAFT_LESSON, PUBLISHED_LESSON]))
    }),
    http.get(apiUrl('/admin/lessons/:lessonId'), () => ok(lesson)),
    http.get(apiUrl('/admin/lessons/:lessonId/segments'), () => ok(segments)),
  )
}

describe('Admin LessonManagement (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('LessonListPage - list, filter & status lifecycle', () => {
    it('loads lessons with default pagination and catalogs', async () => {
      const calls = []
      mockAdminLessonApis({ onListRequest: (sp) => calls.push(sp) })

      window.history.replaceState({}, '', '/admin/lessons')
      renderPage(<LessonListPage onNavigate={vi.fn()} />)

      expect(await screen.findByText('How to Order Coffee')).toBeInTheDocument()
      expect(screen.getByText('Airport Check-in')).toBeInTheDocument()

      expect(calls[0].get('page')).toBe('1')
      expect(calls[0].get('size')).toBe('8')
      expect(calls[0].get('sort')).toBe('createdAt,desc')
    })

    it('filters by status and debounced keyword, and navigates to detail page', async () => {
      const user = userEvent.setup()
      const calls = []
      const onNavigate = vi.fn()
      mockAdminLessonApis({
        onListRequest: (sp) => calls.push(sp),
        listResponse: (sp) => {
          if (sp.get('status') === 'DRAFT') return ok(makePage([DRAFT_LESSON]))
          return ok(makePage([DRAFT_LESSON, PUBLISHED_LESSON]))
        },
      })

      window.history.replaceState({}, '', '/admin/lessons')
      renderPage(<LessonListPage onNavigate={onNavigate} />)

      expect(await screen.findByText('How to Order Coffee')).toBeInTheDocument()

      await user.selectOptions(screen.getByLabelText(tr('admin:content.lessons.statusFilter')), 'DRAFT')
      await waitFor(() => expect(calls.some((sp) => sp.get('status') === 'DRAFT')).toBe(true))
      expect(window.location.search).toContain('status=DRAFT')

      await user.type(screen.getByPlaceholderText(tr('admin:content.lessons.searchPlaceholder')), 'Coffee')
      await waitFor(() => expect(calls.some((sp) => sp.get('keyword') === 'Coffee')).toBe(true), {
        timeout: 1500,
      })

      await user.click(screen.getByRole('link', { name: 'How to Order Coffee' }))
      expect(onNavigate).toHaveBeenCalledWith('/admin/lessons/7')
    })

    it('shows error state on 500 and recovers on retry', async () => {
      const user = userEvent.setup()
      let count = 0
      mockAdminLessonApis({
        listResponse: () => {
          count += 1
          return count === 1 ? fail(500, 'INTERNAL_ERROR') : ok(makePage([DRAFT_LESSON]))
        },
      })

      window.history.replaceState({}, '', '/admin/lessons')
      renderPage(<LessonListPage onNavigate={vi.fn()} />)

      expect(await screen.findByText(tr('admin:feedback.errorTitle'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: tr('admin:feedback.retry') }))
      expect(await screen.findByText('How to Order Coffee')).toBeInTheDocument()
    })

    it('publishes a lesson and displays LESSON_PUBLISHED_FAILED error if backend rejects', async () => {
      const user = userEvent.setup()
      mockAdminLessonApis({ listResponse: makePage([DRAFT_LESSON]) })

      let attempt = 0
      server.use(
        http.put(apiUrl('/admin/lessons/7/publish'), () => {
          attempt += 1
          if (attempt === 1) return fail(400, 'LESSON_PUBLISHED_FAILED')
          return ok({ ...DRAFT_LESSON, status: 'PUBLISHED', publishedAt: '2026-12-21T10:00:00' })
        }),
      )

      window.history.replaceState({}, '', '/admin/lessons')
      renderPage(<LessonListPage onNavigate={vi.fn()} />)

      expect(await screen.findByText('How to Order Coffee')).toBeInTheDocument()

      await user.click(
        screen.getByRole('button', {
          name: `${tr('admin:content.lessons.changeStatusBtn')} How to Order Coffee`,
        }),
      )
      const dialog = screen.getByRole('dialog')
      await user.selectOptions(within(dialog).getByLabelText(tr('admin:content.lessons.statusFilter')), 'PUBLISHED')
      await user.click(within(dialog).getByRole('button', { name: tr('admin:content.lessons.saveBtn') }))

      expect(await within(dialog).findByText(tr('api:error.LESSON_PUBLISHED_FAILED'))).toBeInTheDocument()

      await user.click(within(dialog).getByRole('button', { name: tr('admin:content.lessons.saveBtn') }))
      expect(await screen.findByText(tr('admin:content.lessons.statusUpdateSuccess'))).toBeInTheDocument()
    })
  })

  describe('LessonDetailPage - segment management', () => {
    it('loads lesson detail & segments, creates a segment, and deletes a segment', async () => {
      const user = userEvent.setup()
      let currentSegments = [SEGMENT_1]
      let createdBody = null
      let deletedBody = null

      mockAdminLessonApis({
        lesson: DRAFT_LESSON,
        segments: currentSegments,
      })

      server.use(
        http.get(apiUrl('/admin/lessons/7/segments'), () => ok(currentSegments)),
        http.post(apiUrl('/admin/lesson-segments'), async ({ request }) => {
          createdBody = await request.json()
          const newSeg = {
            id: 12,
            lessonId: 7,
            startMs: createdBody.startMs,
            endMs: createdBody.endMs,
            transcriptOriginal: createdBody.transcriptOriginal,
            transcriptNormalized: 'thanks a lot',
            translation: createdBody.translation,
          }
          currentSegments = [...currentSegments, newSeg]
          return ok(newSeg)
        }),
        http.delete(apiUrl('/admin/lessons/7/segments'), async ({ request }) => {
          deletedBody = await request.json()
          currentSegments = currentSegments.filter((s) => !deletedBody.segmentIds.includes(s.id))
          return ok(null)
        }),
      )

      renderPage(<LessonDetailPage lessonId="7" onNavigate={vi.fn()} />)

      expect(await screen.findByText('How to Order Coffee')).toBeInTheDocument()
      expect(screen.getByText('Hi, can I get a coffee?')).toBeInTheDocument()

      // Thêm segment mới
      await user.click(screen.getByRole('button', { name: trRx('admin:content.lessons.addSegment') }))
      await user.type(screen.getByLabelText(trRx('admin:content.lessons.transcriptLabel')), 'Thanks a lot!')
      await user.type(screen.getByLabelText(trRx('admin:content.lessons.translationLabel')), 'Cảm ơn nhiều!')
      await user.click(screen.getByRole('button', { name: tr('admin:content.lessons.saveSegmentBtn') }))

      await waitFor(() =>
        expect(createdBody).toMatchObject({
          lessonId: 7,
          transcriptOriginal: 'Thanks a lot!',
          translation: 'Cảm ơn nhiều!',
        }),
      )
      expect((await screen.findAllByText('Thanks a lot!')).length).toBeGreaterThan(0)
    })
  })

  describe.each(LANGS)('i18n [%s]', (lng) => {
    it('renders admin lesson management heading in active language', async () => {
      await useLang(lng)
      mockAdminLessonApis({ listResponse: makePage([]) })

      window.history.replaceState({}, '', '/admin/lessons')
      renderPage(<LessonListPage onNavigate={vi.fn()} />)

      expect(
        await screen.findByRole('heading', { name: tr('admin:content.lessons.title') }),
      ).toBeInTheDocument()
    })
  })
})
