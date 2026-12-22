import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderApp, loginAs } from '../../utils/integrationUtils'
import { tr, trRx } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const STARRED_CARD = {
  id: 11,
  term: 'serendipity',
  meaningVi: 'sự tình cờ may mắn',
  state: { starred: true, hidden: false },
}

const HIDDEN_CARD = {
  id: 22,
  term: 'ephemeral',
  meaningVi: 'phù du, ngắn ngủi',
  state: { starred: false, hidden: true },
}

const buildPage = (content, { page = 1, totalPages = 1 } = {}) => ({
  content,
  page,
  size: 20,
  totalElements: content.length,
  totalPages,
  isLast: page >= totalPages,
})

function mockFlashcardListApis({
  starred = [STARRED_CARD],
  hidden = [HIDDEN_CARD],
  onStarredRequest,
  onHiddenRequest,
} = {}) {
  server.use(
    http.get(apiUrl('/flashcards/stars'), ({ request }) => {
      onStarredRequest?.(new URL(request.url).searchParams)
      return ok(buildPage(starred))
    }),
    http.get(apiUrl('/flashcards/hidden'), ({ request }) => {
      onHiddenRequest?.(new URL(request.url).searchParams)
      return ok(buildPage(hidden))
    }),
  )
}

const renderFlashcardList = (url = '/flashcards') => {
  renderApp(url)
}

describe('FlashcardListPage (integration)', () => {
  beforeEach(() => {
    loginAs()
  })

  it('loads starred flashcards by default and syncs tab & debounced search to URL', async () => {
    const user = userEvent.setup()
    const onStarredRequest = vi.fn()
    const onHiddenRequest = vi.fn()
    mockFlashcardListApis({ onStarredRequest, onHiddenRequest })

    renderFlashcardList()

    expect(await screen.findByText('serendipity')).toBeInTheDocument()
    expect(onStarredRequest.mock.calls[0][0].get('page')).toBe('1')
    expect(onStarredRequest.mock.calls[0][0].has('keyword')).toBe(false)

    await user.type(screen.getByPlaceholderText(tr('learning:flashcardList.searchPlaceholder')), 'seren')
    await waitFor(() => expect(onStarredRequest.mock.calls.at(-1)[0].get('keyword')).toBe('seren'), {
      timeout: 2000,
    })
    expect(window.location.search).toBe('?q=seren')

    await user.click(screen.getByRole('button', { name: trRx('learning:flashcardList.tabs.hidden') }))
    expect(await screen.findByText('ephemeral')).toBeInTheDocument()
    expect(window.location.search).toBe('?tab=hidden')
  })

  it('unstars a card via PUT /flashcards/stars and refreshes list', async () => {
    const user = userEvent.setup()
    let starBody
    let cards = [STARRED_CARD]
    mockFlashcardListApis()
    server.use(
      http.get(apiUrl('/flashcards/stars'), () => ok(buildPage(cards))),
      http.put(apiUrl('/flashcards/stars'), async ({ request }) => {
        starBody = await request.json()
        cards = []
        return ok(null)
      }),
    )

    renderFlashcardList()
    expect(await screen.findByText('serendipity')).toBeInTheDocument()

    await user.click(screen.getByTitle(tr('learning:flashcard.actions.unstar')))

    expect(await screen.findByText(tr('learning:flashcardList.unstarSuccess'))).toBeInTheDocument()
    expect(starBody).toEqual({ cardId: STARRED_CARD.id, starred: false })
    expect(await screen.findByText(tr('learning:flashcardList.emptyStarredTitle'))).toBeInTheDocument()
  })

  it('unhides a card from hidden tab via PUT /flashcards/hidden', async () => {
    const user = userEvent.setup()
    let hideBody
    let hiddenCards = [HIDDEN_CARD]
    mockFlashcardListApis()
    server.use(
      http.get(apiUrl('/flashcards/hidden'), () => ok(buildPage(hiddenCards))),
      http.put(apiUrl('/flashcards/hidden'), async ({ request }) => {
        hideBody = await request.json()
        hiddenCards = []
        return ok(null)
      }),
    )

    renderFlashcardList('/flashcards?tab=hidden')
    expect(await screen.findByText('ephemeral')).toBeInTheDocument()

    await user.click(screen.getByTitle(tr('learning:flashcard.actions.unhide')))

    expect(await screen.findByText(tr('learning:flashcardList.unhideSuccess'))).toBeInTheDocument()
    expect(hideBody).toEqual({ cardId: HIDDEN_CARD.id, hidden: false })
    expect(await screen.findByText(tr('learning:flashcardList.emptyHiddenTitle'))).toBeInTheDocument()
  })

  it('shows translated error state on 500 and recovers on retry', async () => {
    const user = userEvent.setup()
    let shouldFail = true
    server.use(
      http.get(apiUrl('/flashcards/stars'), () =>
        shouldFail ? fail(500, 'INTERNAL_SERVER_ERROR') : ok(buildPage([STARRED_CARD])),
      ),
    )

    renderFlashcardList()

    expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
    shouldFail = false
    await user.click(screen.getByRole('button', { name: trRx('common:retry') }))

    expect(await screen.findByText('serendipity')).toBeInTheDocument()
  })
})
