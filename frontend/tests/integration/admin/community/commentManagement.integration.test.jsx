import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CommentManagementPage from '@/modules/admin/pages/CommentManagementPage/CommentManagementPage'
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

const COMMENT_ITEM = {
  id: 401,
  content: 'Offensive comment text',
  author: { id: 12, username: 'bob' },
  postId: 301,
  postTitle: 'Sample Post',
  postStatus: 'PUBLISHED',
  parentCommentId: null,
  imageUrl: null,
  likeCount: 2,
  replyCount: 1,
  createdAt: '2026-02-01T11:00:00',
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

function mockCommentsApi({ listResponse, onListRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/community/comments'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onListRequest?.(Object.fromEntries(sp.entries()))
      if (typeof listResponse === 'function') return listResponse(sp)
      return ok(listResponse ?? makePage([COMMENT_ITEM]))
    }),
  )
}

function renderCommentsPage({ url = '/admin/comments', initialCommentId = '', onNavigate = vi.fn() } = {}) {
  window.history.replaceState({}, '', url)
  return {
    onNavigate,
    ...renderPage(<CommentManagementPage initialCommentId={initialCommentId} onNavigate={onNavigate} />),
  }
}

describe('CommentManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  it('loads comments, navigates to post moderation and opens detail modal from initialCommentId', async () => {
    const user = userEvent.setup()
    mockCommentsApi()
    server.use(
      http.get(apiUrl(`/admin/community/comments/${COMMENT_ITEM.id}`), () => ok(COMMENT_ITEM)),
      http.get(apiUrl(`/admin/community/comments/${COMMENT_ITEM.id}/replies`), () => ok(makePage([]))),
    )

    const { onNavigate } = renderCommentsPage({ initialCommentId: String(COMMENT_ITEM.id) })

    expect((await screen.findAllByText('Offensive comment text')).length).toBeGreaterThanOrEqual(1)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: tr('admin:comments.detail.close') })[0])
    await user.click(screen.getByRole('button', { name: `#${COMMENT_ITEM.postId}` }))
    expect(onNavigate).toHaveBeenCalledWith(`/admin/posts?postId=${COMMENT_ITEM.postId}`)
  })

  it('deletes a comment with required reason query param and reloads list', async () => {
    const user = userEvent.setup()
    let deletedReason = null
    let listCalls = 0
    mockCommentsApi({
      onListRequest: () => {
        listCalls += 1
      },
    })
    server.use(
      http.delete(apiUrl(`/admin/community/comments/${COMMENT_ITEM.id}`), ({ request }) => {
        deletedReason = new URL(request.url).searchParams.get('reason')
        return ok(null)
      }),
    )

    renderCommentsPage()
    await screen.findByText('Offensive comment text')
    const beforeReload = listCalls

    await user.click(screen.getByRole('button', { name: tr('admin:comments.actions.delete') }))
    await user.click(screen.getByRole('button', { name: tr('admin:comments.delete.confirm') }))
    expect(await screen.findByText(tr('admin:comments.delete.reasonRequired'))).toBeInTheDocument()
    expect(deletedReason).toBeNull()

    await user.type(screen.getByLabelText(trRx('admin:comments.delete.reasonLabel')), '  Harassment  ')
    await user.click(screen.getByRole('button', { name: tr('admin:comments.delete.confirm') }))

    expect(await screen.findByText(tr('admin:comments.toast.deleted'))).toBeInTheDocument()
    expect(deletedReason).toBe('Harassment')
    await waitFor(() => expect(listCalls).toBeGreaterThan(beforeReload))
  })

  it('shows error state and retries when loading comments fails', async () => {
    const user = userEvent.setup()
    let attempt = 0
    mockCommentsApi({
      listResponse: () => {
        attempt += 1
        return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(makePage([COMMENT_ITEM]))
      },
    })

    renderCommentsPage()

    expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
    expect(await screen.findByText('Offensive comment text')).toBeInTheDocument()
  })
})
