import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BadgeManagementPage from '@/modules/admin/pages/BadgeManagementPage/BadgeManagementPage'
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

vi.mock('@/services/uploadFile', () => ({
  uploadFileForVerification: vi.fn(() => Promise.resolve('badges/new-icon.png')),
}))

const CONDITION_TYPES = ['STREAK_DAYS', 'TOTAL_XP', 'LESSONS_COMPLETED']

const BADGE_STREAK = {
  id: 1,
  code: 'streak_7',
  name: 'Seven Day Streak',
  description: 'Learn 7 days in a row',
  iconUrl: null,
  conditionType: 'STREAK_DAYS',
  conditionValue: 7,
  createdAt: '2026-01-01T10:00:00',
}

const BADGE_XP = {
  id: 2,
  code: 'xp_1000',
  name: 'XP Explorer',
  description: null,
  iconUrl: null,
  conditionType: 'TOTAL_XP',
  conditionValue: 1000,
  createdAt: '2026-01-02T10:00:00',
}

function mockBadgeApis({ listResponse, onListRequest, conditionTypes = CONDITION_TYPES } = {}) {
  server.use(
    http.get(apiUrl('/admin/gamification/badges/condition-types'), () => ok(conditionTypes)),
    http.get(apiUrl('/admin/gamification/badges'), ({ request }) => {
      const url = new URL(request.url)
      onListRequest?.(url.searchParams)
      if (typeof listResponse === 'function') {
        return listResponse(url.searchParams)
      }
      return ok(listResponse ?? [BADGE_STREAK, BADGE_XP])
    }),
  )
}

function renderBadgePage(url = '/admin/badges') {
  window.history.replaceState({}, '', url)
  return renderPage(<BadgeManagementPage onNavigate={vi.fn()} />)
}

describe('BadgeManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('list, filter & URL sync', () => {
    it('loads badges and condition types, and filters by conditionType via API', async () => {
      const user = userEvent.setup()
      const calls = []
      mockBadgeApis({
        onListRequest: (sp) => calls.push(sp.get('conditionType')),
        listResponse: (sp) =>
          sp.get('conditionType') === 'STREAK_DAYS' ? ok([BADGE_STREAK]) : ok([BADGE_STREAK, BADGE_XP]),
      })

      renderBadgePage()

      expect(await screen.findByText('Seven Day Streak')).toBeInTheDocument()
      expect(screen.getByText('XP Explorer')).toBeInTheDocument()
      expect(calls[0]).toBeNull()

      const select = screen.getByLabelText(tr('admin:badges.conditionFilterLabel'))
      await waitFor(() => expect(within(select).getAllByRole('option').length).toBeGreaterThan(1))
      await user.selectOptions(select, 'STREAK_DAYS')

      await waitFor(() => expect(screen.queryByText('XP Explorer')).not.toBeInTheDocument())
      expect(screen.getByText('Seven Day Streak')).toBeInTheDocument()
      expect(calls.at(-1)).toBe('STREAK_DAYS')
      expect(window.location.search).toContain('condition=STREAK_DAYS')
    })

    it('shows error state and retries when loading badges fails', async () => {
      const user = userEvent.setup()
      let attempt = 0
      mockBadgeApis({
        listResponse: () => {
          attempt += 1
          return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok([BADGE_STREAK])
        },
      })

      renderBadgePage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
      expect(await screen.findByText('Seven Day Streak')).toBeInTheDocument()
    })
  })

  describe('create & update badge', () => {
    it('blocks invalid client input without calling API', async () => {
      const user = userEvent.setup()
      const postSpy = vi.fn()
      mockBadgeApis()
      server.use(
        http.post(apiUrl('/admin/gamification/badges'), () => {
          postSpy()
          return ok(BADGE_STREAK, { status: 201 })
        }),
      )

      renderBadgePage()
      await screen.findByText('Seven Day Streak')

      await user.click(screen.getByRole('button', { name: trRx('admin:badges.createBtn') }))
      await user.click(screen.getByRole('button', { name: tr('admin:badges.form.create') }))

      expect(await screen.findByText(tr('admin:badges.form.validation.codeRequired'))).toBeInTheDocument()
      expect(postSpy).not.toHaveBeenCalled()
    })

    it('creates a new badge with normalized lowercase code and null empty optional fields', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockBadgeApis()
      server.use(
        http.post(apiUrl('/admin/gamification/badges'), async ({ request }) => {
          capturedBody = await request.json()
          return ok(
            {
              ...capturedBody,
              id: 3,
              createdAt: '2026-01-03T10:00:00',
            },
            { status: 201 },
          )
        }),
      )

      renderBadgePage()
      await screen.findByText('Seven Day Streak')

      await user.click(screen.getByRole('button', { name: trRx('admin:badges.createBtn') }))
      await user.type(screen.getByLabelText(trRx('admin:badges.form.codeLabel')), '  MASTER_30  ')
      await user.type(screen.getByLabelText(trRx('admin:badges.form.nameLabel')), '  Master 30  ')
      await user.type(screen.getByLabelText(trRx('admin:badges.form.conditionValueLabel')), '30')
      await user.click(screen.getByRole('button', { name: tr('admin:badges.form.create') }))

      expect(await screen.findByText('Master 30')).toBeInTheDocument()
      expect(capturedBody).toEqual({
        code: 'master_30',
        name: 'Master 30',
        description: null,
        iconUrl: null,
        conditionType: 'STREAK_DAYS',
        conditionValue: 30,
      })
    })

    it('shows translated AppError when badge code already exists', async () => {
      const user = userEvent.setup()
      mockBadgeApis()
      server.use(
        http.post(apiUrl('/admin/gamification/badges'), () => fail(409, 'BADGE_CODE_EXISTED')),
      )

      renderBadgePage()
      await screen.findByText('Seven Day Streak')

      await user.click(screen.getByRole('button', { name: trRx('admin:badges.createBtn') }))
      await user.type(screen.getByLabelText(trRx('admin:badges.form.codeLabel')), 'streak_7')
      await user.type(screen.getByLabelText(trRx('admin:badges.form.nameLabel')), 'Duplicate Badge')
      await user.type(screen.getByLabelText(trRx('admin:badges.form.conditionValueLabel')), '7')
      await user.click(screen.getByRole('button', { name: tr('admin:badges.form.create') }))

      expect(await screen.findByText(tr('api:error.BADGE_CODE_EXISTED'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('updates an existing badge and shows success toast', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockBadgeApis()
      server.use(
        http.put(apiUrl(`/admin/gamification/badges/${BADGE_STREAK.id}`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...BADGE_STREAK, ...capturedBody })
        }),
      )

      renderBadgePage()
      await screen.findByText('Seven Day Streak')

      await user.click(
        screen.getByRole('button', { name: `${tr('admin:badges.actions.edit')} Seven Day Streak` }),
      )
      const nameInput = screen.getByLabelText(trRx('admin:badges.form.nameLabel'))
      await user.clear(nameInput)
      await user.type(nameInput, 'Streak Hero')
      await user.click(screen.getByRole('button', { name: tr('admin:badges.form.save') }))

      expect(await screen.findByText('Streak Hero')).toBeInTheDocument()
      expect(capturedBody.name).toBe('Streak Hero')
    })
  })

  describe('delete badge', () => {
    it('deletes a badge after confirmation and removes it from table', async () => {
      const user = userEvent.setup()
      let deleted = false
      mockBadgeApis()
      server.use(
        http.delete(apiUrl(`/admin/gamification/badges/${BADGE_XP.id}`), () => {
          deleted = true
          return ok(null)
        }),
      )

      renderBadgePage()
      await screen.findByText('XP Explorer')

      await user.click(
        screen.getByRole('button', { name: `${tr('admin:badges.actions.delete')} XP Explorer` }),
      )
      await user.click(screen.getByRole('button', { name: tr('admin:badges.delete.confirm') }))

      await waitFor(() => expect(screen.queryByText('XP Explorer')).not.toBeInTheDocument())
      expect(deleted).toBe(true)
    })

    it('keeps delete modal open and shows translated AppError when badge is in use', async () => {
      const user = userEvent.setup()
      mockBadgeApis()
      server.use(
        http.delete(apiUrl(`/admin/gamification/badges/${BADGE_STREAK.id}`), () => fail(409, 'BADGE_IN_USE')),
      )

      renderBadgePage()
      await screen.findByText('Seven Day Streak')

      await user.click(
        screen.getByRole('button', { name: `${tr('admin:badges.actions.delete')} Seven Day Streak` }),
      )
      await user.click(screen.getByRole('button', { name: tr('admin:badges.delete.confirm') }))

      expect(await screen.findByText(tr('api:error.BADGE_IN_USE'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })
})
