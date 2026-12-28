import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PostModerationPage from '@/modules/admin/pages/PostModerationPage/PostModerationPage'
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

const POST_NEEDS_REVIEW = {
  id: 301,
  title: 'Suspicious Post',
  content: 'Some content needing review',
  author: { id: 10, username: 'alice' },
  groupId: 1,
  groupName: 'IELTS Study',
  status: 'NEEDS_REVIEW',
  latestModeration: { action: 'FLAG_FOR_REVIEW', aiLabel: 'toxic', aiScore: 0.72 },
  createdAt: '2026-02-01T10:00:00',
}

const LOG_ITEM = {
  id: 901,
  postId: 301,
  actorType: 'AI',
  actorUsername: null,
  action: 'FLAG_FOR_REVIEW',
  aiLabel: 'toxic',
  aiScore: 0.7234,
  note: 'Flagged by AI',
  createdAt: '2026-02-01T10:00:05',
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

function mockModerationApis({ postsResponse, onPostsRequest, logsResponse, onLogsRequest } = {}) {
  server.use(
    http.get(apiUrl('/post-groups'), () => ok([{ id: 1, groupName: 'IELTS Study' }])),
    http.get(apiUrl('/admin/community/moderation/posts'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onPostsRequest?.(Object.fromEntries(sp.entries()))
      if (typeof postsResponse === 'function') return postsResponse(sp)
      return ok(postsResponse ?? makePage([POST_NEEDS_REVIEW]))
    }),
    http.get(apiUrl('/admin/community/moderation/logs'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onLogsRequest?.(Object.fromEntries(sp.entries()))
      if (typeof logsResponse === 'function') return logsResponse(sp)
      return ok(logsResponse ?? makePage([LOG_ITEM]))
    }),
  )
}

function renderModerationPage({ url = '/admin/posts', initialPostId = '' } = {}) {
  window.history.replaceState({}, '', url)
  return renderPage(<PostModerationPage initialPostId={initialPostId} onNavigate={vi.fn()} />)
}

describe('PostModerationPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('posts tab & logs tab', () => {
    it('loads NEEDS_REVIEW posts by default and switches to moderation logs tab', async () => {
      const user = userEvent.setup()
      const postCalls = []
      const logCalls = []
      mockModerationApis({
        onPostsRequest: (q) => postCalls.push(q),
        onLogsRequest: (q) => logCalls.push(q),
      })

      renderModerationPage()

      expect(await screen.findByText('Suspicious Post')).toBeInTheDocument()
      expect(postCalls[0]).toMatchObject({
        status: 'NEEDS_REVIEW',
        page: '1',
        size: '20',
        sort: 'createdAt,desc',
      })

      await user.click(screen.getByRole('tab', { name: trRx('admin:postModeration.tabs.logs') }))
      expect(await screen.findByText('Flagged by AI')).toBeInTheDocument()
      expect(logCalls[0]).toMatchObject({ page: '1', size: '20' })
      expect(window.location.search).toContain('tab=logs')
    })

    it('opens detail modal automatically when initialPostId is provided', async () => {
      mockModerationApis()
      server.use(
        http.get(apiUrl(`/admin/community/moderation/posts/${POST_NEEDS_REVIEW.id}`), () =>
          ok({ ...POST_NEEDS_REVIEW, logs: [LOG_ITEM] }),
        ),
      )

      renderModerationPage({ initialPostId: String(POST_NEEDS_REVIEW.id) })

      expect(await screen.findByRole('dialog')).toBeInTheDocument()
    })

    it('shows error state and retries when loading posts fails', async () => {
      const user = userEvent.setup()
      let attempt = 0
      mockModerationApis({
        postsResponse: () => {
          attempt += 1
          return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(makePage([POST_NEEDS_REVIEW]))
        },
      })

      renderModerationPage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
      expect(await screen.findByText('Suspicious Post')).toBeInTheDocument()
    })
  })

  describe('approve & reject moderation', () => {
    it('approves a post with optional note, shows toast and reloads list', async () => {
      const user = userEvent.setup()
      let capturedBody
      let listCalls = 0
      mockModerationApis({
        onPostsRequest: () => {
          listCalls += 1
        },
      })
      server.use(
        http.put(apiUrl(`/admin/community/moderation/posts/${POST_NEEDS_REVIEW.id}/approve`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...POST_NEEDS_REVIEW, status: 'PUBLISHED' })
        }),
      )

      renderModerationPage()
      await screen.findByText('Suspicious Post')
      const beforeReload = listCalls

      await user.click(screen.getByRole('button', { name: tr('admin:postModeration.actions.approve') }))
      await user.type(screen.getByLabelText(trRx('admin:postModeration.decision.noteLabel')), '  Looks fine  ')
      const approveBtns = screen.getAllByRole('button', { name: tr('admin:postModeration.actions.approve') })
      await user.click(approveBtns.at(-1))

      expect(await screen.findByText(tr('admin:postModeration.toast.approved'))).toBeInTheDocument()
      expect(capturedBody).toEqual({ note: 'Looks fine' })
      await waitFor(() => expect(listCalls).toBeGreaterThan(beforeReload))
    })

    it('requires a note when rejecting and sends trimmed note', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockModerationApis()
      server.use(
        http.put(apiUrl(`/admin/community/moderation/posts/${POST_NEEDS_REVIEW.id}/reject`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...POST_NEEDS_REVIEW, status: 'REJECTED' })
        }),
      )

      renderModerationPage()
      await screen.findByText('Suspicious Post')

      await user.click(screen.getByRole('button', { name: tr('admin:postModeration.actions.reject') }))
      const submitReject = screen.getAllByRole('button', { name: tr('admin:postModeration.actions.reject') }).at(-1)
      await user.click(submitReject)

      expect(await screen.findByText(tr('admin:postModeration.decision.noteRequired'))).toBeInTheDocument()
      expect(capturedBody).toBeUndefined()

      await user.type(screen.getByLabelText(trRx('admin:postModeration.decision.noteLabel')), '  Spam link  ')
      await user.click(submitReject)

      expect(await screen.findByText(tr('admin:postModeration.toast.rejected'))).toBeInTheDocument()
      expect(capturedBody).toEqual({ note: 'Spam link' })
    })

    it('shows translated AppError when post was already moderated', async () => {
      const user = userEvent.setup()
      mockModerationApis()
      server.use(
        http.put(apiUrl(`/admin/community/moderation/posts/${POST_NEEDS_REVIEW.id}/approve`), () =>
          fail(409, 'POST_ALREADY_MODERATED'),
        ),
      )

      renderModerationPage()
      await screen.findByText('Suspicious Post')

      await user.click(screen.getByRole('button', { name: tr('admin:postModeration.actions.approve') }))
      await user.click(screen.getAllByRole('button', { name: tr('admin:postModeration.actions.approve') }).at(-1))

      expect(await screen.findByText(tr('api:error.POST_ALREADY_MODERATED'))).toBeInTheDocument()
    })
  })
})
