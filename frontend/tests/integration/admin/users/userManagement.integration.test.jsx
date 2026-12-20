import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UserManagementPage from '@/modules/admin/pages/UserManagementPage/UserManagementPage'
import { server } from '../../../mocks/server'
import { apiUrl, ok, fail, loginAsAdmin, renderPage } from '../../../utils/integrationUtils'
import { tr, trRx } from '../../../utils/i18n'

// AuthProvider gọi connectSocket() khi đã đăng nhập -> chặn ranh giới WebSocket.
vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const ACTIVE_USER = {
  id: 10,
  username: 'alice',
  email: 'alice@example.com',
  fullName: 'Alice Nguyen',
  avatarUrl: null,
  role: 'USER',
  isVerified: true,
  isActive: true,
  hasPassword: true,
  linkedGoogle: false,
  createdAt: '2026-01-10T08:00:00',
  updatedAt: '2026-01-10T08:00:00',
  passwordChangedAt: null,
  usernameChangedAt: null,
}

const LOCKED_USER = {
  id: 11,
  username: 'bob',
  email: 'bob@example.com',
  fullName: 'Bob Tran',
  avatarUrl: null,
  role: 'USER',
  isVerified: false,
  isActive: false,
  hasPassword: false,
  linkedGoogle: true,
  createdAt: '2026-01-11T09:30:00',
  updatedAt: '2026-01-12T10:00:00',
  passwordChangedAt: null,
  usernameChangedAt: null,
}

const SELF_ADMIN = {
  id: 99,
  username: 'admin',
  email: 'admin@example.com',
  fullName: 'Super Admin',
  avatarUrl: null,
  role: 'ADMIN',
  isVerified: true,
  isActive: true,
  hasPassword: true,
  linkedGoogle: false,
  createdAt: '2025-12-01T00:00:00',
  updatedAt: '2025-12-01T00:00:00',
}

const OTHER_ADMIN = {
  ...SELF_ADMIN,
  id: 100,
  username: 'admin2',
  email: 'admin2@example.com',
  fullName: 'Other Admin',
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

function mockUsersApi({ listResponse, onListRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/users'), ({ request }) => {
      const url = new URL(request.url)
      onListRequest?.(url.searchParams)
      if (typeof listResponse === 'function') {
        return listResponse(url.searchParams)
      }
      return ok(listResponse ?? makePage([ACTIVE_USER, LOCKED_USER, SELF_ADMIN, OTHER_ADMIN]))
    }),
  )
}

function renderUsersPage(url = '/admin/users') {
  window.history.replaceState({}, '', url)
  return renderPage(<UserManagementPage onNavigate={vi.fn()} />)
}

describe('UserManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin({ id: 99, username: 'admin', email: 'admin@example.com' })
  })

  describe('list, filter & URL sync', () => {
    it('loads users with default 1-indexed pagination and sort contract', async () => {
      const calls = []
      mockUsersApi({ onListRequest: (sp) => calls.push(Object.fromEntries(sp.entries())) })

      renderUsersPage()

      expect(await screen.findByText('Alice Nguyen')).toBeInTheDocument()
      expect(screen.getByText('Bob Tran')).toBeInTheDocument()
      expect(calls[0]).toMatchObject({
        page: '1',
        size: '20',
        sort: 'createdAt,desc',
      })
      expect(calls[0].keyword).toBeUndefined()
      expect(calls[0].role).toBeUndefined()
    })

    it('restores initial filters from URL query params', async () => {
      const calls = []
      mockUsersApi({
        listResponse: makePage([ACTIVE_USER]),
        onListRequest: (sp) => calls.push(Object.fromEntries(sp.entries())),
      })

      renderUsersPage('/admin/users?keyword=alice&role=USER&isVerified=true&isActive=true&page=2')

      expect(await screen.findByText('Alice Nguyen')).toBeInTheDocument()
      expect(calls[0]).toMatchObject({
        keyword: 'alice',
        role: 'USER',
        isVerified: 'true',
        isActive: 'true',
        page: '2',
      })
    })

    it('debounces keyword search and syncs filters to URL', async () => {
      const user = userEvent.setup()
      const calls = []
      mockUsersApi({ onListRequest: (sp) => calls.push(Object.fromEntries(sp.entries())) })

      renderUsersPage()
      await screen.findByText('Alice Nguyen')
      const beforeCount = calls.length

      const searchInput = screen.getByLabelText(tr('admin:users.filters.searchPlaceholder'))
      await user.type(searchInput, 'ali')

      await waitFor(
        () => {
          expect(calls.length).toBeGreaterThan(beforeCount)
          expect(calls.at(-1).keyword).toBe('ali')
        },
        { timeout: 1500 },
      )
      expect(calls.slice(beforeCount).map((c) => c.keyword)).toEqual(['ali'])
      expect(window.location.search).toContain('keyword=ali')
    })

    it('sends boolean and role filters and resets them cleanly', async () => {
      const user = userEvent.setup()
      const calls = []
      mockUsersApi({ onListRequest: (sp) => calls.push(Object.fromEntries(sp.entries())) })

      renderUsersPage()
      await screen.findByText('Alice Nguyen')

      await user.selectOptions(screen.getByLabelText(tr('admin:users.filters.role')), 'USER')
      await waitFor(() => expect(calls.at(-1).role).toBe('USER'))

      await user.selectOptions(screen.getByLabelText(tr('admin:users.filters.status')), 'false')
      await waitFor(() => expect(calls.at(-1).isActive).toBe('false'))

      await user.click(screen.getByRole('button', { name: trRx('admin:common.clearFilters') }))
      await waitFor(() => {
        const last = calls.at(-1)
        expect(last.role).toBeUndefined()
        expect(last.isActive).toBeUndefined()
        expect(last.page).toBe('1')
      })
    })

    it('shows error banner when API returns 500 and retries successfully', async () => {
      const user = userEvent.setup()
      let attempt = 0
      mockUsersApi({
        listResponse: () => {
          attempt += 1
          return attempt === 1
            ? fail(500, 'INTERNAL_SERVER_ERROR')
            : ok(makePage([ACTIVE_USER]))
        },
      })

      renderUsersPage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
      expect(await screen.findByText('Alice Nguyen')).toBeInTheDocument()
    })

    it('shows invalid date range message and skips fetching when createdFrom > createdTo', async () => {
      const user = userEvent.setup()
      const calls = []
      mockUsersApi({ onListRequest: (sp) => calls.push(Object.fromEntries(sp.entries())) })

      renderUsersPage()
      await screen.findByText('Alice Nguyen')
      const beforeCount = calls.length

      await user.type(screen.getByLabelText(tr('admin:users.filters.createdFrom')), '2026-05-10')
      await waitFor(() => expect(calls.at(-1).createdFrom).toBe('2026-05-10'))
      const afterFromCount = calls.length

      await user.type(screen.getByLabelText(tr('admin:users.filters.createdTo')), '2026-05-01')

      expect(await screen.findByText(tr('admin:users.filters.invalidDateRange'))).toBeInTheDocument()
      expect(calls.length).toBe(afterFromCount)
      expect(afterFromCount).toBeGreaterThan(beforeCount)
    })

    it('disables lock and reset password actions for self admin and other admins', async () => {
      mockUsersApi()
      renderUsersPage()
      await screen.findByText('Super Admin')

      const selfRow = screen.getByText('Super Admin').closest('tr')
      expect(within(selfRow).getByRole('button', { name: tr('admin:users.actions.lock') })).toBeDisabled()
      expect(within(selfRow).getByRole('button', { name: tr('admin:users.actions.resetPassword') })).toBeDisabled()

      const otherAdminRow = screen.getByText('Other Admin').closest('tr')
      expect(within(otherAdminRow).getByRole('button', { name: tr('admin:users.actions.lock') })).toBeDisabled()
      expect(within(otherAdminRow).getByRole('button', { name: tr('admin:users.actions.resetPassword') })).toBeDisabled()
    })
  })

  describe('detail modal', () => {
    it('opens UserDetailModal and displays user security and timestamp details', async () => {
      const user = userEvent.setup()
      mockUsersApi({ listResponse: makePage([ACTIVE_USER]) })

      renderUsersPage()
      await screen.findByText('Alice Nguyen')

      const row = screen.getByText('Alice Nguyen').closest('tr')
      await user.click(within(row).getByRole('button', { name: tr('admin:users.actions.viewDetail') }))

      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByText(tr('admin:users.detailModal.title'))).toBeInTheDocument()
      expect(within(dialog).getByText('alice@example.com')).toBeInTheDocument()
      expect(within(dialog).getByText(tr('admin:users.badges.hasPassword'))).toBeInTheDocument()
    })
  })

  describe('lock user', () => {
    it('locks an active user with trimmed reason, updates row state and shows toast', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockUsersApi({ listResponse: makePage([ACTIVE_USER]) })
      server.use(
        http.put(apiUrl(`/admin/users/${ACTIVE_USER.id}/lock`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...ACTIVE_USER, isActive: false })
        }),
      )

      renderUsersPage()
      await screen.findByText('Alice Nguyen')

      const row = screen.getByText('Alice Nguyen').closest('tr')
      await user.click(within(row).getByRole('button', { name: tr('admin:users.actions.lock') }))

      const submitBtn = screen.getByRole('button', { name: trRx('admin:users.lockModal.confirmBtn') })
      expect(submitBtn).toBeDisabled()

      await user.type(screen.getByLabelText(/reason|lý do/i), '  Spam violation  ')
      expect(submitBtn).toBeEnabled()
      await user.click(submitBtn)

      expect(await screen.findByText(tr('admin:users.lockModal.success'))).toBeInTheDocument()
      expect(capturedBody).toEqual({ reason: 'Spam violation' })
      expect(within(row).getByRole('button', { name: tr('admin:users.actions.unlock') })).toBeInTheDocument()
    })

    it('keeps modal open and shows translated AppError when locking fails', async () => {
      const user = userEvent.setup()
      mockUsersApi({ listResponse: makePage([ACTIVE_USER]) })
      server.use(
        http.put(apiUrl(`/admin/users/${ACTIVE_USER.id}/lock`), () => fail(403, 'CANNOT_MODIFY_ADMIN')),
      )

      renderUsersPage()
      await screen.findByText('Alice Nguyen')

      const row = screen.getByText('Alice Nguyen').closest('tr')
      await user.click(within(row).getByRole('button', { name: tr('admin:users.actions.lock') }))
      await user.type(screen.getByLabelText(/reason|lý do/i), 'Violation reason')
      await user.click(screen.getByRole('button', { name: trRx('admin:users.lockModal.confirmBtn') }))

      expect(await screen.findByText(tr('api:error.CANNOT_MODIFY_ADMIN'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })

  describe('unlock user', () => {
    it('unlocks a locked user and updates row back to active', async () => {
      const user = userEvent.setup()
      let called = false
      mockUsersApi({ listResponse: makePage([LOCKED_USER]) })
      server.use(
        http.put(apiUrl(`/admin/users/${LOCKED_USER.id}/unlock`), () => {
          called = true
          return ok({ ...LOCKED_USER, isActive: true })
        }),
      )

      renderUsersPage()
      await screen.findByText('Bob Tran')

      const row = screen.getByText('Bob Tran').closest('tr')
      await user.click(within(row).getByRole('button', { name: tr('admin:users.actions.unlock') }))
      await user.click(screen.getByRole('button', { name: trRx('admin:users.unlockModal.confirmBtn') }))

      expect(await screen.findByText(tr('admin:users.unlockModal.success'))).toBeInTheDocument()
      expect(called).toBe(true)
      expect(within(row).getByRole('button', { name: tr('admin:users.actions.lock') })).toBeInTheDocument()
    })

    it('shows translated error when unlocking an already active user', async () => {
      const user = userEvent.setup()
      mockUsersApi({ listResponse: makePage([LOCKED_USER]) })
      server.use(
        http.put(apiUrl(`/admin/users/${LOCKED_USER.id}/unlock`), () => fail(409, 'USER_ALREADY_ACTIVE')),
      )

      renderUsersPage()
      await screen.findByText('Bob Tran')

      const row = screen.getByText('Bob Tran').closest('tr')
      await user.click(within(row).getByRole('button', { name: tr('admin:users.actions.unlock') }))
      await user.click(screen.getByRole('button', { name: trRx('admin:users.unlockModal.confirmBtn') }))

      expect(await screen.findByText(tr('api:error.USER_ALREADY_ACTIVE'))).toBeInTheDocument()
    })
  })

  describe('reset user password', () => {
    it('sends reset password request with trimmed reason and shows toast', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockUsersApi({ listResponse: makePage([ACTIVE_USER]) })
      server.use(
        http.put(apiUrl(`/admin/users/${ACTIVE_USER.id}/password`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...ACTIVE_USER, hasPassword: true })
        }),
      )

      renderUsersPage()
      await screen.findByText('Alice Nguyen')

      const row = screen.getByText('Alice Nguyen').closest('tr')
      await user.click(within(row).getByRole('button', { name: tr('admin:users.actions.resetPassword') }))

      const submitBtn = screen.getByRole('button', {
        name: trRx('admin:users.resetPasswordModal.confirmBtn'),
      })
      expect(submitBtn).toBeDisabled()

      await user.type(screen.getByLabelText(/reason|lý do/i), '  User requested reset  ')
      await user.click(submitBtn)

      expect(await screen.findByText(tr('admin:users.resetPasswordModal.success'))).toBeInTheDocument()
      expect(capturedBody).toEqual({ reason: 'User requested reset' })
    })

    it('disables reset password button for locked users', async () => {
      mockUsersApi({ listResponse: makePage([LOCKED_USER]) })
      renderUsersPage()
      await screen.findByText('Bob Tran')

      const row = screen.getByText('Bob Tran').closest('tr')
      expect(within(row).getByRole('button', { name: tr('admin:users.actions.resetPassword') })).toBeDisabled()
    })
  })

  describe('network error handling', () => {
    it('shows translated network error when request fails completely', async () => {
      mockUsersApi({ listResponse: () => HttpResponse.error() })
      renderUsersPage()

      expect(await screen.findByText(tr('api:common.NETWORK_ERROR'))).toBeInTheDocument()
    })
  })
})
