import { describe, it, expect, vi } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LeaderboardPage from '@/modules/gamification/pages/LeaderboardPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderPage, renderApp, asGuest, loginAs } from '../../utils/integrationUtils'
import { tr, trRx, LANGS, useLang } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const ITEMS_WEEKLY_P1 = [
  { rank: 1, userId: 10, username: 'alex_master', avatarUrl: null, totalXp: 1250 },
  { rank: 2, userId: 25, username: 'sarah_lang', avatarUrl: null, totalXp: 1100 },
  { rank: 4, userId: 30, username: 'minh_elo', avatarUrl: null, totalXp: 800 },
]

const ITEMS_WEEKLY_P2 = [
  { rank: 21, userId: 40, username: 'linh_study', avatarUrl: null, totalXp: 420 },
]

const buildPage = (content, { page = 1, totalPages = 1 } = {}) => ({
  content,
  page,
  size: 20,
  totalElements: content.length,
  totalPages,
  isLast: page >= totalPages,
})

function mockLeaderboardApis({ onRealtimeRequest, onHistoryRequest, realtimeRespond, historyRespond } = {}) {
  server.use(
    http.get(apiUrl('/gamification/leaderboards'), ({ request }) => {
      const params = new URL(request.url).searchParams
      onRealtimeRequest?.(params)
      if (realtimeRespond) return realtimeRespond(params)

      const periodType = params.get('periodType') || 'WEEKLY'
      const page = Number(params.get('page') || 1)
      const content = page === 2 ? ITEMS_WEEKLY_P2 : ITEMS_WEEKLY_P1
      return ok({
        periodType,
        periodKey: periodType === 'MONTHLY' ? '2026-11' : '2026-W46',
        leaderboard: buildPage(content, { page, totalPages: 2 }),
        myRank: { rank: 5, totalXp: 850, diffToNextRank: 50, periodType, periodKey: '2026-W46' },
      })
    }),
    http.get(apiUrl('/gamification/leaderboards/history'), ({ request }) => {
      const params = new URL(request.url).searchParams
      onHistoryRequest?.(params)
      if (historyRespond) return historyRespond(params)

      return ok(
        buildPage([
          { rank: 1, userId: 18, username: 'david_v', avatarUrl: null, totalXp: 2500 },
        ]),
      )
    }),
  )
}

const renderLeaderboard = (url = '/leaderboard', onNavigate = vi.fn()) => {
  window.history.replaceState({}, '', url)
  renderPage(<LeaderboardPage onNavigate={onNavigate} />)
  return onNavigate
}

describe('LeaderboardPage (integration)', () => {
  describe('realtime mode', () => {
    it('loads weekly realtime leaderboard, shows periodKey badge and navigates to user profile on click', async () => {
      loginAs()
      const onRealtimeRequest = vi.fn()
      mockLeaderboardApis({ onRealtimeRequest })

      const user = userEvent.setup()
      const onNavigate = renderLeaderboard()

      expect(await screen.findByText('alex_master')).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:leaderboard.periodKey', { key: '2026-W46' }))).toBeInTheDocument()
      expect(screen.getByLabelText('Rank 1')).toBeInTheDocument()
      expect(screen.getByText('#4')).toBeInTheDocument()

      const params = onRealtimeRequest.mock.calls[0][0]
      expect(params.get('periodType')).toBe('WEEKLY')
      expect(params.get('page')).toBe('1')
      expect(params.get('size')).toBe('20')

      await user.click(screen.getByRole('button', { name: 'alex_master' }))
      expect(onNavigate).toHaveBeenCalledWith('/profile/10')
    })

    it('switches between WEEKLY and MONTHLY periodType and paginates to page 2', async () => {
      loginAs()
      const onRealtimeRequest = vi.fn()
      mockLeaderboardApis({ onRealtimeRequest })

      const user = userEvent.setup()
      renderLeaderboard()

      await screen.findByText('alex_master')

      // Chuyển sang trang 2
      await user.click(screen.getByRole('button', { name: '2' }))
      expect(await screen.findByText('linh_study')).toBeInTheDocument()
      expect(window.location.search).toBe('?page=2')
      expect(onRealtimeRequest.mock.calls.at(-1)[0].get('page')).toBe('2')

      // Đổi sang Theo tháng -> reset về page 1 và đồng bộ URL
      await user.click(screen.getByRole('button', { name: tr('gamification:leaderboard.monthly') }))
      expect(await screen.findByText(tr('gamification:leaderboard.periodKey', { key: '2026-11' }))).toBeInTheDocument()

      const lastParams = onRealtimeRequest.mock.calls.at(-1)[0]
      expect(lastParams.get('periodType')).toBe('MONTHLY')
      expect(lastParams.get('page')).toBe('1')
      expect(window.location.search).toBe('?periodType=MONTHLY')
    })
  })

  describe('history mode', () => {
    it('switches to history mode, auto-selects latest past period and queries history endpoint', async () => {
      loginAs()
      const onHistoryRequest = vi.fn()
      mockLeaderboardApis({ onHistoryRequest })

      const user = userEvent.setup()
      renderLeaderboard()

      await screen.findByText('alex_master')

      await user.click(screen.getByRole('button', { name: trRx('gamification:leaderboard.historyTab') }))

      expect(await screen.findByText('david_v')).toBeInTheDocument()

      const select = screen.getByLabelText(new RegExp(tr('gamification:leaderboard.selectPeriod')))
      const options = Array.from(select.querySelectorAll('option')).map((o) => o.value)
      expect(options).toHaveLength(6)
      expect(onHistoryRequest.mock.calls[0][0].get('periodType')).toBe('WEEKLY')
      expect(onHistoryRequest.mock.calls[0][0].get('periodKey')).toBe(options[0])

      await user.selectOptions(select, options[1])
      await waitFor(() => {
        expect(onHistoryRequest.mock.calls.at(-1)[0].get('periodKey')).toBe(options[1])
      })
    })
  })

  describe('empty & error states', () => {
    it('displays empty state when leaderboard content is empty', async () => {
      loginAs()
      mockLeaderboardApis({
        realtimeRespond: () =>
          ok({
            periodType: 'WEEKLY',
            periodKey: '2026-W46',
            leaderboard: buildPage([], { page: 1, totalPages: 1 }),
            myRank: null,
          }),
      })

      renderLeaderboard()

      expect(await screen.findByText(tr('gamification:leaderboard.emptyTitle'))).toBeInTheDocument()
      expect(screen.getByText(tr('gamification:leaderboard.emptyDesc'))).toBeInTheDocument()
    })

    it('displays error state and retries fetching when retry button is clicked', async () => {
      loginAs()
      let shouldFail = true
      mockLeaderboardApis({
        realtimeRespond: () =>
          shouldFail
            ? fail(500, 'INTERNAL_ERROR')
            : ok({
                periodType: 'WEEKLY',
                periodKey: '2026-W46',
                leaderboard: buildPage(ITEMS_WEEKLY_P1),
                myRank: null,
              }),
      })

      const user = userEvent.setup()
      renderLeaderboard()

      expect(await screen.findByText(tr('gamification:common.loadError'))).toBeInTheDocument()

      shouldFail = false
      await user.click(screen.getByRole('button', { name: tr('gamification:common.retry') }))

      expect(await screen.findByText('alex_master')).toBeInTheDocument()
    })
  })
})
