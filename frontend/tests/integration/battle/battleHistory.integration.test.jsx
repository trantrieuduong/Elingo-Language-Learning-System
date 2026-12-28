import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BattleHistoryPage from '@/modules/battle/pages/BattleHistoryPage'
import BattleMatchDetailPage from '@/modules/battle/pages/BattleMatchDetailPage'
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

const STATS = {
  totalMatches: 4,
  wins: 2,
  losses: 1,
  draws: 1,
  winRate: 50.0,
}

const MATCH_1 = {
  matchId: 101,
  mode: 'TYPING',
  matchType: 'RANDOM',
  opponent: { userId: 2, displayName: 'Player Two', avatarUrl: null },
  myScore: 150,
  opponentScore: 80,
  result: 'WIN',
  finishedAt: '2026-12-20T10:00:00',
}

const MATCH_2 = {
  matchId: 102,
  mode: 'MULTIPLE_CHOICE',
  matchType: 'ROOM',
  opponent: { userId: 3, displayName: 'Player Three', avatarUrl: null },
  myScore: 60,
  opponentScore: 120,
  result: 'LOSE',
  finishedAt: '2026-12-20T09:00:00',
}

const MATCH_DETAIL = {
  matchId: 101,
  mode: 'TYPING',
  matchType: 'RANDOM',
  winnerId: 1,
  totalRounds: 1,
  finishedAt: '2026-12-20T10:00:00',
  players: [
    { userId: 1, displayName: 'Test User', avatarUrl: null },
    { userId: 2, displayName: 'Player Two', avatarUrl: null },
  ],
  results: [
    { userId: 1, score: 150, correctCount: 1, isWinner: true },
    { userId: 2, score: 80, correctCount: 0, isWinner: false },
  ],
  rounds: [
    {
      roundNo: 1,
      term: 'ephemeral',
      correctAnswer: 'short-lived',
      answers: [
        { userId: 1, answered: true, answerText: 'short-lived', isCorrect: true, responseTimeMs: 2100 },
        { userId: 2, answered: true, answerText: 'forever', isCorrect: false, responseTimeMs: 4200 },
      ],
    },
  ],
}

const makePage = (content, overrides = {}) => ({
  content,
  page: 1,
  size: 10,
  totalElements: content.length,
  totalPages: 1,
  isLast: true,
  ...overrides,
})

function mockBattleHistoryApis({ stats = STATS, historyResponse, onHistoryRequest } = {}) {
  server.use(
    http.get(apiUrl('/battles/stats'), () => ok(stats)),
    http.get(apiUrl('/battles/history'), ({ request }) => {
      const url = new URL(request.url)
      onHistoryRequest?.(url.searchParams)
      if (typeof historyResponse === 'function') {
        return historyResponse(url.searchParams)
      }
      return ok(historyResponse ?? makePage([MATCH_1, MATCH_2]))
    }),
  )
}

function renderBattleHistory(url = '/battle/history', onNavigate = vi.fn()) {
  window.history.replaceState({}, '', url)
  return { onNavigate, ...renderPage(<BattleHistoryPage onNavigate={onNavigate} />) }
}

describe('BattleHistory & BattleMatchDetail (integration)', () => {
  beforeEach(() => {
    loginAs({ id: 1, fullName: 'Test User' })
  })

  describe('BattleHistoryPage - list, stats & filter', () => {
    it('loads stats and battle history with default query params', async () => {
      const calls = []
      mockBattleHistoryApis({ onHistoryRequest: (sp) => calls.push(sp) })

      renderBattleHistory()

      expect(await screen.findByText('Player Two')).toBeInTheDocument()
      expect(screen.getByText('Player Three')).toBeInTheDocument()
      expect(screen.getByText('50.0%')).toBeInTheDocument()

      expect(calls[0].get('page')).toBe('1')
      expect(calls[0].get('size')).toBe('10')
      expect(calls[0].get('result')).toBeNull()
      expect(calls[0].get('mode')).toBeNull()
      expect(calls[0].get('matchType')).toBeNull()
    })

    it('sends filter query params, syncs URL, and resets with clear-filters', async () => {
      const user = userEvent.setup()
      const calls = []
      mockBattleHistoryApis({
        onHistoryRequest: (sp) => calls.push(sp),
        historyResponse: (sp) => {
          if (sp.get('result') === 'WIN') return ok(makePage([MATCH_1]))
          return ok(makePage([MATCH_1, MATCH_2]))
        },
      })

      renderBattleHistory()
      expect(await screen.findByText('Player Two')).toBeInTheDocument()

      await user.click(screen.getByRole('radio', { name: tr('battle:history.result.WIN') }))
      await waitFor(() => expect(calls.some((sp) => sp.get('result') === 'WIN')).toBe(true))
      expect(window.location.search).toContain('result=WIN')

      await user.click(screen.getByRole('button', { name: trRx('battle:history.clearFilters') }))
      await waitFor(() => expect(calls.at(-1).get('result')).toBeNull())
      expect(window.location.search).toBe('')
    })

    it('shows retryable error state when history API returns 500 and recovers on retry', async () => {
      const user = userEvent.setup()
      let attempt = 0
      mockBattleHistoryApis({
        historyResponse: () => {
          attempt += 1
          return attempt === 1 ? fail(500, 'INTERNAL_ERROR') : ok(makePage([MATCH_1]))
        },
      })

      renderBattleHistory()
      expect(await screen.findByText(tr('battle:history.loadError'))).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: tr('battle:history.retry') }))
      expect(await screen.findByText('Player Two')).toBeInTheDocument()
    })

    it('shows empty state when user has no battle history', async () => {
      mockBattleHistoryApis({ historyResponse: makePage([]) })

      renderBattleHistory()
      expect(await screen.findByText(tr('battle:history.emptyTitle'))).toBeInTheDocument()
      expect(screen.getByText(tr('battle:history.empty'))).toBeInTheDocument()
    })

    it('navigates to match detail with returnTo state when clicking an item', async () => {
      const user = userEvent.setup()
      mockBattleHistoryApis()

      const { onNavigate } = renderBattleHistory('/battle/history?result=WIN')
      const itemBtn = await screen.findByRole('button', { name: /#101/ })
      await user.click(itemBtn)

      expect(onNavigate).toHaveBeenCalledWith('/battle/history/101', {
        returnTo: '/battle/history?result=WIN',
      })
    })
  })

  describe('BattleMatchDetailPage', () => {
    it('loads match detail, renders player scores and round breakdown', async () => {
      server.use(http.get(apiUrl('/battles/101'), () => ok(MATCH_DETAIL)))

      renderPage(<BattleMatchDetailPage matchId={101} returnTo="/battle/history" onNavigate={vi.fn()} />)

      expect(await screen.findByText('ephemeral')).toBeInTheDocument()
      expect(screen.getByText(tr('battle:history.result.WIN'))).toBeInTheDocument()
      expect(screen.getByText('150')).toBeInTheDocument()
    })

    it('shows error state with back button on 404 BATTLE_MATCH_NOT_FOUND', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      server.use(http.get(apiUrl('/battles/999'), () => fail(404, 'BATTLE_MATCH_NOT_FOUND')))

      renderPage(<BattleMatchDetailPage matchId={999} returnTo="/battle/history?result=WIN" onNavigate={onNavigate} />)

      expect(await screen.findByText(tr('api:error.BATTLE_MATCH_NOT_FOUND'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: tr('battle:detail.back') }))
      expect(onNavigate).toHaveBeenCalledWith('/battle/history?result=WIN')
    })

    it('handles network error gracefully with retry', async () => {
      const user = userEvent.setup()
      let count = 0
      server.use(
        http.get(apiUrl('/battles/101'), () => {
          count += 1
          return count === 1 ? HttpResponse.error() : ok(MATCH_DETAIL)
        }),
      )

      renderPage(<BattleMatchDetailPage matchId={101} onNavigate={vi.fn()} />)
      expect(await screen.findByText(tr('battle:detail.loadError'))).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: tr('battle:history.retry') }))
      expect(await screen.findByText('ephemeral')).toBeInTheDocument()
    })
  })

  describe.each(LANGS)('i18n [%s]', (lng) => {
    it('renders battle history heading and filter labels in active language', async () => {
      await useLang(lng)
      mockBattleHistoryApis({ historyResponse: makePage([]) })

      renderBattleHistory()
      expect(await screen.findByRole('heading', { name: tr('battle:history.title') })).toBeInTheDocument()
      expect(screen.getByText(tr('battle:history.emptyTitle'))).toBeInTheDocument()
    })
  })
})
