import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PostGroupManagementPage from '@/modules/admin/pages/PostGroupManagementPage/PostGroupManagementPage'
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

const GROUP_EMPTY = {
  id: 1,
  groupName: 'Empty Group',
  description: 'No posts yet',
  postCount: 0,
  createdAt: '2026-01-01T10:00:00',
  updatedAt: '2026-01-01T10:00:00',
}

const GROUP_WITH_POSTS = {
  id: 2,
  groupName: 'IELTS Study',
  description: 'Active study group',
  postCount: 5,
  createdAt: '2026-01-02T10:00:00',
  updatedAt: '2026-01-02T10:00:00',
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

function mockGroupsApi({ listResponse, onListRequest } = {}) {
  server.use(
    http.get(apiUrl('/admin/community/groups'), ({ request }) => {
      const sp = new URL(request.url).searchParams
      onListRequest?.(Object.fromEntries(sp.entries()))
      if (typeof listResponse === 'function') return listResponse(sp)
      return ok(listResponse ?? makePage([GROUP_EMPTY, GROUP_WITH_POSTS]))
    }),
  )
}

function renderGroupsPage(url = '/admin/groups') {
  window.history.replaceState({}, '', url)
  return renderPage(<PostGroupManagementPage onNavigate={vi.fn()} />)
}

describe('PostGroupManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  it('loads post groups, debounces keyword search and syncs URL', async () => {
    const user = userEvent.setup()
    const calls = []
    mockGroupsApi({ onListRequest: (q) => calls.push(q) })

    renderGroupsPage()
    expect(await screen.findByText('IELTS Study')).toBeInTheDocument()
    const beforeCount = calls.length

    await user.type(
      screen.getByPlaceholderText(tr('admin:postGroups.filter.keywordPlaceholder')),
      'ielts',
    )

    await waitFor(
      () => {
        expect(calls.length).toBeGreaterThan(beforeCount)
        expect(calls.at(-1).keyword).toBe('ielts')
      },
      { timeout: 1500 },
    )
    expect(window.location.search).toContain('keyword=ielts')
  })

  it('validates group name client-side and creates a group with trimmed payload', async () => {
    const user = userEvent.setup()
    let capturedBody
    mockGroupsApi()
    server.use(
      http.post(apiUrl('/admin/community/groups'), async ({ request }) => {
        capturedBody = await request.json()
        return ok({ id: 3, ...capturedBody, postCount: 0 }, { status: 201 })
      }),
    )

    renderGroupsPage()
    await screen.findByText('Empty Group')

    await user.click(screen.getByRole('button', { name: trRx('admin:postGroups.createBtn') }))
    await user.click(screen.getByRole('button', { name: tr('admin:postGroups.form.create') }))
    expect(await screen.findByText(tr('admin:postGroups.form.nameRequired'))).toBeInTheDocument()
    expect(capturedBody).toBeUndefined()

    await user.type(screen.getByLabelText(trRx('admin:postGroups.form.nameLabel')), '  TOEIC Tips  ')
    await user.click(screen.getByRole('button', { name: tr('admin:postGroups.form.create') }))

    expect(await screen.findByText(tr('admin:postGroups.toast.created'))).toBeInTheDocument()
    expect(capturedBody).toEqual({ groupName: 'TOEIC Tips', description: null })
  })

  it('shows translated AppError when deleting a group that still has posts', async () => {
    const user = userEvent.setup()
    mockGroupsApi({ listResponse: makePage([GROUP_WITH_POSTS]) })
    server.use(
      http.delete(apiUrl(`/admin/community/groups/${GROUP_WITH_POSTS.id}`), () =>
        fail(409, 'POST_GROUP_IN_USE'),
      ),
    )

    renderGroupsPage()
    await screen.findByText('IELTS Study')

    await user.click(screen.getByRole('button', { name: tr('admin:postGroups.actions.delete') }))
    await user.click(screen.getByRole('button', { name: tr('admin:postGroups.delete.confirm') }))

    expect(await screen.findByText(tr('api:error.POST_GROUP_IN_USE'))).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('deletes an empty group after confirmation and shows toast', async () => {
    const user = userEvent.setup()
    let deleted = false
    mockGroupsApi({ listResponse: makePage([GROUP_EMPTY]) })
    server.use(
      http.delete(apiUrl(`/admin/community/groups/${GROUP_EMPTY.id}`), () => {
        deleted = true
        return ok(null)
      }),
    )

    renderGroupsPage()
    await screen.findByText('Empty Group')

    await user.click(screen.getByRole('button', { name: tr('admin:postGroups.actions.delete') }))
    await user.click(screen.getByRole('button', { name: tr('admin:postGroups.delete.confirm') }))

    expect(await screen.findByText(tr('admin:postGroups.toast.deleted'))).toBeInTheDocument()
    expect(deleted).toBe(true)
  })
})
