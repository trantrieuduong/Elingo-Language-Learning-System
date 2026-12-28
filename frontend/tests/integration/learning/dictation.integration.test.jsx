import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DictationPage from '@/modules/learning/dictation/pages/DictationPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, loginAs, renderPage } from '../../utils/integrationUtils'
import { tr, trRx, LANGS, useLang } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const LESSON = {
  id: 10,
  title: 'Coffee Order',
  slug: 'coffee-order',
  sourceUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  isPremium: false,
  dictationPassScore: 60,
}

const SEGMENTS = [
  {
    id: 101,
    startMs: 1000,
    endMs: 4000,
    transcriptOriginal: 'Hello world!',
    transcriptNormalized: 'hello world',
    translation: 'Xin chào thế giới!',
    userProgress: null,
  },
  {
    id: 102,
    startMs: 5000,
    endMs: 8000,
    transcriptOriginal: 'Good morning!',
    transcriptNormalized: 'good morning',
    translation: 'Chào buổi sáng!',
    userProgress: null,
  },
]

function mockDictationApis({ lesson = LESSON, segments = SEGMENTS, patchHandler } = {}) {
  server.use(
    http.get(apiUrl('/lessons/slug/:slug'), () => ok(lesson)),
    http.get(apiUrl('/lessons/slug/:slug/segments'), () => ok(segments)),
    http.patch(
      apiUrl('/lessons/:lessonId/segments/:segmentId/dictation-progress'),
      patchHandler ??
        (async ({ request }) => {
          const body = await request.json()
          return ok({
            score: body.hintUsedCount > 0 ? 80 : 100,
            passed: true,
            segmentProgress: {
              dictationBestScore: body.hintUsedCount > 0 ? 80 : 100,
              dictationAttemptCount: body.attemptCount,
            },
            lessonProgress: { dictationProgressPct: 50 },
          })
        }),
    ),
  )
}

describe('DictationPage (integration)', () => {
  beforeEach(() => {
    loginAs({ id: 1, fullName: 'Test User' })
  })

  it('loads lesson and segments, types answer, submits PATCH dictation-progress, and advances to next segment', async () => {
    const user = userEvent.setup()
    let submittedBody = null
    mockDictationApis({
      patchHandler: async ({ request }) => {
        submittedBody = await request.json()
        return ok({
          score: 100,
          passed: true,
          segmentProgress: { dictationBestScore: 100, dictationAttemptCount: 1 },
          lessonProgress: { dictationProgressPct: 50 },
        })
      },
    })

    renderPage(<DictationPage slug="coffee-order" returnTo="/lessons" onNavigate={vi.fn()} />)

    expect(await screen.findByText('Coffee Order')).toBeInTheDocument()

    const submitBtn = screen.getByRole('button', { name: trRx('learning:dictation.completeSegmentBtn') })
    expect(submitBtn).toBeDisabled()

    await user.type(screen.getByPlaceholderText(tr('learning:dictation.inputPlaceholder')), 'hello world')
    expect(submitBtn).toBeEnabled()

    await user.click(submitBtn)

    await waitFor(() => expect(submittedBody).toEqual({ attemptCount: 1, hintUsedCount: 0 }))
    expect(await screen.findByText(tr('learning:lessonStudy.passedBadge'))).toBeInTheDocument()
  })

  it('reveals hints and sends accurate hintUsedCount in PATCH body', async () => {
    const user = userEvent.setup()
    let submittedBody = null
    mockDictationApis({
      patchHandler: async ({ request }) => {
        submittedBody = await request.json()
        return ok({
          score: 80,
          passed: true,
          segmentProgress: { dictationBestScore: 80, dictationAttemptCount: 1 },
          lessonProgress: { dictationProgressPct: 50 },
        })
      },
    })

    renderPage(<DictationPage slug="coffee-order" onNavigate={vi.fn()} />)
    expect(await screen.findByText('Coffee Order')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: tr('learning:dictation.showAllBtn') }))
    expect(screen.getByText(tr('learning:dictation.hintWarning'))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: trRx('learning:dictation.completeSegmentBtn') }))
    await waitFor(() => expect(submittedBody).toEqual({ attemptCount: 1, hintUsedCount: 2 }))
  })

  it('shows PREMIUM_REQUIRED error state when lesson is premium and user lacks subscription', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    server.use(
      http.get(apiUrl('/lessons/slug/:slug'), () => fail(403, 'PREMIUM_REQUIRED')),
      http.get(apiUrl('/lessons/slug/:slug/segments'), () => fail(403, 'PREMIUM_REQUIRED')),
    )

    renderPage(<DictationPage slug="pro-lesson" returnTo="/lessons?page=2" onNavigate={onNavigate} />)

    expect(await screen.findByText(tr('api:error.PREMIUM_REQUIRED'))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: tr('learning:lessonStudy.backToLessons') }))
    expect(onNavigate).toHaveBeenCalledWith('/lessons?page=2')
  })

  it('shows empty segments state when lesson has no segments', async () => {
    mockDictationApis({ segments: [] })

    renderPage(<DictationPage slug="coffee-order" onNavigate={vi.fn()} />)
    expect(await screen.findByText(tr('learning:lessonStudy.noSegments'))).toBeInTheDocument()
  })

  describe.each(LANGS)('i18n [%s]', (lng) => {
    it('renders dictation not-found state in active language', async () => {
      await useLang(lng)
      server.use(
        http.get(apiUrl('/lessons/slug/:slug'), () => fail(404, 'LESSON_NOT_FOUND')),
        http.get(apiUrl('/lessons/slug/:slug/segments'), () => fail(404, 'LESSON_NOT_FOUND')),
      )

      renderPage(<DictationPage slug="missing" onNavigate={vi.fn()} />)
      expect(await screen.findByText(tr('learning:dictation.notFound'))).toBeInTheDocument()
    })
  })
})
