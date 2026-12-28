import { describe, it, expect, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GamificationPage from '@/modules/gamification/pages/GamificationPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderPage, renderApp, loginAs } from '../../utils/integrationUtils'
import { tr, trRx, LANGS, useLang } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const buildRank = (overrides = {}) => ({
  rank: 4,
  totalXp: 850,
  diffToNextRank: 50,
  periodType: 'WEEKLY',
  periodKey: '2026-W46',
  ...overrides,
})

const buildLevelProgress = (overrides = {}) => ({
  userId: 1,
  currentLevel: 2,
  currentTitle: 'Explorer',
  totalXp: 150,
  currentLevelRequiredXp: 100,
  nextLevel: 3,
  nextLevelTitle: 'Challenger',
  nextLevelRequiredXp: 300,
  xpToNextLevel: 150,
  progressPercent: 25,
  ...overrides,
})

const buildStreak = (overrides = {}) => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return {
    userId: 1,
    currentStreak: 5,
    longestStreak: 14,
    lastActiveDate: `${year}-${month}-01`,
    checkedInToday: true,
    monthCheckinCount: 2,
    checkinDates: [`${year}-${month}-01`, `${year}-${month}-02`],
    ...overrides,
  }
}

const BADGES = [
  {
    id: 1,
    code: 'STREAK_7_DAYS',
    name: '7-Day Streak Master',
    description: 'Maintain a 7-day learning streak',
    iconUrl: null,
    conditionType: 'STREAK_DAYS',
    conditionValue: 7,
    earnedAt: '2026-11-16T10:30:00',
  },
]

const ALL_LEVELS = [
  { levelNo: 1, requiredXp: 0, title: 'Novice' },
  { levelNo: 2, requiredXp: 100, title: 'Explorer' },
  { levelNo: 3, requiredXp: 300, title: 'Challenger' },
]

function mockGamificationApis({
  badges = BADGES,
  rankRespond,
  levelProgress = buildLevelProgress(),
  streakRespond,
  allLevels = ALL_LEVELS,
  onRankRequest,
  onStreakRequest,
} = {}) {
  server.use(
    http.get(apiUrl('/users/:userId/badges'), () => ok(badges)),
    http.get(apiUrl('/users/me/rank'), ({ request }) => {
      const params = new URL(request.url).searchParams
      onRankRequest?.(params)
      if (rankRespond) return rankRespond(params)
      const periodType = params.get('periodType') || 'WEEKLY'
      return ok(buildRank({ periodType }))
    }),
    http.get(apiUrl('/users/:userId/levels'), () => ok(levelProgress)),
    http.get(apiUrl('/users/:userId/streaks'), ({ request }) => {
      const params = new URL(request.url).searchParams
      onStreakRequest?.(params)
      return streakRespond ? streakRespond(params) : ok(buildStreak())
    }),
    http.get(apiUrl('/gamification/levels'), () => ok(allLevels)),
  )
}

const renderGamificationPage = (url = '/gamification', userId = 1) => {
  window.history.replaceState({}, '', url)
  return renderPage(<GamificationPage userId={userId} />)
}

describe('GamificationPage (integration)', () => {
  describe('overview tab', () => {
    it('loads rank, level progress, streak and badges on initial render', async () => {
      loginAs({ id: 1 })
      const onRankRequest = vi.fn()
      const onStreakRequest = vi.fn()
      mockGamificationApis({ onRankRequest, onStreakRequest })

      renderGamificationPage()

      expect(await screen.findByText(tr('gamification:overview.rankCard.rank', { rank: 4 }))).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:overview.rankCard.diffToNext', { xp: 50 }))).toBeInTheDocument()
      expect(screen.getByText('Explorer')).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:overview.levelCard.level', { level: 2 }))).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:overview.streakCard.checkedInToday'))).toBeInTheDocument()
      expect(screen.getByText('7-Day Streak Master')).toBeInTheDocument()

      expect(onRankRequest).toHaveBeenCalledTimes(1)
      expect(onRankRequest.mock.calls[0][0].get('periodType')).toBe('WEEKLY')

      const now = new Date()
      expect(onStreakRequest.mock.calls[0][0].get('year')).toBe(String(now.getFullYear()))
      expect(onStreakRequest.mock.calls[0][0].get('month')).toBe(String(now.getMonth() + 1))
    })

    it('shows empty state when user has no badges', async () => {
      loginAs({ id: 1 })
      mockGamificationApis({ badges: [] })

      renderGamificationPage()

      expect(await screen.findByText(tr('gamification:overview.badgesCard.emptyTitle'))).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:overview.badgesCard.emptyDesc'))).toBeInTheDocument()
    })

    it('shows error state and retries loading overview data when retry button is clicked', async () => {
      loginAs({ id: 1 })
      let shouldFail = true
      mockGamificationApis({
        rankRespond: () => (shouldFail ? fail(500, 'INTERNAL_ERROR') : ok(buildRank())),
      })

      const user = userEvent.setup()
      renderGamificationPage()

      expect(await screen.findByText(tr('gamification:common.loadError'))).toBeInTheDocument()

      shouldFail = false
      await user.click(screen.getByRole('button', { name: tr('gamification:common.retry') }))

      expect(await screen.findByText(tr('gamification:overview.rankCard.rank', { rank: 4 }))).toBeInTheDocument()
    })
  })

  describe('levels tab & URL sync', () => {
    it('switches to levels tab, syncs URL query and renders level roadmap statuses', async () => {
      loginAs({ id: 1 })
      mockGamificationApis()

      const user = userEvent.setup()
      renderGamificationPage('/gamification')

      await screen.findByText(tr('gamification:overview.rankCard.title'))

      await user.click(screen.getByRole('button', { name: trRx('gamification:tabs.levels') }))

      expect(await screen.findByText(tr('gamification:levels.title'))).toBeInTheDocument()
      expect(window.location.search).toBe('?tab=levels')
      expect(screen.getByText(tr('gamification:levels.completedLevel'))).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:levels.currentLevelBadge'))).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:levels.lockedLevel'))).toBeInTheDocument()
    })

    it('shows empty roadmap state and handles network error with retry on levels tab', async () => {
      loginAs({ id: 1 })
      let shouldFail = true
      server.use(
        http.get(apiUrl('/gamification/levels'), () => (shouldFail ? HttpResponse.error() : ok([]))),
        http.get(apiUrl('/users/:userId/levels'), () => ok(buildLevelProgress())),
      )

      const user = userEvent.setup()
      renderGamificationPage('/gamification?tab=levels')

      expect(await screen.findByText(tr('gamification:common.loadError'))).toBeInTheDocument()

      shouldFail = false
      await user.click(screen.getByRole('button', { name: tr('gamification:common.retry') }))

      expect(await screen.findByText(tr('gamification:levels.emptyLevels'))).toBeInTheDocument()
    })
  })
})
