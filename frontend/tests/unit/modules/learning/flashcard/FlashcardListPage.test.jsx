import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FlashcardListPage from '@/modules/learning/flashcard/pages/FlashcardListPage';
import { useAuth } from '@/context/AuthContext';
import * as flashcardApi from '@/modules/learning/flashcard/flashcardApi';
import { MOCK_AUTH_CONTEXT_DEFAULT, MOCK_USER } from '../../../../utils/mockData';
import { tr, LANGS, useLang } from '../../../../utils/i18n';

vi.mock('@/context/AuthContext');
vi.mock('@/modules/learning/flashcard/flashcardApi', () => ({
  getStarredCardsApi: vi.fn(),
  getHiddenCardsApi: vi.fn(),
  toggleStarApi: vi.fn(),
  toggleHideApi: vi.fn(),
}));

const makeCard = (id, term, { starred = true, hidden = false } = {}) => ({
  id,
  term,
  pos: 'noun',
  translation: `Meaning of ${term}`,
  explanationVi: `Giải thích ${term}`,
  explanationEn: `Explanation ${term}`,
  phonetics: [],
  state: {
    learned: true,
    starred,
    hidden,
  },
});

const makePageResponse = (content, { page = 1, size = 20, totalElements, totalPages = 1 } = {}) => ({
  success: true,
  data: {
    content,
    page,
    size,
    totalElements: totalElements ?? content.length,
    totalPages,
    isLast: page >= totalPages,
  },
});

describe('FlashcardListPage', () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useAuth.mockReturnValue({
      ...MOCK_AUTH_CONTEXT_DEFAULT,
      user: MOCK_USER,
    });
    flashcardApi.getStarredCardsApi.mockResolvedValue(
      makePageResponse([makeCard(101, 'Resilience'), makeCard(102, 'Persistent')])
    );
    flashcardApi.getHiddenCardsApi.mockResolvedValue(
      makePageResponse([makeCard(201, 'Accomplish', { starred: false, hidden: true })])
    );
    flashcardApi.toggleStarApi.mockResolvedValue({ success: true });
    flashcardApi.toggleHideApi.mockResolvedValue({ success: true });
  });

  describe.each(LANGS)('i18n (%s)', (lng) => {
    useLang(lng);

    it('renders tab labels and total count in current language', async () => {
      render(<FlashcardListPage onNavigate={mockNavigate} />);

      expect(
        screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.starred')) })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.hidden')) })
      ).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('Resilience')).toBeInTheDocument();
        expect(
          screen.getByText(tr('learning:flashcardList.totalCards', { count: 2 }))
        ).toBeInTheDocument();
      });
    });
  });

  it('activates Starred tab by default and renders fetched starred cards', async () => {
    render(<FlashcardListPage onNavigate={mockNavigate} />);

    const starredTab = screen.getByRole('button', {
      name: new RegExp(tr('learning:flashcardList.tabs.starred')),
    });
    expect(starredTab).toHaveClass('tabs-btn--active');

    await waitFor(() => {
      expect(flashcardApi.getStarredCardsApi).toHaveBeenCalledWith({ page: 1, size: 20 });
      expect(screen.getByText('Resilience')).toBeInTheDocument();
      expect(screen.getByText('Persistent')).toBeInTheDocument();
    });
  });

  it('switching to Hidden tab calls getHiddenCardsApi and resets page to 1', async () => {
    const user = userEvent.setup();
    flashcardApi.getStarredCardsApi.mockResolvedValue(
      makePageResponse([makeCard(101, 'Resilience')], { page: 1, totalPages: 2, totalElements: 21 })
    );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('Resilience')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: '2' }));
    await waitFor(() => {
      expect(flashcardApi.getStarredCardsApi).toHaveBeenCalledWith({ page: 2, size: 20 });
    });

    const hiddenTab = screen.getByRole('button', {
      name: new RegExp(tr('learning:flashcardList.tabs.hidden')),
    });
    await user.click(hiddenTab);

    await waitFor(() => {
      expect(hiddenTab).toHaveClass('tabs-btn--active');
      expect(flashcardApi.getHiddenCardsApi).toHaveBeenCalledWith({ page: 1, size: 20 });
      expect(screen.getByText('Accomplish')).toBeInTheDocument();
    });
  });

  it('shows PageLoading while fetching cards', async () => {
    let resolveFetch;
    flashcardApi.getStarredCardsApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );

    const { container } = render(<FlashcardListPage onNavigate={mockNavigate} />);

    expect(container.querySelector('.page-loading')).toBeInTheDocument();

    resolveFetch(makePageResponse([makeCard(101, 'Resilience')]));

    await waitFor(() => {
      expect(container.querySelector('.page-loading')).not.toBeInTheDocument();
      expect(screen.getByText('Resilience')).toBeInTheDocument();
    });
  });

  it('renders EmptyState when API returns an empty list', async () => {
    flashcardApi.getStarredCardsApi.mockResolvedValue(makePageResponse([]));

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => {
      expect(screen.getByText(tr('learning:flashcardList.emptyStarredTitle'))).toBeInTheDocument();
      expect(
        screen.getByText(tr('learning:flashcardList.emptyStarredDescription'))
      ).toBeInTheDocument();
    });
  });

  it('shows error EmptyState with Retry button on failure and refetches on click', async () => {
    const user = userEvent.setup();
    flashcardApi.getStarredCardsApi
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(makePageResponse([makeCard(101, 'Resilience')]));

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: tr('common:retry') }));

    await waitFor(() => {
      expect(flashcardApi.getStarredCardsApi).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Resilience')).toBeInTheDocument();
    });
  });

  it('calls API with the selected page when changing pagination', async () => {
    const user = userEvent.setup();
    flashcardApi.getStarredCardsApi
      .mockResolvedValueOnce(
        makePageResponse([makeCard(101, 'PageOneWord')], {
          page: 1,
          totalPages: 2,
          totalElements: 21,
        })
      )
      .mockResolvedValueOnce(
        makePageResponse([makeCard(102, 'PageTwoWord')], {
          page: 2,
          totalPages: 2,
          totalElements: 21,
        })
      );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('PageOneWord')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: '2' }));

    await waitFor(() => {
      expect(flashcardApi.getStarredCardsApi).toHaveBeenCalledWith({ page: 2, size: 20 });
      expect(screen.getByText('PageTwoWord')).toBeInTheDocument();
    });
  });

  it('unstarring a card succeeds even without res.data, shows toast, and refreshes list', async () => {
    const user = userEvent.setup();
    flashcardApi.getStarredCardsApi
      .mockResolvedValueOnce(makePageResponse([makeCard(101, 'Resilience')]))
      .mockResolvedValueOnce(makePageResponse([]));
    flashcardApi.toggleStarApi.mockResolvedValue({ success: true });

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('Resilience')).toBeInTheDocument());

    await user.click(screen.getByTitle(tr('learning:flashcard.actions.unstar')));

    await waitFor(() => {
      expect(flashcardApi.toggleStarApi).toHaveBeenCalledWith(101, false);
      expect(screen.getByRole('status')).toHaveTextContent(tr('learning:flashcardList.unstarSuccess'));
      expect(screen.getByText(tr('learning:flashcardList.emptyStarredTitle'))).toBeInTheDocument();
    });
  });

  it('keeps card and displays error toast when unstar fails', async () => {
    const user = userEvent.setup();
    flashcardApi.toggleStarApi.mockRejectedValue(new Error('Server error'));

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('Resilience')).toBeInTheDocument());

    const unstarButtons = screen.getAllByTitle(tr('learning:flashcard.actions.unstar'));
    await user.click(unstarButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Server error');
      expect(screen.getByText('Resilience')).toBeInTheDocument();
    });
  });

  it('prevents duplicate unstar requests while a request is in flight', async () => {
    const user = userEvent.setup();
    let resolveUnstar;
    flashcardApi.toggleStarApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUnstar = resolve;
        })
    );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('Resilience')).toBeInTheDocument());

    const unstarButtons = screen.getAllByTitle(tr('learning:flashcard.actions.unstar'));
    await user.click(unstarButtons[0]);
    await user.click(unstarButtons[0]);

    expect(flashcardApi.toggleStarApi).toHaveBeenCalledTimes(1);
    expect(unstarButtons[0]).toBeDisabled();

    resolveUnstar({ success: true });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(tr('learning:flashcardList.unstarSuccess'));
    });
  });

  it('navigates back to previous valid page when unstarring the last card on current page', async () => {
    const user = userEvent.setup();
    flashcardApi.getStarredCardsApi
      .mockResolvedValueOnce(
        makePageResponse([makeCard(101, 'PageOneWord')], {
          page: 1,
          totalPages: 2,
          totalElements: 21,
        })
      )
      .mockResolvedValueOnce(
        makePageResponse([makeCard(102, 'LastOnPageTwo')], {
          page: 2,
          totalPages: 2,
          totalElements: 21,
        })
      )
      .mockResolvedValueOnce(
        makePageResponse([], {
          page: 2,
          totalPages: 1,
          totalElements: 20,
        })
      )
      .mockResolvedValueOnce(
        makePageResponse([makeCard(101, 'PageOneWord')], {
          page: 1,
          totalPages: 1,
          totalElements: 20,
        })
      );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('PageOneWord')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: '2' }));
    await waitFor(() => expect(screen.getByText('LastOnPageTwo')).toBeInTheDocument());

    await user.click(screen.getByTitle(tr('learning:flashcard.actions.unstar')));

    await waitFor(() => {
      expect(flashcardApi.getStarredCardsApi).toHaveBeenLastCalledWith({ page: 1, size: 20 });
      expect(screen.getByText('PageOneWord')).toBeInTheDocument();
    });
  });

  it('TC14 & TC15: card that is both starred and hidden appears in both tabs and Hidden tab hides star/unstar button', async () => {
    const user = userEvent.setup();
    const bothCard = makeCard(301, 'BothWord', { starred: true, hidden: true });

    flashcardApi.getStarredCardsApi.mockResolvedValue(makePageResponse([bothCard]));
    flashcardApi.getHiddenCardsApi.mockResolvedValue(makePageResponse([bothCard]));

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('BothWord')).toBeInTheDocument());
    expect(screen.getByTitle(tr('learning:flashcard.actions.unstar'))).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.hidden')) })
    );

    await waitFor(() => expect(screen.getByText('BothWord')).toBeInTheDocument());
    expect(screen.queryByTitle(tr('learning:flashcard.actions.unstar'))).not.toBeInTheDocument();
    expect(screen.queryByTitle(tr('learning:flashcard.actions.star'))).not.toBeInTheDocument();
  });

  it('TC16: stale response from previous tab does not overwrite newer tab data', async () => {
    const user = userEvent.setup();
    let resolveStarred;
    flashcardApi.getStarredCardsApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveStarred = resolve;
        })
    );
    flashcardApi.getHiddenCardsApi.mockResolvedValue(
      makePageResponse([makeCard(201, 'MasteredWord', { starred: false, hidden: true })])
    );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await user.click(
      screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.hidden')) })
    );

    await waitFor(() => expect(screen.getByText('MasteredWord')).toBeInTheDocument());

    // Resolve stale Starred response after switching to Hidden
    resolveStarred(makePageResponse([makeCard(101, 'StaleStarredWord')]));

    await waitFor(() => {
      expect(screen.getByText('MasteredWord')).toBeInTheDocument();
      expect(screen.queryByText('StaleStarredWord')).not.toBeInTheDocument();
    });
  });

  it('TC18: hides Unstar button when card.state.starred is false', async () => {
    flashcardApi.getStarredCardsApi.mockResolvedValue(
      makePageResponse([
        makeCard(201, 'UnstarredCard', { starred: false, hidden: false }),
        makeCard(202, 'StarredCard', { starred: true, hidden: false }),
      ])
    );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('UnstarredCard')).toBeInTheDocument());

    const cards = document.querySelectorAll('.flashcard-list-card');
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).queryByTitle(tr('learning:flashcard.actions.unstar'))).not.toBeInTheDocument();
    expect(within(cards[1]).getByTitle(tr('learning:flashcard.actions.unstar'))).toBeInTheDocument();
  });

  it('does not fetch personal data when user is not logged in', () => {
    useAuth.mockReturnValue({
      ...MOCK_AUTH_CONTEXT_DEFAULT,
      user: null,
    });

    const { container } = render(<FlashcardListPage onNavigate={mockNavigate} />);

    expect(flashcardApi.getStarredCardsApi).not.toHaveBeenCalled();
    expect(flashcardApi.getHiddenCardsApi).not.toHaveBeenCalled();
    expect(container.firstChild).toBeNull();
  });

  it('TC20: redirects ADMIN to /admin and does not fetch personal data', () => {
    useAuth.mockReturnValue({
      ...MOCK_AUTH_CONTEXT_DEFAULT,
      user: { ...MOCK_USER, role: 'ADMIN' },
    });

    const { container } = render(<FlashcardListPage onNavigate={mockNavigate} />);

    expect(flashcardApi.getStarredCardsApi).not.toHaveBeenCalled();
    expect(flashcardApi.getHiddenCardsApi).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/admin');
    expect(container.firstChild).toBeNull();
  });

  it('shows Unhide button in Hidden tab (not in Starred tab) and unhides card with success toast', async () => {
    const user = userEvent.setup();
    flashcardApi.getHiddenCardsApi
      .mockResolvedValueOnce(
        makePageResponse([makeCard(201, 'Accomplish', { starred: false, hidden: true })])
      )
      .mockResolvedValueOnce(makePageResponse([]));

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await waitFor(() => expect(screen.getByText('Resilience')).toBeInTheDocument());
    expect(screen.queryByTitle(tr('learning:flashcard.actions.unhide'))).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.hidden')) })
    );

    await waitFor(() => expect(screen.getByText('Accomplish')).toBeInTheDocument());

    await user.click(screen.getByTitle(tr('learning:flashcard.actions.unhide')));

    await waitFor(() => {
      expect(flashcardApi.toggleHideApi).toHaveBeenCalledWith(201, false);
      expect(screen.getByRole('status')).toHaveTextContent(tr('learning:flashcardList.unhideSuccess'));
      expect(screen.getByText(tr('learning:flashcardList.emptyHiddenTitle'))).toBeInTheDocument();
    });
  });

  it('disables Unhide button while request is in-flight and prevents duplicate API calls', async () => {
    const user = userEvent.setup();
    let resolveUnhide;
    flashcardApi.toggleHideApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUnhide = resolve;
        })
    );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await user.click(
      screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.hidden')) })
    );

    await waitFor(() => expect(screen.getByText('Accomplish')).toBeInTheDocument());

    const unhideButton = screen.getByTitle(tr('learning:flashcard.actions.unhide'));
    await user.click(unhideButton);
    await user.click(unhideButton);

    expect(flashcardApi.toggleHideApi).toHaveBeenCalledTimes(1);
    expect(unhideButton).toBeDisabled();

    resolveUnhide({ success: true });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(tr('learning:flashcardList.unhideSuccess'));
    });
  });

  it('shows error toast when unhide API fails', async () => {
    const user = userEvent.setup();
    flashcardApi.toggleHideApi.mockRejectedValueOnce(new Error('Unhide failed'));

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await user.click(
      screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.hidden')) })
    );

    await waitFor(() => expect(screen.getByText('Accomplish')).toBeInTheDocument());

    await user.click(screen.getByTitle(tr('learning:flashcard.actions.unhide')));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unhide failed');
    });
  });

  it('navigates back to previous valid page when unhiding the last card on current page', async () => {
    const user = userEvent.setup();
    flashcardApi.getHiddenCardsApi
      .mockResolvedValueOnce(
        makePageResponse([makeCard(201, 'HiddenPageOne', { starred: false, hidden: true })], {
          page: 1,
          totalPages: 2,
          totalElements: 21,
        })
      )
      .mockResolvedValueOnce(
        makePageResponse([makeCard(202, 'LastHiddenOnPageTwo', { starred: false, hidden: true })], {
          page: 2,
          totalPages: 2,
          totalElements: 21,
        })
      )
      .mockResolvedValueOnce(
        makePageResponse([], {
          page: 2,
          totalPages: 1,
          totalElements: 20,
        })
      )
      .mockResolvedValueOnce(
        makePageResponse([makeCard(201, 'HiddenPageOne', { starred: false, hidden: true })], {
          page: 1,
          totalPages: 1,
          totalElements: 20,
        })
      );

    render(<FlashcardListPage onNavigate={mockNavigate} />);

    await user.click(
      screen.getByRole('button', { name: new RegExp(tr('learning:flashcardList.tabs.hidden')) })
    );

    await waitFor(() => expect(screen.getByText('HiddenPageOne')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: '2' }));
    await waitFor(() => expect(screen.getByText('LastHiddenOnPageTwo')).toBeInTheDocument());

    await user.click(screen.getByTitle(tr('learning:flashcard.actions.unhide')));

    await waitFor(() => {
      expect(flashcardApi.getHiddenCardsApi).toHaveBeenLastCalledWith({ page: 1, size: 20 });
      expect(screen.getByText('HiddenPageOne')).toBeInTheDocument();
    });
  });
});
