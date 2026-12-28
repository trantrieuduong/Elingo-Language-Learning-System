import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DashboardPage from '@/modules/admin/pages/DashboardPage/DashboardPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, loginAsAdmin, renderPage } from '../../utils/integrationUtils'
import { tr, trRx } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

function mockDashboardStatsApis({ failUsers = false, onRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/stats/users/growth'), ({ request }) => {
      onRequest?.('/admin/stats/users/growth', Object.fromEntries(new URL(request.url).searchParams))
      return failUsers
        ? fail(500, 'INTERNAL_SERVER_ERROR')
        : ok({ newUsers: [], cumulativeUsers: [] })
    }),
    http.get(apiUrl('/admin/stats/users/activity'), ({ request }) => {
      onRequest?.('/admin/stats/users/activity', Object.fromEntries(new URL(request.url).searchParams))
      return ok({ dauTimeSeries: [], averageDau: 40, retentionRate: 50 })
    }),
    http.get(apiUrl('/admin/stats/users/breakdown'), () =>
      ok({
        totalUsers: 120,
        activeCount: 100,
        activePercentage: 83,
        verifiedCount: 90,
        verifiedPercentage: 75,
        levelDistribution: [],
      }),
    ),
    http.get(apiUrl('/admin/stats/revenue/timeseries'), ({ request }) => {
      onRequest?.('/admin/stats/revenue/timeseries', Object.fromEntries(new URL(request.url).searchParams))
      return ok({ totalRevenue: 500000, points: [] })
    }),
    http.get(apiUrl('/admin/stats/revenue/breakdown'), () =>
      ok({ byPlan: [], statusBreakdown: {} }),
    ),
    http.get(apiUrl('/admin/stats/revenue/subscriptions'), () =>
      ok({ activeSubscriptions: 10, expiringSoon: 2 }),
    ),
    http.get(apiUrl('/admin/stats/learning/activity'), ({ request }) => {
      onRequest?.('/admin/stats/learning/activity', Object.fromEntries(new URL(request.url).searchParams))
      return ok({ reviewTimeSeries: [], lessonTimeSeries: [] })
    }),
    http.get(apiUrl('/admin/stats/learning/decks'), () => ok([])),
    http.get(apiUrl('/admin/stats/learning/lessons'), () => ok([])),
    http.get(apiUrl('/admin/stats/community/social'), ({ request }) => {
      onRequest?.('/admin/stats/community/social', Object.fromEntries(new URL(request.url).searchParams))
      return ok({ postsTimeSeries: [], commentsTimeSeries: [] })
    }),
    http.get(apiUrl('/admin/stats/community/moderation'), () => ok({ statusBreakdown: {} })),
    http.get(apiUrl('/admin/stats/community/reports'), () => ok({ statusBreakdown: {} })),
  )
}

function renderDashboard(url = '/admin/dashboard') {
  window.history.replaceState({}, '', url)
  return renderPage(<DashboardPage onNavigate={vi.fn()} />)
}

describe('DashboardPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  it('loads users stats by default and switches between revenue, learning and community tabs', async () => {
    const user = userEvent.setup()
    const calledPaths = []
    mockDashboardStatsApis({ onRequest: (path) => calledPaths.push(path) })

    renderDashboard()

    await waitFor(() => expect(calledPaths).toContain('/admin/stats/users/growth'))

    await user.click(screen.getByRole('tab', { name: trRx('admin:dashboard.tabs.revenue') }))
    await waitFor(() => expect(calledPaths).toContain('/admin/stats/revenue/timeseries'))
    expect(window.location.search).toContain('tab=revenue')

    await user.click(screen.getByRole('tab', { name: trRx('admin:dashboard.tabs.learning') }))
    await waitFor(() => expect(calledPaths).toContain('/admin/stats/learning/activity'))
    expect(window.location.search).toContain('tab=learning')

    await user.click(screen.getAllByRole('tab', { name: trRx('admin:dashboard.tabs.community') })[0])
    await waitFor(() => expect(calledPaths).toContain('/admin/stats/community/social'))
    expect(window.location.search).toContain('tab=community')
  })

  it('restores tab and date range from URL query params and passes them to API', async () => {
    const requests = []
    mockDashboardStatsApis({ onRequest: (path, q) => requests.push({ path, q }) })

    renderDashboard('/admin/dashboard?tab=revenue&from=2026-01-01&to=2026-01-31&granularity=WEEK')

    await waitFor(() => {
      const match = requests.find((r) => r.path === '/admin/stats/revenue/timeseries')
      expect(match?.q).toMatchObject({
        from: '2026-01-01',
        to: '2026-01-31',
        granularity: 'WEEK',
      })
    })
  })

  it('shows error state when user stats request fails', async () => {
    mockDashboardStatsApis({ failUsers: true })
    renderDashboard()

    expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
  })
})
