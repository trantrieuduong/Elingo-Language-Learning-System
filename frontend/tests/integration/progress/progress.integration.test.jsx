import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ProgressPage from '@/modules/progress/pages/ProgressPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderApp, renderPage, loginAs, asGuest } from '../../utils/integrationUtils'
import { tr, trRx } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const OVERVIEW = {
  totalLearnedCards: 42,
  totalCompletedSegments: 15,
  totalStudyMinutes: 120,
}

const SKILLS = {
  flashcard: { masteredCards: 25, dueCards: 5, starredCards: 8 },
  dictation: {
    completedLessons: 2,
    inProgressLessons: 1,
    completedSegments: 9,
    averageScore: 88,
    totalAttempts: 12,
    studyMinutes: 60,
  },
  shadowing: {
    completedLessons: 1,
    inProgressLessons: 2,
    completedSegments: 6,
    averageScore: 84,
    totalAttempts: 10,
    studyMinutes: 60,
  },
}

const DAILY_7 = [
  {
    date: '2026-12-20',
    totalActivities: 3,
    xpEarned: 45,
    flashcardCount: 2,
    dictationCount: 1,
    shadowingCount: 0,
    battleCount: 0,
  },
]

const DAILY_14 = [
  ...DAILY_7,
  {
    date: '2026-12-10',
    totalActivities: 4,
    xpEarned: 60,
    flashcardCount: 4,
    dictationCount: 0,
    shadowingCount: 0,
    battleCount: 0,
  },
]

function mockProgressApis({ overview = OVERVIEW, skills = SKILLS, dailyRespond, onDailyRequest } = {}) {
  server.use(
    http.get(apiUrl('/progress/overview'), () => ok(overview)),
    http.get(apiUrl('/progress/skills'), () => ok(skills)),
    http.get(apiUrl('/progress/daily'), ({ request }) => {
      const days = new URL(request.url).searchParams.get('days')
      onDailyRequest?.(days)
      if (dailyRespond) return dailyRespond(days)
      return ok(days === '14' ? DAILY_14 : DAILY_7)
    }),
  )
}

describe('ProgressPage (integration)', () => {
  beforeEach(() => {
    loginAs()
  })

  it('loads overview, skill progress and default 7-day daily activity', async () => {
    const onDailyRequest = vi.fn()
    mockProgressApis({ onDailyRequest })

    renderPage(<ProgressPage onNavigate={vi.fn()} />)

    expect(await screen.findByRole('heading', { name: tr('progress:header.title') })).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
    expect(screen.getByText('120')).toBeInTheDocument()
    expect(screen.getByText(tr('progress:skills.flashcard.dueAlert', { count: 5 }))).toBeInTheDocument()
    expect(onDailyRequest).toHaveBeenCalledWith('7')
  })

  it('switches daily range pill and shows error toast if range request fails', async () => {
    const user = userEvent.setup()
    let failRange = false
    mockProgressApis({
      dailyRespond: (days) => (failRange ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(days === '14' ? DAILY_14 : DAILY_7)),
    })

    renderPage(<ProgressPage onNavigate={vi.fn()} />)
    await screen.findByRole('heading', { name: tr('progress:header.title') })

    const pill14 = screen.getByRole('button', { name: tr('progress:daily.ranges.14') })
    await user.click(pill14)
    await waitFor(() => expect(pill14).toHaveAttribute('aria-pressed', 'true'))

    failRange = true
    const pill30 = screen.getByRole('button', { name: tr('progress:daily.ranges.30') })
    await user.click(pill30)

    expect(await screen.findByText(tr('common:loadError'))).toBeInTheDocument()
    expect(pill14).toHaveAttribute('aria-pressed', 'true')
  })

  it('navigates via skill CTA buttons', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    mockProgressApis()

    renderPage(<ProgressPage onNavigate={onNavigate} />)
    await screen.findByRole('heading', { name: tr('progress:header.title') })

    await user.click(screen.getByRole('button', { name: trRx('progress:skills.flashcard.reviewCta') }))
    expect(onNavigate).toHaveBeenCalledWith('/review')

    await user.click(screen.getByRole('button', { name: trRx('progress:skills.flashcard.decksCta') }))
    expect(onNavigate).toHaveBeenCalledWith('/decks')
  })
})
