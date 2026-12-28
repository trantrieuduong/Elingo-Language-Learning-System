import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as stomp from '@/services/stompClient'
import Header from '@/components/Header/Header'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, loginAs, asGuest, renderPage } from '../../utils/integrationUtils'
import { LANGS, tr, trRx, useLang } from '../../utils/i18n'

const mockNotificationUnsubscribe = vi.fn()

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn((dest) =>
    dest === '/user/queue/notifications' ? mockNotificationUnsubscribe : vi.fn(),
  ),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const NOTIFICATION_POST = {
  id: 101,
  type: 'POST_LIKED',
  titleKey: 'POST_LIKED.title',
  title: 'Fallback title',
  params: { actor: 'Alice', content: 'Great post about idioms!' },
  refType: 'POST',
  refId: 55,
  read: false,
  createdAt: new Date().toISOString(),
}

const NOTIFICATION_BADGE = {
  id: 102,
  type: 'BADGE_EARNED',
  titleKey: 'BADGE_EARNED.title',
  title: 'Badge earned',
  params: { badgeName: 'Streak Master' },
  refType: 'BADGE',
  refId: 7,
  read: true,
  createdAt: new Date().toISOString(),
}

const NOTIFICATION_SUBSCRIPTION = {
  id: 103,
  type: 'SUBSCRIPTION_ACTIVATED',
  titleKey: 'SUBSCRIPTION_ACTIVATED.title',
  title: 'Premium activated',
  params: { planName: 'Pro Yearly', expiresAt: '2027-01-01' },
  refType: 'SUBSCRIPTION',
  refId: 9,
  read: false,
  createdAt: new Date().toISOString(),
}

const NOTIFICATION_REPORT = {
  id: 104,
  type: 'REPORT_RESOLVED',
  titleKey: 'REPORT_RESOLVED.title',
  title: 'Report resolved',
  params: { description: 'Spam comment removed' },
  refType: 'REPORT',
  refId: 12,
  read: true,
  createdAt: new Date().toISOString(),
}

const emitNotificationEvent = (envelope) => {
  const call = stomp.subscribeTopic.mock.calls.find(
    ([dest]) => dest === '/user/queue/notifications',
  )
  if (!call) throw new Error('Notification STOMP subscription not registered')
  act(() => {
    call[1](envelope)
  })
}

function mockNotificationApis({
  unreadCount = 0,
  pages = { 1: [] },
  isLastByPage = { 1: true },
  onGetList,
  onMarkRead,
  onMarkAllRead,
} = {}) {
  server.use(
    http.get(apiUrl('/notifications/unread-count'), () => ok({ count: unreadCount })),
    http.get(apiUrl('/notifications'), ({ request }) => {
      const url = new URL(request.url)
      const page = Number(url.searchParams.get('page') || 1)
      const size = Number(url.searchParams.get('size') || 10)
      onGetList?.({ page, size })
      const content = pages[page] ?? []
      return ok({
        content,
        page,
        size,
        totalElements: content.length,
        totalPages: Object.keys(pages).length,
        isLast: isLastByPage[page] ?? true,
      })
    }),
    http.patch(apiUrl('/notifications/read-all'), () => {
      onMarkAllRead?.()
      return ok(null)
    }),
    http.patch(apiUrl('/notifications/:id/read'), ({ params }) => {
      onMarkRead?.(Number(params.id))
      return ok(null)
    }),
  )
}

async function openNotificationPanel(user) {
  const bellBtn = await screen.findByRole('button', { name: /notifications/i })
  await user.click(bellBtn)
  await screen.findByText(tr('notification:title'))
  return bellBtn
}

describe('Notification module (integration)', () => {
  beforeEach(() => {
    mockNotificationUnsubscribe.mockClear()
    loginAs({ id: 1, fullName: 'Test User' })
  })

  describe('unread badge', () => {
    it('fetches unread count on login and renders badge in Header', async () => {
      mockNotificationApis({ unreadCount: 3 })
      renderPage(<Header onNavigate={vi.fn()} currentPath="/" />)

      const bellBtn = await screen.findByRole('button', { name: /notifications/i })
      expect(await screen.findByText('3')).toBeInTheDocument()
      expect(bellBtn).toContainElement(screen.getByText('3'))
    })
  })

  describe('list, loading, empty, error', () => {
    it('shows loading state while fetching, then renders empty state when list is empty', async () => {
      const user = userEvent.setup()
      let resolveList
      server.use(
        http.get(apiUrl('/notifications/unread-count'), () => ok({ count: 0 })),
        http.get(
          apiUrl('/notifications'),
          () =>
            new Promise((resolve) => {
              resolveList = () =>
                resolve(
                  ok({
                    content: [],
                    page: 1,
                    size: 10,
                    totalElements: 0,
                    totalPages: 0,
                    isLast: true,
                  }),
                )
            }),
        ),
      )

      renderPage(<Header onNavigate={vi.fn()} currentPath="/" />)
      await openNotificationPanel(user)

      expect(document.querySelector('.app-loading-spinner')).toBeInTheDocument()

      resolveList()

      expect(await screen.findByText(tr('notification:empty'))).toBeInTheDocument()
      expect(screen.getByText(tr('notification:emptyDesc'))).toBeInTheDocument()
    })

    it('shows error state on 500 and retries successfully', async () => {
      const user = userEvent.setup()
      let attempt = 0
      server.use(
        http.get(apiUrl('/notifications/unread-count'), () => ok({ count: 1 })),
        http.get(apiUrl('/notifications'), () => {
          attempt += 1
          if (attempt === 1) return fail(500, 'INTERNAL_SERVER_ERROR')
          return ok({
            content: [NOTIFICATION_POST],
            page: 1,
            size: 10,
            totalElements: 1,
            totalPages: 1,
            isLast: true,
          })
        }),
      )

      renderPage(<Header onNavigate={vi.fn()} currentPath="/" />)
      await openNotificationPanel(user)

      expect(await screen.findByText(tr('notification:loadErrorTitle'))).toBeInTheDocument()
      expect(screen.getByText(tr('common:loadError'))).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: trRx('common:retry') }))

      expect(
        await screen.findByText(tr('notification:POST_LIKED.title', { actor: 'Alice' })),
      ).toBeInTheDocument()
      expect(attempt).toBe(2)
    })

    it('shows error state on network failure', async () => {
      const user = userEvent.setup()
      server.use(
        http.get(apiUrl('/notifications/unread-count'), () => ok({ count: 0 })),
        http.get(apiUrl('/notifications'), () => HttpResponse.error()),
      )

      renderPage(<Header onNavigate={vi.fn()} currentPath="/" />)
      await openNotificationPanel(user)

      expect(await screen.findByText(tr('notification:loadErrorTitle'))).toBeInTheDocument()
    })
  })

  describe('mark as read, mark all & navigation', () => {
    it('marks a single notification as read via action button without navigating', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const markReadSpy = vi.fn()
      mockNotificationApis({
        unreadCount: 2,
        pages: { 1: [NOTIFICATION_POST, NOTIFICATION_SUBSCRIPTION] },
        onMarkRead: markReadSpy,
      })

      renderPage(<Header onNavigate={onNavigate} currentPath="/" />)
      await openNotificationPanel(user)

      await screen.findByText(tr('notification:POST_LIKED.title', { actor: 'Alice' }))
      const markButtons = screen.getAllByTitle(tr('notification:markAsRead'))
      expect(markButtons).toHaveLength(2)

      await user.click(markButtons[0])

      await waitFor(() => expect(markReadSpy).toHaveBeenCalledWith(101))
      await waitFor(() => {
        expect(screen.getAllByTitle(tr('notification:markAsRead'))).toHaveLength(1)
      })
      // Badge giảm từ 2 xuống 1 (xuất hiện ở cả Header bell và NotificationPanel header)
      expect(screen.getAllByText('1')).toHaveLength(2)
      expect(onNavigate).not.toHaveBeenCalled()
    })

    it('marks unread item as read, closes panel, and navigates to target route on item click', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const markReadSpy = vi.fn()
      mockNotificationApis({
        unreadCount: 1,
        pages: { 1: [NOTIFICATION_POST] },
        onMarkRead: markReadSpy,
      })

      renderPage(<Header onNavigate={onNavigate} currentPath="/" />)
      await openNotificationPanel(user)

      const itemTitle = await screen.findByText(
        tr('notification:POST_LIKED.title', { actor: 'Alice' }),
      )
      await user.click(itemTitle)

      await waitFor(() => expect(markReadSpy).toHaveBeenCalledWith(101))
      expect(onNavigate).toHaveBeenCalledWith('/community/posts/55')
      expect(screen.queryByText(tr('notification:title'))).not.toBeInTheDocument()
    })

    it('navigates without calling markRead when clicking an already-read item', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const markReadSpy = vi.fn()
      mockNotificationApis({
        unreadCount: 0,
        pages: { 1: [NOTIFICATION_BADGE, NOTIFICATION_REPORT] },
        onMarkRead: markReadSpy,
      })

      renderPage(<Header onNavigate={onNavigate} currentPath="/" />)
      await openNotificationPanel(user)

      const badgeTitle = await screen.findByText(tr('notification:BADGE_EARNED.title'))
      await user.click(badgeTitle)

      expect(onNavigate).toHaveBeenCalledWith('/gamification')
      expect(markReadSpy).not.toHaveBeenCalled()
    })

    it('marks all notifications as read and resets unread count to 0', async () => {
      const user = userEvent.setup()
      const markAllSpy = vi.fn()
      mockNotificationApis({
        unreadCount: 2,
        pages: { 1: [NOTIFICATION_POST, NOTIFICATION_SUBSCRIPTION] },
        onMarkAllRead: markAllSpy,
      })

      renderPage(<Header onNavigate={vi.fn()} currentPath="/" />)
      await openNotificationPanel(user)

      await screen.findByText(tr('notification:POST_LIKED.title', { actor: 'Alice' }))
      await user.click(screen.getByRole('button', { name: trRx('notification:markAllAsRead') }))

      await waitFor(() => expect(markAllSpy).toHaveBeenCalledTimes(1))
      await waitFor(() => {
        expect(screen.queryByTitle(tr('notification:markAsRead'))).not.toBeInTheDocument()
      })
      expect(
        screen.queryByRole('button', { name: trRx('notification:markAllAsRead') }),
      ).not.toBeInTheDocument()
    })

    it('shows error toast and re-syncs unread count when markAsRead fails', async () => {
      const user = userEvent.setup()
      let unreadCalls = 0
      server.use(
        http.get(apiUrl('/notifications/unread-count'), () => {
          unreadCalls += 1
          return ok({ count: 1 })
        }),
        http.get(apiUrl('/notifications'), () =>
          ok({
            content: [NOTIFICATION_POST],
            page: 1,
            size: 10,
            totalElements: 1,
            totalPages: 1,
            isLast: true,
          }),
        ),
        http.patch(apiUrl('/notifications/:id/read'), () => fail(500, 'INTERNAL_SERVER_ERROR')),
      )

      renderPage(<Header onNavigate={vi.fn()} currentPath="/" />)
      await openNotificationPanel(user)

      await screen.findByText(tr('notification:POST_LIKED.title', { actor: 'Alice' }))
      await user.click(screen.getByTitle(tr('notification:markAsRead')))

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent(tr('api:common.UNKNOWN_ERROR'))
      // Nút mark as read vẫn còn vì đánh dấu thất bại
      expect(screen.getByTitle(tr('notification:markAsRead'))).toBeInTheDocument()
      await waitFor(() => expect(unreadCalls).toBeGreaterThanOrEqual(2))
    })
  })
})
