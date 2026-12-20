import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DeckListPage from '@/modules/admin/pages/DeckManagementPage/DeckListPage'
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
  uploadFileForVerification: vi.fn(() => Promise.resolve('decks/cover.png')),
}))

const TAGS = [
  { id: 1, label: 'IELTS' },
  { id: 2, label: 'Travel' },
]

const CEFR_LEVELS = [
  { id: 1, code: 'A1', label: 'A1' },
  { id: 2, code: 'B1', label: 'B1' },
]

const SYSTEM_DECK = {
  id: 101,
  title: 'Essential IELTS',
  slug: 'essential-ielts',
  description: 'Core vocabulary for IELTS',
  coverImageUrl: null,
  ownerType: 'SYSTEM',
  status: 'PUBLISHED',
  isPremium: false,
  tags: [TAGS[0]],
  cefrLevels: [CEFR_LEVELS[1]],
  topicCount: 3,
  cardCount: 60,
}

const USER_DECK = {
  id: 202,
  title: 'Spam User Deck',
  slug: 'spam-user-deck',
  description: 'User generated deck',
  coverImageUrl: null,
  ownerType: 'USER',
  status: 'PUBLISHED',
  isPremium: false,
  tags: [],
  cefrLevels: [],
  topicCount: 1,
  cardCount: 5,
}

const ORPHANED_CARD = {
  id: 501,
  term: 'orphan',
  pos: 'noun',
  translation: 'trẻ mồ côi',
  explanationVi: 'Thẻ không còn gắn với chủ đề nào',
  imageUrl: null,
  phonetics: [{ text: '/ˈɔː.fən/', audioUrl: 'https://cdn.example.com/orphan.mp3' }],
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

function mockDeckApis({ listResponse, onListRequest, tags = TAGS, cefrLevels = CEFR_LEVELS } = {}) {
  server.use(
    http.get(apiUrl('/admin/tags'), () => ok(tags)),
    http.get(apiUrl('/cefr-levels'), () => ok(cefrLevels)),
    http.get(apiUrl('/admin/decks'), ({ request }) => {
      const url = new URL(request.url)
      onListRequest?.(url.searchParams)
      if (typeof listResponse === 'function') {
        return listResponse(url.searchParams)
      }
      return ok(listResponse ?? makePage([SYSTEM_DECK]))
    }),
  )
}

function renderDeckPage(url = '/admin/decks', onNavigate = vi.fn()) {
  window.history.replaceState({}, '', url)
  return { onNavigate, ...renderPage(<DeckListPage onNavigate={onNavigate} />) }
}

describe('DeckListPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('list, filter & navigation', () => {
    it('loads system decks with catalog metadata by default', async () => {
      const calls = []
      mockDeckApis({ onListRequest: (sp) => calls.push(sp) })

      renderDeckPage()

      expect(await screen.findByText('Essential IELTS')).toBeInTheDocument()
      expect(calls[0].get('ownerType')).toBe('SYSTEM')
      expect(calls[0].get('page')).toBe('1')
      expect(calls[0].get('size')).toBe('20')
      expect(calls[0].get('sort')).toBe('createdAt,desc')
    })

    it('switches to USER decks, applies filters and syncs URL', async () => {
      const user = userEvent.setup()
      const calls = []
      mockDeckApis({
        onListRequest: (sp) => calls.push(sp),
        listResponse: (sp) =>
          sp.get('ownerType') === 'USER' ? ok(makePage([USER_DECK])) : ok(makePage([SYSTEM_DECK])),
      })

      renderDeckPage()
      await screen.findByText('Essential IELTS')

      await user.click(screen.getByRole('button', { name: tr('admin:content.decks.userOwner') }))

      expect(await screen.findByText('Spam User Deck')).toBeInTheDocument()
      expect(calls.at(-1).get('ownerType')).toBe('USER')
      expect(window.location.search).toContain('ownerType=USER')
    })

    it('debounces keyword search and sends tag/cefr array params', async () => {
      const user = userEvent.setup()
      const calls = []
      mockDeckApis({ onListRequest: (sp) => calls.push(sp) })

      renderDeckPage()
      await screen.findByText('Essential IELTS')
      const beforeCount = calls.length

      const searchInput = screen.getByPlaceholderText(tr('admin:content.decks.searchPlaceholder'))
      await user.type(searchInput, 'ielts')

      await waitFor(
        () => {
          expect(calls.length).toBeGreaterThan(beforeCount)
          expect(calls.at(-1).get('keyword')).toBe('ielts')
        },
        { timeout: 1500 },
      )
      expect(calls.slice(beforeCount).map((sp) => sp.get('keyword'))).toEqual(['ielts'])
    })

    it('navigates to deck detail page when clicking deck title', async () => {
      const user = userEvent.setup()
      mockDeckApis()
      const { onNavigate } = renderDeckPage()

      const link = await screen.findByRole('link', { name: 'Essential IELTS' })
      await user.click(link)

      expect(onNavigate).toHaveBeenCalledWith(`/admin/decks/${SYSTEM_DECK.id}`)
    })

    it('shows translated error state when loading decks fails', async () => {
      mockDeckApis({ listResponse: () => fail(500, 'INTERNAL_SERVER_ERROR') })
      renderDeckPage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
    })
  })

  describe('create & update system deck', () => {
    it('creates a new system deck with normalized payload and reloads list', async () => {
      const user = userEvent.setup()
      let capturedBody
      let listCallCount = 0
      mockDeckApis({
        onListRequest: () => {
          listCallCount += 1
        },
      })
      server.use(
        http.post(apiUrl('/admin/decks'), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...SYSTEM_DECK, id: 105, title: 'Business English' }, { status: 201 })
        }),
      )

      renderDeckPage()
      await screen.findByText('Essential IELTS')
      const beforeReload = listCallCount

      await user.click(screen.getByRole('button', { name: trRx('admin:content.decks.createSystemDeck') }))

      await user.type(
        screen.getByLabelText(new RegExp(tr('admin:content.decks.deckName'))),
        '  Business English  ',
      )
      await user.type(
        screen.getByLabelText(new RegExp(tr('admin:content.decks.deckDescription'))),
        '  Work vocab  ',
      )
      await user.click(screen.getByLabelText('B1'))
      await user.click(screen.getByLabelText('#IELTS'))
      await user.click(screen.getByRole('button', { name: trRx('admin:content.decks.createBtn') }))

      await waitFor(() => expect(listCallCount).toBeGreaterThan(beforeReload))
      expect(capturedBody).toMatchObject({
        title: 'Business English',
        description: 'Work vocab',
        isPremium: false,
        cefrLevelIds: [2],
        tagIds: [1],
      })
    })

    it('keeps create modal open and shows translated AppError on duplicate slug', async () => {
      const user = userEvent.setup()
      mockDeckApis()
      server.use(http.post(apiUrl('/admin/decks'), () => fail(409, 'DECK_SLUG_EXISTED')))

      renderDeckPage()
      await screen.findByText('Essential IELTS')

      await user.click(screen.getByRole('button', { name: trRx('admin:content.decks.createSystemDeck') }))
      await user.type(
        screen.getByLabelText(new RegExp(tr('admin:content.decks.deckName'))),
        'Duplicate Deck',
      )
      await user.click(screen.getByRole('button', { name: trRx('admin:content.decks.createBtn') }))

      expect(await screen.findByText(tr('api:error.DECK_SLUG_EXISTED'))).toBeInTheDocument()
      expect(screen.getByLabelText(new RegExp(tr('admin:content.decks.deckName')))).toBeInTheDocument()
    })

    it('updates deck status via quick status modal', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockDeckApis()
      server.use(
        http.patch(apiUrl(`/admin/decks/${SYSTEM_DECK.id}/status`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...SYSTEM_DECK, status: 'ARCHIVED' })
        }),
      )

      renderDeckPage()
      await screen.findByText('Essential IELTS')

      await user.click(
        screen.getByRole('button', {
          name: `${tr('admin:content.decks.changeStatusBtn')} ${SYSTEM_DECK.title}`,
        }),
      )
      await user.selectOptions(screen.getByLabelText(tr('admin:content.decks.statusFilter')), 'ARCHIVED')
      await user.click(screen.getByRole('button', { name: tr('admin:content.decks.saveBtn') }))

      await waitFor(() => expect(capturedBody).toEqual({ status: 'ARCHIVED' }))
    })
  })

  describe('delete user deck', () => {
    it('hard deletes a user deck with required violation reason', async () => {
      const user = userEvent.setup()
      let deletedReason = null
      mockDeckApis({
        listResponse: (sp) =>
          sp.get('ownerType') === 'USER' ? ok(makePage([USER_DECK])) : ok(makePage([SYSTEM_DECK])),
      })
      server.use(
        http.delete(apiUrl(`/admin/decks/${USER_DECK.id}`), ({ request }) => {
          deletedReason = new URL(request.url).searchParams.get('reason')
          return ok(null)
        }),
      )

      renderDeckPage('/admin/decks?ownerType=USER')
      await screen.findByText('Spam User Deck')

      await user.click(
        screen.getByRole('button', {
          name: `${tr('admin:content.decks.deleteUserDeckBtn')} ${USER_DECK.title}`,
        }),
      )

      const confirmBtn = screen.getByRole('button', { name: tr('admin:content.decks.confirmDeleteBtn') })
      expect(confirmBtn).toBeDisabled()

      await user.type(
        screen.getByLabelText(trRx('admin:content.decks.reasonPlaceholder')),
        'Copyright infringement',
      )
      expect(confirmBtn).toBeEnabled()
      await user.click(confirmBtn)

      await waitFor(() => expect(deletedReason).toBe('Copyright infringement'))
    })
  })

  describe('orphaned cards tab', () => {
    it('loads orphaned card stats and executes cleanup with confirmation modal', async () => {
      const user = userEvent.setup()
      let cleaned = false
      mockDeckApis()
      server.use(
        http.get(apiUrl('/admin/orphaned-cards/stats'), () =>
          ok({
            totalOrphanedCards: cleaned ? 1 : 3,
            safeToDeleteCards: cleaned ? 0 : 2,
            retainedInStudyCards: 1,
          }),
        ),
        http.get(apiUrl('/admin/orphaned-cards'), () => ok(makePage([ORPHANED_CARD]))),
        http.post(apiUrl('/admin/orphaned-cards/cleanup'), () => {
          cleaned = true
          return ok({ scannedCount: 3, deletedCardCount: 2, deletedFileCount: 1 })
        }),
      )

      renderDeckPage()
      await user.click(screen.getByRole('tab', { name: trRx('admin:content.decks.tabs.orphanedCards') }))

      expect(await screen.findByText('orphan')).toBeInTheDocument()
      expect(window.location.search).toContain('tab=orphanedCards')

      await user.click(screen.getByRole('button', { name: trRx('admin:content.orphanedCards.cleanupBtn') }))
      const dialog = await screen.findByRole('dialog')
      await user.click(
        within(dialog).getByRole('button', {
          name: tr('admin:content.orphanedCards.confirmCleanupBtn', { count: 2 }),
        }),
      )

      expect(await screen.findByText(tr('admin:content.orphanedCards.cleanupSuccessTitle'))).toBeInTheDocument()
      expect(cleaned).toBe(true)
    })
  })
})
