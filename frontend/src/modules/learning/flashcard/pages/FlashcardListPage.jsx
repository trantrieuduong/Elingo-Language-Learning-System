import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../../context/AuthContext';
import {
  getStarredCardsApi,
  getHiddenCardsApi,
  toggleStarApi,
  toggleHideApi,
} from '../flashcardApi';
import VocabularyFlashCard from '../../../../components/VocabularyFlashCard/VocabularyFlashCard';
import FlashcardStarButton from '../../../../components/FlashcardStarButton/FlashcardStarButton';
import Tabs from '../../../../components/Tabs/Tabs';
import SearchInput from '../../../../components/SearchInput/SearchInput';
import Pagination from '../../../../components/Pagination/Pagination';
import EmptyState from '../../../../components/EmptyState/EmptyState';
import PageLoading from '../../../../components/PageLoading/PageLoading';
import Toast from '../../../../components/Toast/Toast';
import { readQueryParams, useQuerySync } from '../../../../hooks/useQuerySync';
import './FlashcardListPage.css';

const PAGE_SIZE = 20;

const FLASHCARD_TABS = {
  STARRED: 'starred',
  HIDDEN: 'hidden',
};

const FLASHCARD_LIST_QUERY_SCHEMA = {
  tab: { defaultValue: FLASHCARD_TABS.STARRED, allowedValues: [FLASHCARD_TABS.STARRED, FLASHCARD_TABS.HIDDEN] },
  q: { defaultValue: '' },
  page: { type: 'page', defaultValue: 1 },
};

const getApiErrorMessage = (error, fallback, t) => {
  const errorData = error?.response?.data ?? (error instanceof Error ? null : error);
  const errorCode = errorData?.code;
  return (
    (errorCode && t(`api:error.${errorCode}`, { defaultValue: '' })) ||
    errorData?.message ||
    fallback
  );
};

function FlashcardListPage({ onNavigate }) {
  const { t } = useTranslation(['learning', 'api', 'common']);
  const translationRef = useRef(t);
  useEffect(() => {
    translationRef.current = t;
  }, [t]);

  const { user } = useAuth();

  const [initialQuery] = useState(() => readQueryParams(FLASHCARD_LIST_QUERY_SCHEMA));

  // States danh sách flashcard
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // States tab
  const [activeTab, setActiveTab] = useState(initialQuery.tab);

  // States tìm kiếm
  const [searchQuery, setSearchQuery] = useState(initialQuery.q);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery.q.trim());

  // States phân trang
  const [page, setPage] = useState(initialQuery.page);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // States xử lý unstar / unhide
  const [processingCardId, setProcessingCardId] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // State thông báo
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState('success');
  const handleToastDismiss = useCallback(() => setToastMessage(''), []);
  const showToast = (message, variant = 'success') => {
    setToastVariant(variant);
    setToastMessage(message);
  };

  useQuerySync({
    pathname: '/flashcards',
    schema: FLASHCARD_LIST_QUERY_SCHEMA,
    values: {
      tab: activeTab,
      q: debouncedQuery,
      page,
    },
    onPopState: (next) => {
      setActiveTab(next.tab);
      setSearchQuery(next.q);
      setDebouncedQuery(next.q.trim());
      setPage(next.page);
    },
  });

  // Debounce từ khóa tìm kiếm để tránh gọi API liên tục khi đang gõ
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedQuery) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, debouncedQuery]);

  // Fetch danh sách flashcard theo tab, từ khóa và trang hiện tại
  useEffect(() => {
    if (!user) return undefined;

    let isActive = true;

    const fetchCards = async () => {
      setLoading(true);
      setError(null);

      try {
        const fetchApi =
          activeTab === FLASHCARD_TABS.STARRED ? getStarredCardsApi : getHiddenCardsApi;
        const res = await fetchApi({
          page,
          size: PAGE_SIZE,
          keyword: debouncedQuery || undefined,
        });

        if (!isActive) return;

        if (res?.success && res.data) {
          const nextTotalPages = Math.max(1, res.data.totalPages ?? 1);
          if (page > nextTotalPages) {
            setPage(nextTotalPages);
            return;
          }

          setCards(Array.isArray(res.data.content) ? res.data.content : []);
          setTotalPages(nextTotalPages);
          setTotalElements(res.data.totalElements ?? 0);
        } else {
          setCards([]);
          setError(
            getApiErrorMessage(
              res,
              translationRef.current('flashcardList.loadError'),
              translationRef.current
            )
          );
        }
      } catch (err) {
        if (!isActive) return;
        setCards([]);
        setError(
          getApiErrorMessage(
            err,
            translationRef.current('flashcardList.loadError'),
            translationRef.current
          )
        );
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void fetchCards();

    return () => {
      isActive = false;
    };
  }, [activeTab, page, debouncedQuery, refreshTrigger]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
    setSearchQuery('');
    setDebouncedQuery('');
    setCards([]);
    setError(null);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setPage(1);
  };

  const handleRetry = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const executeCardAction = async (cardId, actionApi, successKey) => {
    if (!cardId || processingCardId !== null) return;

    setProcessingCardId(cardId);

    try {
      const res = await actionApi();
      if (res?.success) {
        showToast(t(successKey), 'success');
        setRefreshTrigger((prev) => prev + 1);
      } else {
        showToast(getApiErrorMessage(res, t('api:common.UNKNOWN_ERROR'), t), 'error');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, t('api:common.UNKNOWN_ERROR'), t), 'error');
    } finally {
      setProcessingCardId(null);
    }
  };

  const handleUnstar = (card) => {
    if (!card?.state?.starred) return;
    void executeCardAction(
      card.id,
      () => toggleStarApi(card.id, false),
      'flashcardList.unstarSuccess'
    );
  };

  const handleUnhide = (card) => {
    if (!card?.state?.hidden) return;
    void executeCardAction(
      card.id,
      () => toggleHideApi(card.id, false),
      'flashcardList.unhideSuccess'
    );
  };

  if (!user) {
    return null;
  }

  const tabs = [
    {
      key: FLASHCARD_TABS.STARRED,
      label: t('flashcardList.tabs.starred'),
      icon: 'star',
    },
    {
      key: FLASHCARD_TABS.HIDDEN,
      label: t('flashcardList.tabs.hidden'),
      icon: 'check',
    },
  ];

  return (
    <main className="flashcard-list-page">
      <div className="flashcard-list-container container">
        <div className="flashcard-list-toolbar">
          <div className="flashcard-list-toolbar__top">
            <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />

            {!loading && !error && cards.length > 0 && (
              <span className="flashcard-list-count badge badge--primary">
                {t('flashcardList.totalCards', { count: totalElements })}
              </span>
            )}
          </div>

          <SearchInput
            id="flashcard-search"
            placeholder={t('flashcardList.searchPlaceholder')}
            value={searchQuery}
            onChange={handleSearchChange}
            onClear={handleClearSearch}
            clearLabel={t('common:clearSearch')}
            className="flashcard-list-search"
          />
        </div>

        {loading ? (
          <PageLoading />
        ) : error ? (
          <EmptyState
            icon="error"
            isError={true}
            description={error}
            actionLabel={t('common:retry')}
            onAction={handleRetry}
          />
        ) : cards.length === 0 ? (
          <EmptyState
            icon={
              debouncedQuery
                ? 'style'
                : activeTab === FLASHCARD_TABS.STARRED
                  ? 'star_border'
                  : 'visibility_off'
            }
            title={
              debouncedQuery
                ? t('flashcardList.noSearchResultsTitle')
                : activeTab === FLASHCARD_TABS.STARRED
                  ? t('flashcardList.emptyStarredTitle')
                  : t('flashcardList.emptyHiddenTitle')
            }
            description={
              debouncedQuery
                ? t('flashcardList.noSearchResults', { query: debouncedQuery })
                : activeTab === FLASHCARD_TABS.STARRED
                  ? t('flashcardList.emptyStarredDescription')
                  : t('flashcardList.emptyHiddenDescription')
            }
          />
        ) : (
          <>
            <section className="flashcard-list-grid" aria-label={t('flashcardList.title')}>
              {cards.map((card) => (
                <article key={card.id} className="flashcard-list-card glass-card">
                  <VocabularyFlashCard card={card} compact className="flashcard-list-card__flip" />

                  {activeTab === FLASHCARD_TABS.STARRED && card.state?.starred && (
                    <div className="flashcard-list-card__actions">
                      <FlashcardStarButton
                        isStarred={true}
                        isProcessing={processingCardId !== null}
                        onToggle={() => handleUnstar(card)}
                        stopCardInteraction
                      />
                    </div>
                  )}

                  {activeTab === FLASHCARD_TABS.HIDDEN && card.state?.hidden && (
                    <div className="flashcard-list-card__actions">
                      <button
                        type="button"
                        className="btn-icon flashcard-list-unhide-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          handleUnhide(card);
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        disabled={processingCardId !== null}
                        title={t('flashcard.actions.unhide')}
                        aria-label={t('flashcard.actions.unhide')}
                      >
                        <span className="material-symbols-outlined">close</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </section>

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      <Toast message={toastMessage} variant={toastVariant} onDismiss={handleToastDismiss} />
    </main>
  );
}

export default FlashcardListPage;
