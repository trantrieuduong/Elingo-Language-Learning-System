import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UserXpManagementPage from '@/modules/admin/pages/UserXpManagementPage/UserXpManagementPage'
import { server } from '../../../mocks/server'
import { apiUrl, ok, fail, loginAsAdmin, renderPage } from '../../../utils/integrationUtils'
import { tr, trRx } from '../../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const USER_ITEM = {
  id: 10,
  username: 'alice',
  email: 'alice@example.com',
  fullName: 'Alice Nguyen',
  role: 'USER',
  isActive: true,
}

const GAMIFICATION_PROFILE = {
  userId: 10,
  totalXp: 450,
  levelNo: 3,
  levelTitle: 'Challenger',
  currentStreak: 5,
  longestStreak: 12,
  earnedBadgesCount: 1,
  lastXpAt: '2026-02-01T10:00:00',
  earnedBadges: [
    { id: 1, code: 'streak_5', name: 'Five Day Streak', earnedAt: '2026-01-20T09:00:00' },
  ],
}

const XP_EVENT = {
  id: 700,
  source: 'FLASHCARD_REVIEW',
  amount: 20,
  refId: 55,
  createdAt: '2026-02-01T10:00:00',
}

const makePage = (content, overrides = {}) => ({
  content,
  page: 1,
  size: 20,
  totalElements: content.length,
  totalPages: 1,
  isLast: true,
  ...overrides,
})

function mockDirectoryApi(onListRequest) {
  server.use(
    http.get(apiUrl('/admin/users'), ({ request }) => {
      onListRequest?.(new URL(request.url).searchParams)
      return ok(makePage([USER_ITEM]))
    }),
  )
}

function mockDetailApis({ profile = GAMIFICATION_PROFILE, events = [XP_EVENT], onEventsRequest } = {}) {
  server.use(
    http.get(apiUrl(`/admin/gamification/users/${USER_ITEM.id}`), () => ok(profile)),
    http.get(apiUrl(`/admin/users/${USER_ITEM.id}`), () => ok(USER_ITEM)),
    http.get(apiUrl(`/admin/gamification/users/${USER_ITEM.id}/xp-events`), ({ request }) => {
      onEventsRequest?.(new URL(request.url).searchParams)
      return ok(makePage(events))
    }),
  )
}

describe('UserXpManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('directory view (/admin/user-xp)', () => {
    it('loads users, debounces search keyword and navigates to user XP detail', async () => {
      const user = userEvent.setup()
      const calls = []
      const onNavigate = vi.fn()
      mockDirectoryApi((sp) => calls.push(Object.fromEntries(sp.entries())))

      window.history.replaceState({}, '', '/admin/user-xp')
      renderPage(<UserXpManagementPage onNavigate={onNavigate} />)

      expect(await screen.findByText('alice')).toBeInTheDocument()
      const beforeCount = calls.length

      await user.type(screen.getByPlaceholderText(tr('admin:userXp.userSelect.searchPlaceholder')), 'ali')
      await waitFor(
        () => {
          expect(calls.length).toBeGreaterThan(beforeCount)
          expect(calls.at(-1).keyword).toBe('ali')
        },
        { timeout: 1500 },
      )

      await user.click(screen.getByRole('button', { name: trRx('admin:userXp.userSelect.viewXpBtn') }))
      expect(onNavigate).toHaveBeenCalledWith(`/admin/user-xp/${USER_ITEM.id}`)
    })
  })

  describe('detail view (/admin/user-xp/:userId)', () => {
    it('loads profile, earned badges and filters XP events by source', async () => {
      const user = userEvent.setup()
      const eventCalls = []
      mockDetailApis({ onEventsRequest: (sp) => eventCalls.push(Object.fromEntries(sp.entries())) })

      window.history.replaceState({}, '', `/admin/user-xp/${USER_ITEM.id}`)
      renderPage(<UserXpManagementPage userId={USER_ITEM.id} onNavigate={vi.fn()} />)

      expect(await screen.findByText('450')).toBeInTheDocument()
      expect(screen.getByText('Five Day Streak')).toBeInTheDocument()
      expect(screen.getByText('+20 XP')).toBeInTheDocument()

      await user.selectOptions(screen.getByLabelText(tr('admin:userXp.history.sourceLabel')), 'ADMIN_ADJUST')
      await waitFor(() => expect(eventCalls.at(-1).source).toBe('ADMIN_ADJUST'))
    })

    it('shows validation error without calling API when adjusting XP would make total negative', async () => {
      const user = userEvent.setup()
      const adjustSpy = vi.fn()
      mockDetailApis()
      server.use(
        http.post(apiUrl(`/admin/gamification/users/${USER_ITEM.id}/xp-adjustments`), () => {
          adjustSpy()
          return ok({ adjustedAmount: -500, totalXp: 0, currentLevel: 1 })
        }),
      )

      window.history.replaceState({}, '', `/admin/user-xp/${USER_ITEM.id}`)
      renderPage(<UserXpManagementPage userId={USER_ITEM.id} onNavigate={vi.fn()} />)
      await screen.findByText('450')

      await user.click(screen.getByRole('button', { name: trRx('admin:userXp.adjustXpBtn') }))
      await user.type(screen.getByLabelText(trRx('admin:userXp.adjustModal.amountLabel')), '-500')
      await user.type(screen.getByLabelText(trRx('admin:userXp.adjustModal.reasonLabel')), 'Penalty')
      await user.click(screen.getByRole('button', { name: tr('admin:userXp.adjustModal.submit') }))

      expect(
        await screen.findByText(tr('admin:userXp.adjustModal.validation.insufficientXp', { currentXp: 450 })),
      ).toBeInTheDocument()
      expect(adjustSpy).not.toHaveBeenCalled()
    })

    it('adjusts XP with trimmed reason, reloads profile/events and shows toast', async () => {
      const user = userEvent.setup()
      let capturedBody
      let profileCalls = 0
      mockDetailApis()
      server.use(
        http.get(apiUrl(`/admin/gamification/users/${USER_ITEM.id}`), () => {
          profileCalls += 1
          return ok(
            profileCalls === 1
              ? GAMIFICATION_PROFILE
              : { ...GAMIFICATION_PROFILE, totalXp: 550, levelNo: 4 },
          )
        }),
        http.post(apiUrl(`/admin/gamification/users/${USER_ITEM.id}/xp-adjustments`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ adjustedAmount: 100, totalXp: 550, currentLevel: 4 })
        }),
      )

      window.history.replaceState({}, '', `/admin/user-xp/${USER_ITEM.id}`)
      renderPage(<UserXpManagementPage userId={USER_ITEM.id} onNavigate={vi.fn()} />)
      await screen.findByText('450')

      await user.click(screen.getByRole('button', { name: trRx('admin:userXp.adjustXpBtn') }))
      await user.type(screen.getByLabelText(trRx('admin:userXp.adjustModal.amountLabel')), '100')
      await user.type(
        screen.getByLabelText(trRx('admin:userXp.adjustModal.reasonLabel')),
        '  Event bonus  ',
      )
      await user.click(screen.getByRole('button', { name: tr('admin:userXp.adjustModal.submit') }))

      expect(
        await screen.findByText(
          tr('admin:userXp.toast.adjusted', { amount: '+100', totalXp: 550, level: 4 }),
        ),
      ).toBeInTheDocument()
      expect(capturedBody).toEqual({ amount: 100, reason: 'Event bonus' })
      expect(await screen.findByText('550')).toBeInTheDocument()
    })

    it('shows translated AppError when XP adjustment fails on backend', async () => {
      const user = userEvent.setup()
      mockDetailApis()
      server.use(
        http.post(apiUrl(`/admin/gamification/users/${USER_ITEM.id}/xp-adjustments`), () =>
          fail(400, 'INSUFFICIENT_XP'),
        ),
      )

      window.history.replaceState({}, '', `/admin/user-xp/${USER_ITEM.id}`)
      renderPage(<UserXpManagementPage userId={USER_ITEM.id} onNavigate={vi.fn()} />)
      await screen.findByText('450')

      await user.click(screen.getByRole('button', { name: trRx('admin:userXp.adjustXpBtn') }))
      await user.type(screen.getByLabelText(trRx('admin:userXp.adjustModal.amountLabel')), '-100')
      await user.type(screen.getByLabelText(trRx('admin:userXp.adjustModal.reasonLabel')), 'Adjust')
      await user.click(screen.getByRole('button', { name: tr('admin:userXp.adjustModal.submit') }))

      expect(await screen.findByText(tr('api:error.INSUFFICIENT_XP'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('navigates back to directory when clicking back button', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      mockDetailApis()

      window.history.replaceState({}, '', `/admin/user-xp/${USER_ITEM.id}`)
      renderPage(<UserXpManagementPage userId={USER_ITEM.id} onNavigate={onNavigate} />)
      await screen.findByText('450')

      await user.click(screen.getByRole('button', { name: trRx('admin:userXp.backToUserList') }))
      expect(onNavigate).toHaveBeenCalledWith('/admin/user-xp')
    })
  })
})
