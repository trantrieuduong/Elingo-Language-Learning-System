import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MyProfilePage from '@/modules/user/pages/MyProfilePage'
import { uploadFileForVerification } from '@/services/uploadFile'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderPage, loginAs, buildUser } from '../../utils/integrationUtils'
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

const buildMyProfile = (overrides = {}) =>
  buildUser({
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    fullName: 'Test User',
    avatarUrl: null,
    hasPassword: true,
    ...overrides,
  })

const LEVEL_PROGRESS = {
  currentLevel: 3,
  currentTitle: 'Explorer',
  totalXp: 350,
  nextLevel: 4,
  nextLevelTitle: 'Challenger',
  nextLevelRequiredXp: 500,
  xpToNextLevel: 150,
  progressPercent: 70,
}

const STREAK_DATA = {
  currentStreak: 5,
  longestStreak: 12,
  checkedInToday: true,
  monthCheckinCount: 8,
  checkinDates: [],
}

const BADGE_1 = {
  id: 10,
  name: 'First Steps',
  description: 'Completed first lesson',
  iconUrl: null,
  earnedAt: '2026-11-01T10:00:00Z',
}

const POST_GROUPS = [
  { id: 1, groupName: 'General' },
  { id: 2, groupName: 'Grammar' },
]

const buildPost = (overrides = {}) => ({
  id: 101,
  groupId: 1,
  title: 'My study tip',
  content: 'Practice every morning.',
  status: 'PUBLISHED',
  createdAt: '2026-11-10T09:00:00Z',
  likeCount: 4,
  commentCount: 1,
  likedByMe: false,
  medias: [],
  author: {
    id: 1,
    username: 'testuser',
    fullName: 'Test User',
    avatarUrl: null,
  },
  ...overrides,
})

function mockMyProfileDeps({
  profile = buildMyProfile(),
  badges = [BADGE_1],
  levelProgress = LEVEL_PROGRESS,
  streak = STREAK_DATA,
  posts = [buildPost()],
  groups = POST_GROUPS,
} = {}) {
  loginAs(profile)
  server.use(
    http.get(apiUrl(`/users/${profile.id}/badges`), () => ok(badges)),
    http.get(apiUrl(`/users/${profile.id}/levels`), () => ok(levelProgress)),
    http.get(apiUrl(`/users/${profile.id}/streaks`), () => ok(streak)),
    http.get(apiUrl(`/users/${profile.id}/posts`), () =>
      ok({ items: posts, nextCursor: null, hasMore: false }),
    ),
    http.get(apiUrl('/post-groups'), () => ok(groups)),
  )
  return profile
}

const renderMyProfile = (url = '/profile', onNavigate = vi.fn()) => {
  window.history.replaceState({}, '', url)
  renderPage(<MyProfilePage onNavigate={onNavigate} />)
  return onNavigate
}

describe('My profile (integration)', () => {
  beforeEach(() => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-avatar-preview')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  })

  describe('loading, display & error recovery', () => {
    it('loads profile, gamification overview and user posts', async () => {
      const profile = mockMyProfileDeps({
        posts: [
          buildPost({ id: 101, title: 'Published tip', status: 'PUBLISHED' }),
          buildPost({ id: 102, title: 'Pending tip', status: 'PENDING' }),
        ],
      })
      renderMyProfile()

      expect(await screen.findByRole('heading', { name: profile.fullName })).toBeInTheDocument()
      expect(screen.getAllByText(`@${profile.username}`).length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText(LEVEL_PROGRESS.currentTitle)).toBeInTheDocument()
      expect(screen.getByText(BADGE_1.name)).toBeInTheDocument()
      expect(screen.getByText('Published tip')).toBeInTheDocument()
      expect(screen.getByText('Pending tip')).toBeInTheDocument()
    })

    it('shows error state and retries loading profile when /users/me fails', async () => {
      const user = userEvent.setup()
      const profile = mockMyProfileDeps()
      let attempts = 0
      server.use(
        http.get(apiUrl('/users/me'), () => {
          attempts += 1
          if (attempts === 1) return fail(500, 'INTERNAL_SERVER_ERROR')
          return ok(profile)
        }),
      )

      renderMyProfile()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('common:retry') }))

      expect(await screen.findByRole('heading', { name: profile.fullName })).toBeInTheDocument()
    })

    it('filters posts by status and syncs filter param to URL', async () => {
      const user = userEvent.setup()
      mockMyProfileDeps({
        posts: [
          buildPost({ id: 101, title: 'Published tip', status: 'PUBLISHED' }),
          buildPost({ id: 102, title: 'Pending tip', status: 'PENDING' }),
        ],
      })

      renderMyProfile('/profile')

      expect(await screen.findByText('Published tip')).toBeInTheDocument()
      expect(screen.getByText('Pending tip')).toBeInTheDocument()

      const nav = screen.getByRole('navigation')
      await user.click(within(nav).getByRole('button', { name: tr('community:status.pending') }))

      expect(screen.queryByText('Published tip')).not.toBeInTheDocument()
      expect(screen.getByText('Pending tip')).toBeInTheDocument()
      expect(window.location.search).toBe('?filter=PENDING')
    })

    it('retain status filter from URL on initial render', async () => {
      mockMyProfileDeps({
        posts: [
          buildPost({ id: 101, title: 'Published tip', status: 'PUBLISHED' }),
          buildPost({ id: 102, title: 'Pending tip', status: 'PENDING' }),
        ],
      })

      renderMyProfile('/profile?filter=PUBLISHED')

      expect(await screen.findByText('Published tip')).toBeInTheDocument()
      expect(screen.queryByText('Pending tip')).not.toBeInTheDocument()
    })
  })

  describe('update profile', () => {
    const openEditProfileModal = async (user) => {
      await user.click(await screen.findByRole('button', { name: tr('user:options') }))
      await user.click(screen.getByRole('button', { name: trRx('user:editProfile') }))
      return screen.getByRole('dialog')
    }

    it('validates fullName and username client-side without calling API', async () => {
      const user = userEvent.setup()
      const apiSpy = vi.fn()
      mockMyProfileDeps()
      server.use(
        http.put(apiUrl('/users/me'), () => {
          apiSpy()
          return ok({})
        }),
      )

      renderMyProfile()
      const dialog = await openEditProfileModal(user)

      const fullNameInput = within(dialog).getByLabelText(tr('user:updateProfile.fullName'))
      const usernameInput = within(dialog).getByLabelText(tr('user:updateProfile.username'))

      await user.clear(fullNameInput)
      await user.clear(usernameInput)
      await user.type(usernameInput, 'bad_name!')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      expect(within(dialog).getByText(tr('user:updateProfile.errorFullNameRequired'))).toBeInTheDocument()
      expect(within(dialog).getByText(tr('user:updateProfile.errorUsernameFormat'))).toBeInTheDocument()
      expect(apiSpy).not.toHaveBeenCalled()
    })

    it('uploads avatar, sends trimmed payload, updates profile UI, and shows toast', async () => {
      const user = userEvent.setup()
      const profile = mockMyProfileDeps()
      let capturedBody
      uploadFileForVerification.mockResolvedValue('avatars/u1-new.png')
      server.use(
        http.put(apiUrl('/users/me'), async ({ request }) => {
          capturedBody = await request.json()
          return ok({
            ...profile,
            fullName: capturedBody.fullName,
            username: capturedBody.username,
            avatarUrl: 'https://cdn.example.com/avatars/u1-new.png',
          })
        }),
      )

      renderMyProfile()
      const dialog = await openEditProfileModal(user)

      const file = new File(['avatar-bytes'], 'avatar.png', { type: 'image/png' })
      const fileInput = dialog.querySelector('input[type="file"]')
      await user.upload(fileInput, file)

      const fullNameInput = within(dialog).getByLabelText(tr('user:updateProfile.fullName'))
      const usernameInput = within(dialog).getByLabelText(tr('user:updateProfile.username'))
      await user.clear(fullNameInput)
      await user.type(fullNameInput, '  Updated Name  ')
      await user.clear(usernameInput)
      await user.type(usernameInput, 'newuser99')

      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
      expect(uploadFileForVerification).toHaveBeenCalledWith(file, 'image/png')
      expect(capturedBody).toEqual({
        fullName: 'Updated Name',
        username: 'newuser99',
        avatarUrl: 'avatars/u1-new.png',
      })
      expect(screen.getByRole('heading', { name: 'Updated Name' })).toBeInTheDocument()
      expect(screen.getByText('@newuser99')).toBeInTheDocument()
      expect(screen.getByText(tr('user:updateProfile.updateSuccess'))).toBeInTheDocument()
    })

    it('displays translated server error when username already exists and keeps modal open', async () => {
      const user = userEvent.setup()
      mockMyProfileDeps()
      server.use(http.put(apiUrl('/users/me'), () => fail(409, 'USERNAME_EXISTED')))

      renderMyProfile()
      const dialog = await openEditProfileModal(user)

      const usernameInput = within(dialog).getByLabelText(tr('user:updateProfile.username'))
      await user.clear(usernameInput)
      await user.type(usernameInput, 'takenuser')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      expect(await within(dialog).findByText(tr('api:error.USERNAME_EXISTED'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })

  describe('update email', () => {
    const openUpdateEmailModal = async (user) => {
      await user.click(await screen.findByRole('button', { name: tr('user:options') }))
      await user.click(screen.getByRole('button', { name: trRx('user:updateEmail') }))
      return screen.getByRole('dialog')
    }

    it('validates email before sending OTP and validates required fields on submit', async () => {
      const user = userEvent.setup()
      const otpSpy = vi.fn()
      const patchSpy = vi.fn()
      mockMyProfileDeps()
      server.use(
        http.post(apiUrl('/users/me/email/otp'), () => {
          otpSpy()
          return ok(null)
        }),
        http.patch(apiUrl('/users/me/email'), () => {
          patchSpy()
          return ok(null)
        }),
      )

      renderMyProfile()
      const dialog = await openUpdateEmailModal(user)

      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.newEmail')), 'invalid-email')
      await user.click(within(dialog).getByRole('button', { name: trRx('user:updateEmailModal.sendOtp') }))

      expect(within(dialog).getByText(tr('user:updateEmailModal.errorEmailInvalid'))).toBeInTheDocument()
      expect(otpSpy).not.toHaveBeenCalled()

      await user.clear(within(dialog).getByLabelText(tr('user:updateEmailModal.newEmail')))
      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.newEmail')), 'valid@example.com')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      expect(within(dialog).getByText(tr('user:updateEmailModal.errorOtpRequired'))).toBeInTheDocument()
      expect(within(dialog).getByText(tr('user:updateEmailModal.errorPasswordRequired'))).toBeInTheDocument()
      expect(patchSpy).not.toHaveBeenCalled()
    })

    it('sends OTP and updates email successfully', async () => {
      const user = userEvent.setup()
      let otpBody
      let updateBody
      mockMyProfileDeps()
      server.use(
        http.post(apiUrl('/users/me/email/otp'), async ({ request }) => {
          otpBody = await request.json()
          return ok(null)
        }),
        http.patch(apiUrl('/users/me/email'), async ({ request }) => {
          updateBody = await request.json()
          return ok(null)
        }),
      )

      renderMyProfile()
      const dialog = await openUpdateEmailModal(user)

      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.newEmail')), '  new@example.com  ')
      await user.click(within(dialog).getByRole('button', { name: trRx('user:updateEmailModal.sendOtp') }))

      expect(await screen.findByText(tr('user:updateEmailModal.sendOtpSuccess'))).toBeInTheDocument()
      expect(otpBody).toEqual({ newEmail: 'new@example.com' })

      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.otp')), '123456')
      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.password')), 'Secret@123')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
      expect(updateBody).toEqual({
        newEmail: 'new@example.com',
        newEmailOtp: '123456',
        password: 'Secret@123',
      })
      expect(screen.getByText(tr('user:updateEmailModal.updateEmailSuccess'))).toBeInTheDocument()
    })

    it('shows translated AppError when OTP is invalid', async () => {
      const user = userEvent.setup()
      mockMyProfileDeps()
      server.use(http.patch(apiUrl('/users/me/email'), () => fail(400, 'OTP_INVALID')))

      renderMyProfile()
      const dialog = await openUpdateEmailModal(user)

      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.newEmail')), 'new@example.com')
      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.otp')), '000000')
      await user.type(within(dialog).getByLabelText(tr('user:updateEmailModal.password')), 'Secret@123')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      expect(await within(dialog).findByText(tr('api:error.OTP_INVALID'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })

  describe('set & change password', () => {
    it('sets initial password via POST /users/me/password and updates options menu', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockMyProfileDeps({ profile: buildMyProfile({ hasPassword: false }) })
      server.use(
        http.post(apiUrl('/users/me/password'), async ({ request }) => {
          capturedBody = await request.json()
          return ok(null)
        }),
      )

      renderMyProfile()
      await user.click(await screen.findByRole('button', { name: tr('user:options') }))
      expect(screen.queryByRole('button', { name: trRx('user:updateEmail') })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: trRx('user:changePassword') })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('user:setPassword') }))

      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.newPassword')), 'Strong@123')
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.confirmPassword')), 'Strong@123')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
      expect(capturedBody).toEqual({ newPassword: 'Strong@123' })
      expect(screen.getByText(tr('user:setPasswordModal.setPasswordSuccess'))).toBeInTheDocument()

      // Mở lại menu tùy chọn: hasPassword đã thành true nên hiện đổi mật khẩu & cập nhật email
      await user.click(screen.getByRole('button', { name: tr('user:options') }))
      expect(screen.getByRole('button', { name: trRx('user:changePassword') })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: trRx('user:updateEmail') })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: trRx('user:setPassword') })).not.toBeInTheDocument()
    })

    it('validates password format and confirmation mismatch client-side', async () => {
      const user = userEvent.setup()
      const apiSpy = vi.fn()
      mockMyProfileDeps({ profile: buildMyProfile({ hasPassword: true }) })
      server.use(
        http.patch(apiUrl('/users/me/password'), () => {
          apiSpy()
          return ok(null)
        }),
      )

      renderMyProfile()
      await user.click(await screen.findByRole('button', { name: tr('user:options') }))
      await user.click(screen.getByRole('button', { name: trRx('user:changePassword') }))

      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.newPassword')), 'weak')
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.confirmPassword')), 'different')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      expect(within(dialog).getByText(tr('user:setPasswordModal.oldPasswordRequired'))).toBeInTheDocument()
      expect(within(dialog).getByText(tr('user:setPasswordModal.newPasswordInvalidFormat'))).toBeInTheDocument()
      expect(within(dialog).getByText(tr('user:setPasswordModal.confirmPasswordMismatch'))).toBeInTheDocument()
      expect(apiSpy).not.toHaveBeenCalled()
    })

    it('changes password via PATCH /users/me/password and shows translated error on wrong old password', async () => {
      const user = userEvent.setup()
      let capturedBody
      let attempt = 0
      mockMyProfileDeps({ profile: buildMyProfile({ hasPassword: true }) })
      server.use(
        http.patch(apiUrl('/users/me/password'), async ({ request }) => {
          attempt += 1
          capturedBody = await request.json()
          if (attempt === 1) return fail(400, 'OLD_PASSWORD_INCORRECT')
          return ok(null)
        }),
      )

      renderMyProfile()
      await user.click(await screen.findByRole('button', { name: tr('user:options') }))
      await user.click(screen.getByRole('button', { name: trRx('user:changePassword') }))

      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.oldPassword')), 'Wrong@123')
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.newPassword')), 'NewPass@123')
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.confirmPassword')), 'NewPass@123')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      expect(await within(dialog).findByText(tr('api:error.OLD_PASSWORD_INCORRECT'))).toBeInTheDocument()

      await user.clear(within(dialog).getByLabelText(tr('user:setPasswordModal.oldPassword')))
      await user.type(within(dialog).getByLabelText(tr('user:setPasswordModal.oldPassword')), 'Current@123')
      await user.click(within(dialog).getByRole('button', { name: tr('common:saveChanges') }))

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
      expect(capturedBody).toEqual({
        oldPassword: 'Current@123',
        newPassword: 'NewPass@123',
      })
      expect(screen.getByText(tr('user:setPasswordModal.changePasswordSuccess'))).toBeInTheDocument()
    })
  })
})
