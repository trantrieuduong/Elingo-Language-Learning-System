import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LevelManagementPage from '@/modules/admin/pages/LevelManagementPage/LevelManagementPage'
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

const LEVELS = [
  { levelNo: 1, requiredXp: 0, title: 'Beginner', updatedAt: '2026-01-01T00:00:00' },
  { levelNo: 2, requiredXp: 100, title: 'Learner', updatedAt: '2026-01-02T00:00:00' },
  { levelNo: 3, requiredXp: 300, title: 'Challenger', updatedAt: '2026-01-03T00:00:00' },
]

function mockLevelsApi(response = LEVELS) {
  server.use(
    http.get(apiUrl('/admin/gamification/levels'), () =>
      typeof response === 'function' ? response() : ok(response),
    ),
  )
}

function renderLevelPage(url = '/admin/levels') {
  window.history.replaceState({}, '', url)
  return renderPage(<LevelManagementPage onNavigate={vi.fn()} />)
}

describe('LevelManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('list, rules & search', () => {
    it('loads levels, disables edit/delete for level 1 and allows delete only on highest level', async () => {
      mockLevelsApi()
      renderLevelPage()

      expect(await screen.findByText('Beginner')).toBeInTheDocument()
      expect(screen.getByText('Learner')).toBeInTheDocument()
      expect(screen.getByText('Challenger')).toBeInTheDocument()

      expect(screen.getByRole('button', { name: `${tr('admin:levels.actions.edit')} 1` })).toBeDisabled()
      expect(screen.getByRole('button', { name: `${tr('admin:levels.actions.delete')} 1` })).toBeDisabled()
      expect(screen.getByRole('button', { name: `${tr('admin:levels.actions.delete')} 2` })).toBeDisabled()
      expect(screen.getByRole('button', { name: `${tr('admin:levels.actions.delete')} 3` })).toBeEnabled()
    })

    it('filters levels client-side and syncs search keyword to URL', async () => {
      const user = userEvent.setup()
      mockLevelsApi()
      renderLevelPage()
      await screen.findByText('Beginner')

      await user.type(screen.getByPlaceholderText(tr('admin:levels.searchPlaceholder')), 'chall')

      expect(screen.queryByText('Beginner')).not.toBeInTheDocument()
      expect(screen.getByText('Challenger')).toBeInTheDocument()
      await waitFor(() => expect(window.location.search).toContain('q=chall'), { timeout: 1500 })
    })

    it('shows error state and retries when loading levels fails', async () => {
      const user = userEvent.setup()
      let attempt = 0
      mockLevelsApi(() => {
        attempt += 1
        return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(LEVELS)
      })

      renderLevelPage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
      expect(await screen.findByText('Beginner')).toBeInTheDocument()
    })
  })

  describe('create & update level', () => {
    it('creates a new level with normalized payload and displays it in table', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockLevelsApi()
      server.use(
        http.post(apiUrl('/admin/gamification/levels'), async ({ request }) => {
          capturedBody = await request.json()
          return ok(
            { levelNo: 4, ...capturedBody, updatedAt: '2026-01-04T00:00:00' },
            { status: 201 },
          )
        }),
      )

      renderLevelPage()
      await screen.findByText('Challenger')

      await user.click(screen.getByRole('button', { name: trRx('admin:levels.createBtn') }))
      const xpInput = screen.getByLabelText(new RegExp(tr('admin:levels.form.requiredXpLabel')))
      await user.clear(xpInput)
      await user.type(xpInput, '600')
      await user.type(screen.getByLabelText(tr('admin:levels.form.titleLabel')), '  Master  ')
      await user.click(screen.getByRole('button', { name: tr('admin:levels.form.create') }))

      expect(await screen.findByText('Master')).toBeInTheDocument()
      expect(capturedBody).toEqual({ requiredXp: 600, title: 'Master' })
    })

    it('updates level title and requiredXp', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockLevelsApi()
      server.use(
        http.put(apiUrl('/admin/gamification/levels/2'), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ levelNo: 2, ...capturedBody, updatedAt: '2026-01-05T00:00:00' })
        }),
      )

      renderLevelPage()
      await screen.findByText('Learner')

      await user.click(screen.getByRole('button', { name: `${tr('admin:levels.actions.edit')} 2` }))
      const xpInput = screen.getByLabelText(new RegExp(tr('admin:levels.form.requiredXpLabel')))
      await user.clear(xpInput)
      await user.type(xpInput, '150')
      const titleInput = screen.getByLabelText(tr('admin:levels.form.titleLabel'))
      await user.clear(titleInput)
      await user.type(titleInput, 'Rising Star')
      await user.click(screen.getByRole('button', { name: tr('admin:levels.form.save') }))

      expect(await screen.findByText('Rising Star')).toBeInTheDocument()
      expect(capturedBody).toEqual({ requiredXp: 150, title: 'Rising Star' })
    })

    it('shows translated AppError when backend rejects invalid requiredXp', async () => {
      const user = userEvent.setup()
      mockLevelsApi()
      server.use(
        http.post(apiUrl('/admin/gamification/levels'), () => fail(400, 'LEVEL_REQUIRED_XP_INVALID')),
      )

      renderLevelPage()
      await screen.findByText('Challenger')

      await user.click(screen.getByRole('button', { name: trRx('admin:levels.createBtn') }))
      const xpInput = screen.getByLabelText(new RegExp(tr('admin:levels.form.requiredXpLabel')))
      await user.clear(xpInput)
      await user.type(xpInput, '50')
      await user.click(screen.getByRole('button', { name: tr('admin:levels.form.create') }))

      expect(await screen.findByText(tr('api:error.LEVEL_REQUIRED_XP_INVALID'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })

  describe('delete level', () => {
    it('deletes the highest level after confirmation', async () => {
      const user = userEvent.setup()
      let deleted = false
      mockLevelsApi()
      server.use(
        http.delete(apiUrl('/admin/gamification/levels/3'), () => {
          deleted = true
          return ok(null)
        }),
      )

      renderLevelPage()
      await screen.findByText('Challenger')

      await user.click(screen.getByRole('button', { name: `${tr('admin:levels.actions.delete')} 3` }))
      await user.click(screen.getByRole('button', { name: tr('admin:levels.delete.confirm') }))

      await waitFor(() => expect(screen.queryByText('Challenger')).not.toBeInTheDocument())
      expect(deleted).toBe(true)
    })

    it('shows translated AppError when level still has active users', async () => {
      const user = userEvent.setup()
      mockLevelsApi()
      server.use(
        http.delete(apiUrl('/admin/gamification/levels/3'), () => fail(409, 'LEVEL_HAS_ACTIVE_USERS')),
      )

      renderLevelPage()
      await screen.findByText('Challenger')

      await user.click(screen.getByRole('button', { name: `${tr('admin:levels.actions.delete')} 3` }))
      await user.click(screen.getByRole('button', { name: tr('admin:levels.delete.confirm') }))

      expect(await screen.findByText(tr('api:error.LEVEL_HAS_ACTIVE_USERS'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })
})
