import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DeckListPage from '@/modules/vocabulary/pages/DeckListPage/DeckListPage';
import { useAuth } from '@/context/AuthContext';
import {
  getDecksApi,
  getUserDecksApi,
  createUserDeckApi,
  updateUserDeckApi,
  publishUserDeckApi,
  deleteUserDeckApi,
  getTagsApi,
  getCefrLevelsApi,
} from '@/modules/vocabulary/vocabularyApi';
import {
  MOCK_AUTH_CONTEXT_DEFAULT,
  MOCK_AUTH_CONTEXT_LOGGED_IN,
  MOCK_DECK,
  MOCK_PUBLISHED_DECK,
} from '../../utils/mockData';
import { tr } from '../../utils/i18n';

vi.mock('@/context/AuthContext');
vi.mock('@/modules/vocabulary/vocabularyApi', () => ({
  getDecksApi: vi.fn(),
  getUserDecksApi: vi.fn(),
  createUserDeckApi: vi.fn(),
  updateUserDeckApi: vi.fn(),
  publishUserDeckApi: vi.fn(),
  deleteUserDeckApi: vi.fn(),
  getTagsApi: vi.fn(),
  getCefrLevelsApi: vi.fn(),
}));

describe('DeckListPage (unit)', () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, '', '/decks');
    useAuth.mockReturnValue(MOCK_AUTH_CONTEXT_DEFAULT);
    getTagsApi.mockResolvedValue({ success: true, data: [{ id: 't1', label: 'Du lịch' }] });
    getCefrLevelsApi.mockResolvedValue({ success: true, data: [{ id: 'a1', label: 'A1' }] });
    getDecksApi.mockResolvedValue({ success: true, data: { content: [MOCK_DECK], totalPages: 1 } });
    getUserDecksApi.mockResolvedValue({ success: true, data: { content: [], totalPages: 1 } });
  });

  describe('Initial render & tabs', () => {
    it('hides my-decks tab when user is null and calls getDecksApi with ownerType=SYSTEM', async () => {
      render(<DeckListPage onNavigate={mockNavigate} />);

      expect(screen.getByText(tr('learning:userDeck.tabs.systemDecks'))).toBeInTheDocument();
      expect(screen.getByText(tr('learning:userDeck.tabs.explore'))).toBeInTheDocument();
      expect(screen.queryByText(tr('learning:userDeck.tabs.myDecks'))).not.toBeInTheDocument();

      expect(await screen.findByText(MOCK_DECK.title)).toBeInTheDocument();
      expect(getDecksApi).toHaveBeenCalledWith(
        expect.objectContaining({ ownerType: 'SYSTEM', page: 1, limit: 9 })
      );
    });

    it('renders EmptyState when getDecksApi returns empty content', async () => {
      getDecksApi.mockResolvedValue({ success: true, data: { content: [], totalPages: 1 } });
      render(<DeckListPage onNavigate={mockNavigate} />);

      expect(await screen.findByText(tr('learning:deckList.emptyTitle'))).toBeInTheDocument();
    });

    it('renders error EmptyState when getDecksApi fails and retries on click', async () => {
      const user = userEvent.setup();
      getDecksApi
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({ success: true, data: { content: [MOCK_DECK], totalPages: 1 } });

      render(<DeckListPage onNavigate={mockNavigate} />);
      expect(await screen.findByText(tr('common:loadError'))).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: tr('common:retry') }));
      expect(await screen.findByText(MOCK_DECK.title)).toBeInTheDocument();
    });
  });

  describe('Authenticated my-decks CRUD', () => {
    beforeEach(() => {
      useAuth.mockReturnValue(MOCK_AUTH_CONTEXT_LOGGED_IN);
      getUserDecksApi.mockResolvedValue({
        success: true,
        data: { content: [MOCK_DECK], totalPages: 1 },
      });
    });

    it('calls getUserDecksApi when switching to my-decks tab', async () => {
      const user = userEvent.setup();
      render(<DeckListPage onNavigate={mockNavigate} />);

      await user.click(screen.getByText(tr('learning:userDeck.tabs.myDecks')));
      expect(await screen.findByText(MOCK_DECK.title)).toBeInTheDocument();
      expect(getUserDecksApi).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'ALL', page: 1, limit: 9 })
      );
    });

    it('calls createUserDeckApi and shows success toast on create submit', async () => {
      const user = userEvent.setup();
      createUserDeckApi.mockResolvedValue({ success: true, data: { id: 'new-1' } });

      render(<DeckListPage onNavigate={mockNavigate} />);
      await user.click(screen.getByText(tr('learning:userDeck.tabs.myDecks')));
      await screen.findByText(MOCK_DECK.title);

      await user.click(
        screen.getByRole('button', { name: new RegExp(tr('learning:userDeck.createBtn')) })
      );
      await user.type(screen.getByLabelText(tr('learning:userDeck.form.titleLabel')), 'New Deck');
      await user.click(
        screen.getByRole('button', { name: new RegExp(tr('learning:userDeck.form.createDeck')) })
      );

      await waitFor(() => {
        expect(createUserDeckApi).toHaveBeenCalledWith({ title: 'New Deck', description: '' });
      });
      expect(await screen.findByText(tr('learning:userDeck.createSuccess'))).toBeInTheDocument();
    });

    it('calls publishUserDeckApi, updateUserDeckApi, and deleteUserDeckApi from deck options', async () => {
      const user = userEvent.setup();
      publishUserDeckApi.mockResolvedValue({ success: true });
      updateUserDeckApi.mockResolvedValue({ success: true });
      deleteUserDeckApi.mockResolvedValue({ success: true });

      const { container } = render(<DeckListPage onNavigate={mockNavigate} />);
      await user.click(screen.getByText(tr('learning:userDeck.tabs.myDecks')));
      await screen.findByText(MOCK_DECK.title);

      await user.click(container.querySelector('.user-deck-card__options-btn'));
      await user.click(screen.getByText(tr('learning:userDeck.publishDeck')));
      expect(publishUserDeckApi).toHaveBeenCalledWith(MOCK_DECK.id, true);

      await user.click(container.querySelector('.user-deck-card__options-btn'));
      await user.click(screen.getByText(tr('learning:userDeck.editDeck')));
      await user.click(screen.getByRole('button', { name: new RegExp(tr('common:saveChanges')) }));
      expect(updateUserDeckApi).toHaveBeenCalledWith(MOCK_DECK.id, {
        title: MOCK_DECK.title,
        description: MOCK_DECK.description,
      });

      await user.click(container.querySelector('.user-deck-card__options-btn'));
      await user.click(screen.getByText(tr('learning:userDeck.deleteDeck')));
      await user.click(
        screen.getByRole('button', { name: new RegExp(tr('learning:userDeck.deleteConfirm')) })
      );
      expect(deleteUserDeckApi).toHaveBeenCalledWith(MOCK_DECK.id);
    });

    it('filters my-decks by status pills', async () => {
      const user = userEvent.setup();
      render(<DeckListPage onNavigate={mockNavigate} />);

      await user.click(screen.getByText(tr('learning:userDeck.tabs.myDecks')));
      await screen.findByText(MOCK_DECK.title);

      await user.click(
        screen.getByRole('button', { name: tr('learning:userDeck.statusPublished') })
      );
      await waitFor(() => {
        expect(getUserDecksApi).toHaveBeenLastCalledWith(
          expect.objectContaining({ status: 'PUBLISHED', page: 1 })
        );
      });
    });
  });

  describe('Navigation, search & pagination', () => {
    it('navigates to /decks/:slug when a public deck card is clicked', async () => {
      const user = userEvent.setup();
      render(<DeckListPage onNavigate={mockNavigate} />);

      const title = await screen.findByText(MOCK_DECK.title);
      await user.click(title);
      expect(mockNavigate).toHaveBeenCalledWith(`/decks/${MOCK_DECK.slug}`, {
        returnTo: '/decks?tab=system-decks',
      });
    });

    it('switches to community-decks with ownerType=USER and shows options only for non-owned decks', async () => {
      const user = userEvent.setup();
      useAuth.mockReturnValue(MOCK_AUTH_CONTEXT_LOGGED_IN);
      getDecksApi.mockResolvedValue({
        success: true,
        data: { content: [MOCK_DECK, MOCK_PUBLISHED_DECK], totalPages: 1 },
      });

      const { container } = render(<DeckListPage onNavigate={mockNavigate} />);
      await user.click(screen.getByText(tr('learning:userDeck.tabs.explore')));

      await waitFor(() => {
        expect(getDecksApi).toHaveBeenLastCalledWith(
          expect.objectContaining({ ownerType: 'USER' })
        );
      });
      expect(container.querySelectorAll('.vocabulary-card__options-btn')).toHaveLength(1);
    });

    it('calls getDecksApi with page=2 when pagination page 2 is clicked', async () => {
      const user = userEvent.setup();
      getDecksApi.mockResolvedValue({
        success: true,
        data: { content: [MOCK_DECK], totalPages: 2 },
      });

      render(<DeckListPage onNavigate={mockNavigate} />);
      await screen.findByText(MOCK_DECK.title);

      await user.click(screen.getByRole('button', { name: '2' }));
      await waitFor(() => {
        expect(getDecksApi).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
      });
    });
  });

  describe('URL query params sync', () => {
    it('syncs cefr, tag, search query and page to URL and preserves them in returnTo', async () => {
      const user = userEvent.setup();
      getDecksApi.mockResolvedValue({
        success: true,
        data: { content: [MOCK_DECK], totalPages: 3 },
      });

      render(<DeckListPage onNavigate={mockNavigate} />);
      await screen.findByText(MOCK_DECK.title);

      await user.click(screen.getByRole('button', { name: 'A1' }));
      await user.click(screen.getByRole('button', { name: 'Du lịch' }));

      const searchInput = screen.getByPlaceholderText(tr('learning:deckList.searchPlaceholder'));
      await user.type(searchInput, 'travel');

      await waitFor(
        () => {
          expect(getDecksApi).toHaveBeenLastCalledWith(
            expect.objectContaining({
              keyword: 'travel',
              cefrLevelIds: ['a1'],
              tagIds: ['t1'],
              page: 1,
            })
          );
        },
        { timeout: 1500 }
      );

      await user.click(screen.getByRole('button', { name: '2' }));

      await waitFor(() => {
        const params = new URLSearchParams(window.location.search);
        expect(params.get('q')).toBe('travel');
        expect(params.get('cefr')).toBe('a1');
        expect(params.get('tag')).toBe('t1');
        expect(params.get('page')).toBe('2');
      });

      await user.click(screen.getByText(MOCK_DECK.title));
      expect(mockNavigate).toHaveBeenCalledWith(`/decks/${MOCK_DECK.slug}`, {
        returnTo: '/decks?tab=system-decks&q=travel&cefr=a1&tag=t1&page=2',
      });
    });

    it('restores filters, search and page from URL on mount without resetting page after debounce', async () => {
      getTagsApi.mockResolvedValue({ success: true, data: [{ id: 10, label: 'Du lịch' }] });
      getCefrLevelsApi.mockResolvedValue({ success: true, data: [{ id: 1, label: 'A1' }] });
      getDecksApi.mockResolvedValue({
        success: true,
        data: { content: [MOCK_DECK], totalPages: 3 },
      });
      window.history.pushState({}, '', '/decks?q=travel&cefr=1&tag=10&page=2');

      render(<DeckListPage onNavigate={mockNavigate} />);
      await screen.findByText(MOCK_DECK.title);

      expect(getDecksApi).toHaveBeenCalledWith(
        expect.objectContaining({
          keyword: 'travel',
          cefrLevelIds: [1],
          tagIds: [10],
          page: 2,
        })
      );
      expect(screen.getByPlaceholderText(tr('learning:deckList.searchPlaceholder'))).toHaveValue(
        'travel'
      );
      expect(screen.getByRole('button', { name: 'A1' })).toHaveClass('filter-pill--active');
      expect(screen.getByRole('button', { name: 'Du lịch' })).toHaveClass('filter-pill--active');

      // Ensure 500ms debounce effect does not reset page=2 back to 1
      await new Promise((resolve) => setTimeout(resolve, 600));
      expect(new URLSearchParams(window.location.search).get('page')).toBe('2');
    });

    it('clears URL query params when Clear Filters is clicked', async () => {
      const user = userEvent.setup();
      window.history.pushState({}, '', '/decks?q=travel&cefr=a1&page=2');

      render(<DeckListPage onNavigate={mockNavigate} />);
      await screen.findByText(MOCK_DECK.title);

      await user.click(
        screen.getByRole('button', { name: new RegExp(tr('common:filter.clearFilters')) })
      );

      await waitFor(() => {
        expect(window.location.search).toBe('');
      })
    })

    it('limits search input to 100 characters to match backend validation', async () => {
      const user = userEvent.setup()
      render(<DeckListPage onNavigate={mockNavigate} />)

      const searchInput = screen.getByPlaceholderText(tr('learning:deckList.searchPlaceholder'))
      expect(searchInput).toHaveAttribute('maxLength', '100')

      await user.click(searchInput)
      await user.paste('a'.repeat(120))

      expect(searchInput).toHaveValue('a'.repeat(100))
    })

    it('renders backend error message in EmptyState when getDecksApi returns HTTP 400', async () => {
      getDecksApi.mockRejectedValueOnce({
        response: {
          status: 400,
          data: { message: 'Yêu cầu không hợp lệ.' },
        },
      })

      render(<DeckListPage onNavigate={mockNavigate} />)

      expect(await screen.findByText('Yêu cầu không hợp lệ.')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: tr('common:retry') })).toBeInTheDocument()
    })

    it('shows Toast and blocks selecting more than 6 CEFR levels', async () => {
      const user = userEvent.setup()
      const sevenCefrLevels = Array.from({ length: 7 }, (_, i) => ({
        id: `cefr-${i + 1}`,
        label: `L${i + 1}`,
      }))
      getCefrLevelsApi.mockResolvedValue({ success: true, data: sevenCefrLevels })

      render(<DeckListPage onNavigate={mockNavigate} />)
      await screen.findByRole('button', { name: 'L7' })

      for (let i = 1; i <= 7; i += 1) {
        await user.click(screen.getByRole('button', { name: `L${i}` }))
      }

      expect(await screen.findByText(tr('common:filter.maxCefr', { max: 6 }))).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'L6' })).toHaveClass('filter-pill--active')
      expect(screen.getByRole('button', { name: 'L7' })).not.toHaveClass('filter-pill--active')
    })

    it('shows Toast and blocks selecting more than 10 tags', async () => {
      const user = userEvent.setup()
      const elevenTags = Array.from({ length: 11 }, (_, i) => ({
        id: `tag-${i + 1}`,
        label: `Tag ${i + 1}`,
      }))
      getTagsApi.mockResolvedValue({ success: true, data: elevenTags })

      render(<DeckListPage onNavigate={mockNavigate} />)
      await screen.findByRole('button', { name: 'Tag 11' })

      for (let i = 1; i <= 11; i += 1) {
        await user.click(screen.getByRole('button', { name: `Tag ${i}` }))
      }

      expect(await screen.findByText(tr('common:filter.maxTags', { max: 10 }))).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Tag 10' })).toHaveClass('filter-pill--active')
      expect(screen.getByRole('button', { name: 'Tag 11' })).not.toHaveClass('filter-pill--active')
    })
  })
})
