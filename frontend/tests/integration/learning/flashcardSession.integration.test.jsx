import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FlashcardReviewPage from '@/modules/learning/flashcard/pages/FlashcardReviewPage'
import FlashcardStudyPage from '@/modules/learning/flashcard/pages/FlashcardStudyPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, renderPage, loginAs } from '../../utils/integrationUtils'
import { tr, trRx } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const CARD_1 = {
  id: 101,
  term: 'resilient',
  meaningVi: 'kiên cường',
  state: { starred: false, hidden: false, learned: false },
}

const TOPIC_1 = {
  id: 10,
  name: 'Adjectives',
  cardCount: 2,
  learnedCardCount: 1,
}

describe('Flashcard study & review sessions (integration)', () => {
  beforeEach(() => {
    loginAs()
  })

  describe('FlashcardReviewPage (/review)', () => {
    it('loads due cards, submits SRS review and shows completion state', async () => {
      const user = userEvent.setup()
      let srsBody
      server.use(
        http.get(apiUrl('/flashcards/due'), () => ok([CARD_1])),
        http.post(apiUrl('/flashcards/101/srs'), async ({ request }) => {
          srsBody = await request.json()
          return ok(null)
        }),
      )

      renderPage(<FlashcardReviewPage onNavigate={vi.fn()} />)

      expect(await screen.findByRole('heading', { level: 2, name: 'resilient' })).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: trRx('learning:flashcard.ratings.easy') }))

      await waitFor(() => expect(srsBody).toEqual({ grade: 3 }))
      expect(await screen.findByText(tr('learning:flashcard.reviewCompleted'))).toBeInTheDocument()
    })

    it('toggles star and marks card learned', async () => {
      const user = userEvent.setup()
      let starBody
      let hideBody
      server.use(
        http.get(apiUrl('/flashcards/due'), () => ok([CARD_1])),
        http.put(apiUrl('/flashcards/stars'), async ({ request }) => {
          starBody = await request.json()
          return ok(null)
        }),
        http.put(apiUrl('/flashcards/hidden'), async ({ request }) => {
          hideBody = await request.json()
          return ok(null)
        }),
      )

      renderPage(<FlashcardReviewPage onNavigate={vi.fn()} />)
      expect(await screen.findByRole('heading', { level: 2, name: 'resilient' })).toBeInTheDocument()

      await user.click(screen.getByTitle(tr('learning:flashcard.actions.star')))
      await waitFor(() => expect(starBody).toEqual({ cardId: 101, starred: true }))

      await user.click(screen.getByTitle(tr('learning:flashcard.actions.markLearned')))
      await waitFor(() => expect(hideBody).toEqual({ cardId: 101, hidden: true }))
      expect(await screen.findByText(tr('learning:flashcard.reviewCompleted'))).toBeInTheDocument()
    })
  })

  describe('FlashcardStudyPage (/decks/:slug)', () => {
    it('loads deck topics & unlearned cards, submits SRS rating and completes topic', async () => {
      const user = userEvent.setup()
      let srsBody
      server.use(
        http.get(apiUrl('/decks/slug/core-words/topics'), () => ok([TOPIC_1])),
        http.get(apiUrl('/topics/10/cards'), () => ok([CARD_1])),
        http.post(apiUrl('/flashcards/101/srs'), async ({ request }) => {
          srsBody = await request.json()
          return ok(null)
        }),
      )

      renderPage(<FlashcardStudyPage deckSlug="core-words" onNavigate={vi.fn()} />)

      expect(await screen.findByRole('heading', { level: 2, name: 'resilient' })).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: trRx('learning:flashcard.ratings.easy') }))

      await waitFor(() => expect(srsBody).toEqual({ grade: 3 }))
      expect(await screen.findByText(tr('learning:flashcard.studyCompleted'))).toBeInTheDocument()
    })
  })
})
