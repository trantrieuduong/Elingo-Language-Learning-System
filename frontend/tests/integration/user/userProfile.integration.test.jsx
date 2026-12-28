import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UserProfilePage from '@/modules/user/pages/UserProfilePage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderPage, loginAs, asGuest } from '../../utils/integrationUtils'
import { tr, trRx } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))
vi.mock('@/services/uploadFile', () => ({ uploadFileForVerification: vi.fn() }))

const TARGET_PROFILE = {
  id: 42,
  username: 'alice99',
  fullName: 'Alice Nguyen',
  avatarUrl: null,
}

const POST_GROUPS = [
  { id: 1, groupName: 'General' },
  { id: 2, groupName: 'Grammar' },
]

const buildPost = (overrides = {}) => ({
  id: 201,
  groupId: 1,
  title: 'Speaking practice notes',
  content: 'Shadowing helps a lot.',
  status: 'PUBLISHED',
  createdAt: '2026-11-11T10:00:00Z',
  likeCount: 2,
  commentCount: 0,
  likedByMe: false,
  medias: [],
  author: TARGET_PROFILE,
  ...overrides,
})

function mockPublicUserDeps({
  identifier = TARGET_PROFILE.username,
  profile = TARGET_PROFILE,
  posts = [buildPost()],
  groups = POST_GROUPS,
} = {}) {
  server.use(
    http.get(apiUrl(`/users/${encodeURIComponent(identifier)}`), () => ok(profile)),
    http.get(apiUrl(`/users/${profile.id}/badges`), () => ok([])),
    http.get(apiUrl(`/users/${profile.id}/levels`), () =>
      ok({
        currentLevel: 2,
        currentTitle: 'Learner',
        totalXp: 120,
        nextLevel: 3,
        nextLevelTitle: 'Explorer',
        nextLevelRequiredXp: 250,
        xpToNextLevel: 130,
        progressPercent: 48,
      }),
    ),
    http.get(apiUrl(`/users/${profile.id}/streaks`), () =>
      ok({ currentStreak: 3, longestStreak: 7, checkinDates: [] }),
    ),
    http.get(apiUrl(`/users/${profile.id}/posts`), () =>
      ok({ items: posts, nextCursor: null, hasMore: false }),
    ),
    http.get(apiUrl('/post-groups'), () => ok(groups)),
  )
}

const renderUserProfile = (idOrUsername = TARGET_PROFILE.username, onNavigate = vi.fn()) => {
  window.history.replaceState({}, '', `/profile/${idOrUsername}`)
  renderPage(<UserProfilePage idOrUsername={idOrUsername} onNavigate={onNavigate} />)
  return onNavigate
}

describe('User public profile (integration)', () => {
  beforeEach(() => {
    loginAs({ id: 1, username: 'viewer' })
  })

  it('loads public user profile, hides checkin status and filters posts by group', async () => {
    const user = userEvent.setup()
    mockPublicUserDeps({
      posts: [
        buildPost({ id: 201, groupId: 1, title: 'General post' }),
        buildPost({ id: 202, groupId: 2, title: 'Grammar post' }),
      ],
    })

    renderUserProfile()

    expect(await screen.findByRole('heading', { name: TARGET_PROFILE.fullName })).toBeInTheDocument()
    expect(screen.getAllByText(`@${TARGET_PROFILE.username}`).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText(tr('gamification:overview.streakCard.checkedInToday'))).not.toBeInTheDocument()
    expect(screen.queryByText(tr('gamification:overview.streakCard.notCheckedInToday'))).not.toBeInTheDocument()

    expect(screen.getByText('General post')).toBeInTheDocument()
    expect(screen.getByText('Grammar post')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Grammar' }))

    expect(screen.queryByText('General post')).not.toBeInTheDocument()
    expect(screen.getByText('Grammar post')).toBeInTheDocument()
    expect(window.location.search).toBe('?filter=2')
  })

  it('shows not-found state when API returns USER_NOT_FOUND and navigates home on action', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    server.use(
      http.get(apiUrl('/users/ghostuser'), () => fail(404, 'USER_NOT_FOUND')),
    )

    renderUserProfile('ghostuser', onNavigate)

    expect(await screen.findByText(tr('user:userNotFoundTitle'))).toBeInTheDocument()
    expect(screen.getByText(tr('user:userNotFoundDesc'))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: trRx('common:backHome') }))
    expect(onNavigate).toHaveBeenCalledWith('/')
  })

  it('shows error state and retries when loading user profile fails with 500', async () => {
    const user = userEvent.setup()
    mockPublicUserDeps()
    let attempts = 0
    server.use(
      http.get(apiUrl(`/users/${TARGET_PROFILE.username}`), () => {
        attempts += 1
        if (attempts === 1) return fail(500, 'INTERNAL_SERVER_ERROR')
        return ok(TARGET_PROFILE)
      }),
    )

    renderUserProfile()

    expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: trRx('common:retry') }))

    expect(await screen.findByRole('heading', { name: TARGET_PROFILE.fullName })).toBeInTheDocument()
  })

  it('allows authenticated user to report another user and submits POST /reports', async () => {
    const user = userEvent.setup()
    let reportBody
    mockPublicUserDeps()
    server.use(
      http.post(apiUrl('/reports'), async ({ request }) => {
        reportBody = await request.json()
        return ok({ id: 500 }, { status: 201 })
      }),
    )

    renderUserProfile()

    await user.click(await screen.findByRole('button', { name: tr('user:options') }))
    await user.click(screen.getByRole('button', { name: trRx('user:report') }))

    const textarea = await screen.findByLabelText(trRx('report:descriptionLabel'))
    await user.type(textarea, 'This account is posting spam links.')
    await user.click(screen.getByRole('button', { name: trRx('report:submit') }))

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: trRx('report:modalTitle') })).not.toBeInTheDocument()
    })
    expect(reportBody).toEqual({
      targetType: 'USER',
      targetId: TARGET_PROFILE.id,
      description: 'This account is posting spam links.',
      imageUrls: [],
    })
    expect(screen.getByText(tr('report:successMessage'))).toBeInTheDocument()
  })

  it('hides report options menu for guests', async () => {
    asGuest()
    mockPublicUserDeps()
    renderUserProfile()

    expect(await screen.findByRole('heading', { name: TARGET_PROFILE.fullName })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: tr('user:options') })).not.toBeInTheDocument()
  })

  it('hides report options menu when logged-in user views their own public profile', async () => {
    loginAs({ id: TARGET_PROFILE.id, username: TARGET_PROFILE.username })
    mockPublicUserDeps()
    renderUserProfile()

    expect(await screen.findByRole('heading', { name: TARGET_PROFILE.fullName })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: tr('user:options') })).not.toBeInTheDocument()
  })
})
