import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, fireEvent, act, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Header from '@/components/Header/Header'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useNotification } from '@/modules/notification/context/NotificationContext'
import { MOCK_AUTH_CONTEXT_DEFAULT, MOCK_NOTIFICATION_CONTEXT_DEFAULT, MOCK_USER } from '../../utils/mockData'
import { tr } from '../../utils/i18n'

vi.mock('@/context/AuthContext')
vi.mock('@/context/ThemeContext')
vi.mock('@/modules/notification/context/NotificationContext')

const ACTIVE_NAV = 'header__nav-link--active'
const getDesktopNav = () => document.querySelector('.header__nav')
const getMobileNav = () => document.querySelector('.header__mobile-nav')
const getHeaderButton = (selector) => document.querySelector(selector)

describe('Header', () => {
  const mockLogout = vi.fn()
  const mockToggleTheme = vi.fn()
  const mockNavigate = vi.fn()
  const mockLoadInitialNotifications = vi.fn()

  const mockAuth = (overrides = {}) =>
    useAuth.mockReturnValue({ ...MOCK_AUTH_CONTEXT_DEFAULT, logout: mockLogout, ...overrides })

  const mockTheme = (isDark = false) =>
    useTheme.mockReturnValue({ isDark, toggleTheme: mockToggleTheme })

  const mockNotification = (overrides = {}) =>
    useNotification.mockReturnValue({
      ...MOCK_NOTIFICATION_CONTEXT_DEFAULT,
      loadInitialNotifications: mockLoadInitialNotifications,
      ...overrides,
  })

  beforeEach(() => {
    mockLogout.mockResolvedValue(undefined)
    mockAuth()
    mockTheme()
    mockNotification()
  })

  // ─────────────────────────────────────────────────────────────
  // Original tests: preserved as-is
  // ─────────────────────────────────────────────────────────────
  it('language switch: toggles vi <-> en, updates UI text, <html lang> and persisted choice', async () => {
    const user = userEvent.setup()
    render(<Header onNavigate={vi.fn()} currentPath="/" />)
    const switchBtn = getHeaderButton('.header__lang-btn')

    expect(switchBtn).toHaveTextContent('VI')
    expect(screen.getAllByText(tr('nav:features')).length).toBeGreaterThan(0)

    await user.click(switchBtn)

    expect(switchBtn).toHaveTextContent('EN')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('elingo_lng')).toBe('en')
    expect(screen.getAllByText(tr('nav:features')).length).toBeGreaterThan(0) // tr() lúc này trả bản en

    await user.click(switchBtn)
    expect(switchBtn).toHaveTextContent('VI')
    expect(document.documentElement.lang).toBe('vi')
  })

  // ─────────────────────────────────────────────────────────────
  // Chung: brand, theme toggle, class theo path
  // ─────────────────────────────────────────────────────────────
  describe('Brand, theme toggle, and classes', () => {
    it('navigates to "/" when clicking brand', async () => {
      const user = userEvent.setup()
      render(<Header onNavigate={mockNavigate} currentPath="/login" />)

      await user.click(screen.getByRole('link', { name: 'Elingo' }))
      expect(mockNavigate).toHaveBeenCalledWith('/')
    })

    it('light theme: displays "dark_mode" icon and calls toggleTheme on click', async () => {
      const user = userEvent.setup()
      render(<Header onNavigate={mockNavigate} currentPath="/" />)

      const btn = screen.getByText('dark_mode').closest('button')
      expect(btn).toHaveTextContent('dark_mode')

      await user.click(btn)
      expect(mockToggleTheme).toHaveBeenCalledTimes(1)
    })

    it('dark theme: displays "light_mode" icon', () => {
      mockTheme(true)
      render(<Header onNavigate={mockNavigate} currentPath="/" />)

      expect(screen.getByText('light_mode').closest('button')).toHaveTextContent('light_mode')
    })

    it('adds header--auth class when not on home page', () => {
      const { container, rerender } = render(<Header onNavigate={mockNavigate} currentPath="/" />)
      expect(container.querySelector('header')).not.toHaveClass('header--auth')

      rerender(<Header onNavigate={mockNavigate} currentPath="/login" />)
      expect(container.querySelector('header')).toHaveClass('header--auth')
    })
  })

  // ─────────────────────────────────────────────────────────────
  // Chưa đăng nhập
  // ─────────────────────────────────────────────────────────────
  describe('Logged out', () => {
    it('shows login/signup buttons and hamburger on non-landing pages, hides bell and user menu', () => {
      render(<Header onNavigate={mockNavigate} currentPath="/login" />)

      expect(screen.getByRole('button', { name: tr('nav:login') })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: tr('nav:signup') })).toBeInTheDocument()
      expect(getHeaderButton('.header__hamburger')).toBeInTheDocument()
      expect(getHeaderButton('.header__avatar')).not.toBeInTheDocument()
    })

    it('calls onNavigate with correct path when clicking login or signup', async () => {
      const user = userEvent.setup()
      render(<Header onNavigate={mockNavigate} currentPath="/" />)

      await user.click(screen.getByRole('button', { name: tr('nav:login') }))
      expect(mockNavigate).toHaveBeenCalledWith('/login')

      await user.click(screen.getByRole('button', { name: tr('nav:signup') }))
      expect(mockNavigate).toHaveBeenCalledWith('/signup')
    })

    it('marks login/signup button as active based on currentPath', () => {
      const { rerender } = render(<Header onNavigate={mockNavigate} currentPath="/login" />)
      expect(screen.getByRole('button', { name: tr('nav:login') })).toHaveClass('btn-primary', 'header__auth-button--active')
      expect(screen.getByRole('button', { name: tr('nav:signup') })).toHaveClass('btn-secondary')

      rerender(<Header onNavigate={mockNavigate} currentPath="/signup" />)
      expect(screen.getByRole('button', { name: tr('nav:signup') })).toHaveClass('btn-primary', 'header__auth-button--active')
      expect(screen.getByRole('button', { name: tr('nav:login') })).toHaveClass('btn-secondary')
    })

    it('displays full nav links when logged out on auth page (/login)', () => {
      render(<Header onNavigate={mockNavigate} currentPath="/login" />)

      const nav = getDesktopNav()
      expect(within(nav).getByRole('link', { name: tr('nav:home') })).toBeInTheDocument()
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:learning')) })).toBeInTheDocument()
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:features')) })).toBeInTheDocument()
    })

    it('does not attach scroll listener when not on home page', () => {
      const addSpy = vi.spyOn(window, 'addEventListener')
      render(<Header onNavigate={mockNavigate} currentPath="/login" />)

      expect(addSpy.mock.calls.some(([type]) => type === 'scroll')).toBe(false)
      addSpy.mockRestore()
    })

    it('does not crash when onNavigate prop is omitted', async () => {
      const user = userEvent.setup()
      render(<Header currentPath="/" />)

      await user.click(screen.getByRole('button', { name: tr('nav:login') }))
      await user.click(screen.getByRole('link', { name: 'Elingo' }))
      // không có expect lỗi => không throw
      expect(screen.getByRole('button', { name: tr('nav:login') })).toBeInTheDocument()
    })

    it('keeps nav synced on home page "/" when logged out and navigates to "/" on home link click', async () => {
      const user = userEvent.setup()
      render(<Header onNavigate={mockNavigate} currentPath="/" />)

      const nav = getDesktopNav()
      const homeLink = within(nav).getByRole('link', { name: tr('nav:home') })
      expect(homeLink).toBeInTheDocument()
      expect(homeLink).toHaveClass(ACTIVE_NAV)

      await user.click(homeLink)
      expect(mockNavigate).toHaveBeenCalledWith('/')
    })
  })

  // ─────────────────────────────────────────────────────────────
  // Đã đăng nhập
  // ─────────────────────────────────────────────────────────────
  describe('Logged in', () => {
    beforeEach(() => {
      mockAuth({ user: MOCK_USER })
    })

    it('shows 5 main nav items, notification bell, user menu; hides login/signup', () => {
      render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

      const nav = getDesktopNav()
      expect(within(nav).getByRole('link', { name: tr('nav:home') })).toBeInTheDocument()
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:features')) })).toBeInTheDocument()
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:learning')) })).toBeInTheDocument()
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:community')) })).toBeInTheDocument()
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:pricing')) })).toBeInTheDocument()
      expect(getHeaderButton('.header__right .btn-icon:nth-of-type(3)')).toBeInTheDocument()
      expect(getHeaderButton('.header__avatar')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: tr('nav:login') })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: tr('nav:signup') })).not.toBeInTheDocument()
    })

    it('opens dropdown nav menu on hover/click and calls onNavigate with sub-item path on click', async () => {
      const user = userEvent.setup()
      render(<Header onNavigate={mockNavigate} currentPath="/dashboard" />)

      const nav = getDesktopNav()
      const featuresBtn = within(nav).getByRole('button', { name: new RegExp(tr('nav:features')) })
      const navItem = featuresBtn.closest('.header__nav-item')
      fireEvent.mouseEnter(navItem)

      const speakingLink = await screen.findByRole('link', { name: new RegExp(tr('nav:speakingRoom')) })
      expect(speakingLink).toBeInTheDocument()
      await user.click(speakingLink)

      expect(mockNavigate).toHaveBeenCalledWith('/speaking')
    })

    it('matches active link to dropdown sub-item path and activates parent button', () => {
      const { rerender } = render(<Header onNavigate={mockNavigate} currentPath="/lessons" />)
      const nav = getDesktopNav()

      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:learning')) })).toHaveClass(ACTIVE_NAV)
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:features')) })).not.toHaveClass(ACTIVE_NAV)

      rerender(<Header onNavigate={mockNavigate} currentPath="/decks" />)
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:learning')) })).toHaveClass(ACTIVE_NAV)

      rerender(<Header onNavigate={mockNavigate} currentPath="/dashboard" />)
      expect(within(nav).getByRole('link', { name: tr('nav:home') })).toHaveClass(ACTIVE_NAV)
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:learning')) })).not.toHaveClass(ACTIVE_NAV)

      // Nested route check: /community/my-posts should only activate "My posts", not "Feed" (/community)
      rerender(<Header onNavigate={mockNavigate} currentPath="/community/my-posts" />)
      expect(within(nav).getByRole('button', { name: new RegExp(tr('nav:community')) })).toHaveClass(ACTIVE_NAV)
      const communityBtn = within(nav).getByRole('button', { name: new RegExp(tr('nav:community')) })
      const communityNavItem = communityBtn.closest('.header__nav-item')
      fireEvent.mouseEnter(communityNavItem)

      const myPostsLink = screen.getByRole('link', { name: new RegExp(tr('nav:myPosts')) })
      const feedLink = screen.getByRole('link', { name: new RegExp(tr('nav:feed')) })
      expect(myPostsLink).toHaveClass('header__dropdown-item--active')
      expect(feedLink).not.toHaveClass('header__dropdown-item--active')
    })

    it('toggles notification panel when clicking notification bell', async () => {
      const user = userEvent.setup()
      render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

      const bellBtn = screen.getByText('notifications').closest('button')
      expect(document.querySelector('.notification-panel')).not.toBeInTheDocument()

      await user.click(bellBtn)
      expect(document.querySelector('.notification-panel')).toBeInTheDocument()

      await user.click(bellBtn)
      expect(document.querySelector('.notification-panel')).not.toBeInTheDocument()
    })

    it('does not attach scroll listener when logged in (even on "/")', () => {
      const addSpy = vi.spyOn(window, 'addEventListener')
      render(<Header onNavigate={mockNavigate} currentPath="/" />)

      expect(addSpy.mock.calls.some(([type]) => type === 'scroll')).toBe(false)
      addSpy.mockRestore()
    })

    describe('User dropdown', () => {
      const openDropdown = async (user) => {
        const trigger = getHeaderButton('.header__avatar')
        await user.click(trigger)
        return trigger
      }

      it('opens/closes user dropdown when clicking avatar', async () => {
        const user = userEvent.setup()
        render(<Header onNavigate={mockNavigate} currentPath="/learning" />)
        const trigger = getHeaderButton('.header__avatar')

        expect(screen.queryByText(MOCK_USER.email)).not.toBeInTheDocument()

        await user.click(trigger)
        expect(screen.getByText(MOCK_USER.fullName)).toBeInTheDocument()
        expect(screen.getByText(MOCK_USER.email)).toBeInTheDocument()

        await user.click(trigger)
        expect(screen.queryByText(MOCK_USER.email)).not.toBeInTheDocument()
      })

      it('displays email as fallback when user has no fullName', async () => {
        mockAuth({ user: { ...MOCK_USER, fullName: undefined } })
        const user = userEvent.setup()
        render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

        await openDropdown(user)
        // email xuất hiện 2 lần: dòng tên (fallback) + dòng email
        expect(screen.getAllByText(MOCK_USER.email)).toHaveLength(2)
      })

      it.each([
        ['profile', '/profile'],
        ['gamification', '/gamification'],
        ['premium', '/premium'],
      ])('clicking "%s" navigates to %s and closes dropdown', async (key, path) => {
        const user = userEvent.setup()
        render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

        await openDropdown(user)
        await user.click(screen.getByText(tr(`nav:${key}`)))

        expect(mockNavigate).toHaveBeenCalledWith(path)
        expect(screen.queryByText(MOCK_USER.email)).not.toBeInTheDocument()
      })

      it('closes dropdown when clicking outside and keeps it open when clicking inside', async () => {
        const user = userEvent.setup()
        render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

        await openDropdown(user)

        fireEvent.mouseDown(screen.getByText(MOCK_USER.email)) // bên trong
        expect(screen.getByText(MOCK_USER.email)).toBeInTheDocument()

        fireEvent.mouseDown(document.body) // bên ngoài
        expect(screen.queryByText(MOCK_USER.email)).not.toBeInTheDocument()
      })

      it('logout from dropdown: closes menu, calls logout, and navigates to /login', async () => {
        const user = userEvent.setup()
        render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

        await openDropdown(user)
        await user.click(screen.getByText(tr('nav:logout')))

        await waitFor(() => {
          expect(mockLogout).toHaveBeenCalledTimes(1)
          expect(mockNavigate).toHaveBeenCalledWith('/login')
        })
        expect(screen.queryByText(MOCK_USER.email)).not.toBeInTheDocument()
      })
    })

    it('logout via header icon button: calls logout and navigates to /login', async () => {
      const user = userEvent.setup()
      render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

      await user.click(getHeaderButton('.header__logout-button'))

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1)
        expect(mockNavigate).toHaveBeenCalledWith('/login')
      })
    })

    it('runs logout normally when onNavigate is omitted', async () => {
      const user = userEvent.setup()
      render(<Header currentPath="/learning" />)

      await user.click(getHeaderButton('.header__logout-button'))

      await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1))
      await user.click(screen.getByText('notifications').closest('button')) // handleNav khi không có onNavigate
      expect(mockNavigate).not.toHaveBeenCalled()
    })

    describe('Mobile menu', () => {
      it('hamburger opens and closes mobile menu on second click', async () => {
        const user = userEvent.setup()
        render(<Header onNavigate={mockNavigate} currentPath="/learning" />)

        expect(getMobileNav()).not.toBeInTheDocument()

        const openBtn = getHeaderButton('.header__hamburger')
        await user.click(openBtn)

        const closeBtn = getHeaderButton('.header__hamburger')
        expect(getMobileNav()).toBeInTheDocument()

        await user.click(closeBtn)
        expect(getMobileNav()).not.toBeInTheDocument()
      })

      it('mobile nav renders items and dropdown groups, marks active, and navigates + closes menu on click', async () => {
        const user = userEvent.setup()
        render(<Header onNavigate={mockNavigate} currentPath="/lessons" />)

        await user.click(getHeaderButton('.header__hamburger'))
        const mobileNav = getMobileNav()

        expect(within(mobileNav).getByRole('link', { name: tr('nav:home') })).toBeInTheDocument()
        expect(within(mobileNav).getByRole('button', { name: new RegExp(tr('nav:learning')) })).toHaveClass('header__mobile-nav-link--active')

        // Click home link -> navigates to /dashboard and closes menu
        await user.click(within(mobileNav).getByRole('link', { name: tr('nav:home') }))

        expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
        expect(getMobileNav()).not.toBeInTheDocument()
      })

      it('automatically closes mobile menu when currentPath changes', async () => {
        const user = userEvent.setup()
        const { rerender } = render(<Header onNavigate={mockNavigate} currentPath="/lessons" />)

        await user.click(getHeaderButton('.header__hamburger'))
        expect(getMobileNav()).toBeInTheDocument()

        rerender(<Header onNavigate={mockNavigate} currentPath="/battle" />)
        expect(getMobileNav()).not.toBeInTheDocument()
      })
    })
  })

  describe('My flashcards item in Learning dropdown', () => {
    it('does not display when logged out', () => {
      render(<Header onNavigate={mockNavigate} currentPath="/" />)

      const desktopNav = getDesktopNav()
      const learningBtn = within(desktopNav).getByRole('button', { name: new RegExp(tr('nav:learning')) })
      fireEvent.mouseEnter(learningBtn.closest('.header__nav-item'))

      expect(within(desktopNav).queryByRole('link', { name: new RegExp(tr('nav:myFlashcards')) })).not.toBeInTheDocument()
    })

    it('does not display when user has ADMIN role', () => {
      mockAuth({ user: { ...MOCK_USER, role: 'ADMIN' } })
      render(<Header onNavigate={mockNavigate} currentPath="/" />)

      const desktopNav = getDesktopNav()
      const learningBtn = within(desktopNav).getByRole('button', { name: new RegExp(tr('nav:learning')) })
      fireEvent.mouseEnter(learningBtn.closest('.header__nav-item'))

      expect(within(desktopNav).queryByRole('link', { name: new RegExp(tr('nav:myFlashcards')) })).not.toBeInTheDocument()
    })

    it('displays when user has USER role, navigates to /flashcards, and marks active', async () => {
      const user = userEvent.setup()
      mockAuth({ user: MOCK_USER })
      render(<Header onNavigate={mockNavigate} currentPath="/flashcards" />)

      const desktopNav = getDesktopNav()
      const learningBtn = within(desktopNav).getByRole('button', { name: new RegExp(tr('nav:learning')) })
      expect(learningBtn).toHaveClass('header__nav-link--active')

      fireEvent.mouseEnter(learningBtn.closest('.header__nav-item'))

      const myFlashcardsLink = within(desktopNav).getByRole('link', {
        name: new RegExp(tr('nav:myFlashcards')),
      })
      expect(myFlashcardsLink).toHaveClass('header__dropdown-item--active')

      await user.click(myFlashcardsLink)
      expect(mockNavigate).toHaveBeenCalledWith('/flashcards')
    })
  })
})
