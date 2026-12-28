import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ShadowingPage from '@/modules/learning/shadowing/pages/ShadowingPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, loginAs, renderPage } from '../../utils/integrationUtils'
import { tr, LANGS, useLang } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

vi.mock('@/services/uploadFile', () => ({
  uploadFileForVerification: vi.fn(() => Promise.resolve('verified/1/mock-audio.wav')),
}))

// Stub Web Worker for Whisper AI in jsdom
class MockWhisperWorker {
  constructor() {
    this.onmessage = null
    this.onerror = null
  }
  postMessage(msg) {
    if (msg?.type === 'load') {
      queueMicrotask(() => {
        this.onmessage?.({ data: { type: 'ready' } })
      })
    }
  }
  terminate() {}
}
globalThis.Worker = MockWhisperWorker

const LESSON = {
  id: 20,
  title: 'Morning Greeting',
  slug: 'morning-greeting',
  sourceUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  isPremium: false,
  shadowingPassScore: 55,
}

const SEGMENTS = [
  {
    id: 201,
    startMs: 1000,
    endMs: 4000,
    transcriptOriginal: 'Good morning everyone!',
    transcriptNormalized: 'good morning everyone',
    translation: 'Chào buổi sáng mọi người!',
    userProgress: null,
  },
]

describe('ShadowingPage (integration)', () => {
  beforeEach(() => {
    loginAs({ id: 1, fullName: 'Test User' })
  })

  it('loads lesson and segments and displays shadowing practice card', async () => {
    server.use(
      http.get(apiUrl('/lessons/slug/:slug'), () => ok(LESSON)),
      http.get(apiUrl('/lessons/slug/:slug/segments'), () => ok(SEGMENTS)),
    )

    renderPage(<ShadowingPage slug="morning-greeting" returnTo="/lessons" onNavigate={vi.fn()} />)

    expect(await screen.findByText('Morning Greeting')).toBeInTheDocument()
    expect(screen.getByText('Good morning everyone!')).toBeInTheDocument()
  })

  it('shows PREMIUM_REQUIRED error state and navigates back on button click', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    server.use(
      http.get(apiUrl('/lessons/slug/:slug'), () => fail(403, 'PREMIUM_REQUIRED')),
      http.get(apiUrl('/lessons/slug/:slug/segments'), () => fail(403, 'PREMIUM_REQUIRED')),
    )

    renderPage(<ShadowingPage slug="pro-shadowing" returnTo="/lessons?page=3" onNavigate={onNavigate} />)

    expect(await screen.findByText(tr('api:error.PREMIUM_REQUIRED'))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: tr('learning:lessonStudy.backToLessons') }))
    expect(onNavigate).toHaveBeenCalledWith('/lessons?page=3')
  })

  it('shows empty segments state when lesson has no segments', async () => {
    server.use(
      http.get(apiUrl('/lessons/slug/:slug'), () => ok(LESSON)),
      http.get(apiUrl('/lessons/slug/:slug/segments'), () => ok([])),
    )

    renderPage(<ShadowingPage slug="morning-greeting" onNavigate={vi.fn()} />)
    expect(await screen.findByText(tr('learning:lessonStudy.noSegments'))).toBeInTheDocument()
  })

  describe.each(LANGS)('i18n [%s]', (lng) => {
    it('renders shadowing not-found state in active language', async () => {
      await useLang(lng)
      server.use(
        http.get(apiUrl('/lessons/slug/:slug'), () => fail(404, 'LESSON_NOT_FOUND')),
        http.get(apiUrl('/lessons/slug/:slug/segments'), () => fail(404, 'LESSON_NOT_FOUND')),
      )

      renderPage(<ShadowingPage slug="missing" onNavigate={vi.fn()} />)
      expect(await screen.findByText(tr('learning:shadowing.notFoundTitle'))).toBeInTheDocument()
    })
  })
})
