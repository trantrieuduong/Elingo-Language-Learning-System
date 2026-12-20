import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TagListPage from '@/modules/admin/pages/TagManagementPage/TagListPage'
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

const TAG_IELTS = { id: 1, label: 'IELTS' }
const TAG_TRAVEL = { id: 2, label: 'Travel' }

function mockTagsApi(tags = [TAG_IELTS, TAG_TRAVEL]) {
  server.use(http.get(apiUrl('/admin/tags'), () => ok(tags)))
}

function renderTagPage(url = '/admin/tags') {
  window.history.replaceState({}, '', url)
  return renderPage(<TagListPage onNavigate={vi.fn()} />)
}

describe('TagListPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('list, search & URL sync', () => {
    it('loads tags and filters client-side with debounced URL sync', async () => {
      const user = userEvent.setup()
      mockTagsApi()

      renderTagPage()

      expect(await screen.findByText('IELTS')).toBeInTheDocument()
      expect(screen.getByText('Travel')).toBeInTheDocument()

      await user.type(screen.getByPlaceholderText(tr('admin:content.tags.searchPlaceholder')), 'trav')

      expect(screen.queryByText('IELTS')).not.toBeInTheDocument()
      expect(screen.getByText('Travel')).toBeInTheDocument()

      await waitFor(() => expect(window.location.search).toContain('q=trav'), { timeout: 1500 })
    })

    it('shows error state and retries when loading tags fails', async () => {
      const user = userEvent.setup()
      let attempt = 0
      server.use(
        http.get(apiUrl('/admin/tags'), () => {
          attempt += 1
          return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok([TAG_IELTS])
        }),
      )

      renderTagPage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
      expect(await screen.findByText('IELTS')).toBeInTheDocument()
    })
  })

  describe('create & update tag', () => {
    it('creates a new tag with trimmed label and appends it to the table', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockTagsApi()
      server.use(
        http.post(apiUrl('/admin/tags'), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ id: 3, label: 'Business' }, { status: 201 })
        }),
      )

      renderTagPage()
      await screen.findByText('IELTS')

      await user.click(screen.getByRole('button', { name: trRx('admin:content.tags.createTagBtn') }))
      const submitBtn = screen.getByRole('button', { name: tr('admin:content.decks.createBtn') })
      expect(submitBtn).toBeDisabled()

      await user.type(screen.getByLabelText(tr('admin:content.tags.tagNameLabel')), '  Business  ')
      expect(submitBtn).toBeEnabled()
      await user.click(submitBtn)

      expect(await screen.findByText('Business')).toBeInTheDocument()
      expect(capturedBody).toEqual({ label: 'Business' })
    })

    it('shows translated AppError when creating duplicate tag label', async () => {
      const user = userEvent.setup()
      mockTagsApi()
      server.use(http.post(apiUrl('/admin/tags'), () => fail(409, 'TAG_LABEL_EXISTED')))

      renderTagPage()
      await screen.findByText('IELTS')

      await user.click(screen.getByRole('button', { name: trRx('admin:content.tags.createTagBtn') }))
      await user.type(screen.getByLabelText(tr('admin:content.tags.tagNameLabel')), 'IELTS')
      await user.click(screen.getByRole('button', { name: tr('admin:content.decks.createBtn') }))

      expect(await screen.findByText(tr('api:error.TAG_LABEL_EXISTED'))).toBeInTheDocument()
    })

    it('updates an existing tag label', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockTagsApi()
      server.use(
        http.put(apiUrl(`/admin/tags/${TAG_IELTS.id}`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ id: TAG_IELTS.id, label: 'IELTS Academic' })
        }),
      )

      renderTagPage()
      await screen.findByText('IELTS')

      await user.click(
        screen.getByRole('button', { name: `${tr('admin:content.tags.editTag')} IELTS` }),
      )
      const input = screen.getByLabelText(tr('admin:content.tags.tagNameLabel'))
      await user.clear(input)
      await user.type(input, 'IELTS Academic')
      await user.click(screen.getByRole('button', { name: tr('admin:content.decks.saveBtn') }))

      expect(await screen.findByText('IELTS Academic')).toBeInTheDocument()
      expect(capturedBody).toEqual({ label: 'IELTS Academic' })
    })
  })

  describe('delete tag', () => {
    it('deletes a tag after confirmation and removes it from the list', async () => {
      const user = userEvent.setup()
      let deleted = false
      mockTagsApi()
      server.use(
        http.delete(apiUrl(`/admin/tags/${TAG_TRAVEL.id}`), () => {
          deleted = true
          return ok(null)
        }),
      )

      renderTagPage()
      await screen.findByText('Travel')

      await user.click(
        screen.getByRole('button', { name: `${tr('admin:content.tags.deleteTag')} Travel` }),
      )
      const confirmButtons = screen.getAllByRole('button', { name: tr('admin:content.tags.deleteTag') })
      await user.click(confirmButtons.at(-1))

      await waitFor(() => expect(screen.queryByText('Travel')).not.toBeInTheDocument())
      expect(deleted).toBe(true)
    })

    it('keeps tag and shows translated AppError when tag is in use', async () => {
      const user = userEvent.setup()
      mockTagsApi()
      server.use(http.delete(apiUrl(`/admin/tags/${TAG_IELTS.id}`), () => fail(409, 'TAG_IN_USE')))

      renderTagPage()
      await screen.findByText('IELTS')

      await user.click(
        screen.getByRole('button', { name: `${tr('admin:content.tags.deleteTag')} IELTS` }),
      )
      const confirmButtons = screen.getAllByRole('button', { name: tr('admin:content.tags.deleteTag') })
      await user.click(confirmButtons.at(-1))

      expect(await screen.findByText(tr('api:error.TAG_IN_USE'))).toBeInTheDocument()
      expect(screen.getAllByText('IELTS').length).toBeGreaterThanOrEqual(1)
    })
  })
})
