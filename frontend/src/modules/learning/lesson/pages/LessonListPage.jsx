import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../../context/AuthContext';
import { getLessonsApi } from '../lessonApi';
import { getTagsApi, getCefrLevelsApi } from '../../../vocabulary/vocabularyApi';
import FilterSection from '../../../../components/FilterSection/FilterSection';
import Pagination from '../../../../components/Pagination/Pagination';
import EmptyState from '../../../../components/EmptyState/EmptyState';
import PageLoading from '../../../../components/PageLoading/PageLoading';
import Toast from '../../../../components/Toast/Toast';
import OptionsModal from '../../../../components/OptionsModal/OptionsModal';
import LessonCard from '../components/LessonCard/LessonCard';
import LessonModeModal from '../components/LessonModeModal/LessonModeModal';
import ReportModal from '../../../report/components/ReportModal/ReportModal';
import { useReportModal } from '../../../report/hooks/useReportModal';
import './LessonListPage.css';

const MAX_CEFR_FILTER_COUNT = 6;
const MAX_TAG_FILTER_COUNT = 10;

const parsePositivePage = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
};

const parseFilterIds = (searchParams, key) => {
  const rawValues = searchParams
    .getAll(key)
    .flatMap((item) => item.split(','))
    .map((item) => item.trim())
    .filter(Boolean);

  const seen = new Set();
  const result = [];
  for (const val of rawValues) {
    const normalized = /^\d+$/.test(val) ? Number(val) : val;
    const dedupeKey = String(normalized);
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      result.push(normalized);
    }
  }
  return result;
};

const getInitialFiltersFromUrl = () => {
  const searchParams = new URLSearchParams(window.location.search);
  const q = searchParams.get('q') ?? '';
  const cefrIds = parseFilterIds(searchParams, 'cefr');
  const tagIds = parseFilterIds(searchParams, 'tag');
  const page = parsePositivePage(searchParams.get('page'));

  return { q, cefrIds, tagIds, page };
};

const buildLessonsQueryString = ({ q, cefrIds, tagIds, page }) => {
  const params = new URLSearchParams();

  if (q && q.trim()) {
    params.set('q', q.trim());
  }
  if (cefrIds.length > 0) {
    params.set('cefr', cefrIds.join(','));
  }
  if (tagIds.length > 0) {
    params.set('tag', tagIds.join(','));
  }
  if (page > 1) {
    params.set('page', String(page));
  }

  return params.toString();
};

const reconcileSelectedIds = (selectedIds, options) => {
  if (selectedIds.length === 0 || options.length === 0) return selectedIds;

  let changed = false;
  const nextIds = [];
  const seen = new Set();

  for (const selected of selectedIds) {
    const selectedStr = String(selected).toLowerCase();
    const matched = options.find(
      (opt) =>
        String(opt._id) === String(selected) || (opt.name && opt.name.toLowerCase() === selectedStr)
    );
    const resolved = matched ? matched._id : selected;
    if (resolved !== selected) changed = true;
    const key = String(resolved);
    if (!seen.has(key)) {
      seen.add(key);
      nextIds.push(resolved);
    } else {
      changed = true;
    }
  }

  return changed ? nextIds : selectedIds;
};

// ── Helper Functions ──
function normalizeApiResponse(response, key = 'data') {
  const data = response?.[key] || response;
  return Array.isArray(data) ? data : [];
}

function transformToFilterOptions(items) {
  return items.map((item) => ({ _id: item.id, name: item.label }));
}

function normalizeLessonsResponse(response) {
  const pageData = response?.data || response;
  if (pageData && Array.isArray(pageData.content)) {
    return {
      lessons: pageData.content,
      totalPages: pageData.totalPages || 1,
    };
  }
  return { lessons: [], totalPages: 1 };
}

// ── Helper Components ──
function LessonsContent({ lessons, user, onCardClick, onOptionsClick }) {
  return (
    <div className="lessons-grid">
      {lessons.map((lesson) => (
        <LessonCard
          key={lesson.id || lesson.slug}
          lesson={lesson}
          onClick={onCardClick}
          onOptionsClick={user ? onOptionsClick : undefined}
        />
      ))}
    </div>
  );
}

function EmptyContent({ isFiltering, error, t, onRetry, onClearFilters }) {
  if (error) {
    return (
      <EmptyState
        icon="error"
        isError
        description={error}
        actionLabel={t('common:retry')}
        onAction={onRetry}
      />
    );
  }

  return (
    <EmptyState
      icon="menu_book"
      title={t('lessonList.emptyTitle')}
      description={isFiltering ? t('lessonList.emptyFilter') : t('lessonList.emptyDefault')}
      actionLabel={isFiltering ? t('common:filter.clearFilters') : undefined}
      onAction={isFiltering ? onClearFilters : undefined}
      actionVariant="primary"
    />
  );
}

function LessonListPage({ onNavigate }) {
  const { t } = useTranslation(['learning', 'common', 'api', 'report']);
  const { user } = useAuth();

  // State của Report modal
  const { isReportOpen, targetType, targetId, targetLabel, openReport, closeReport } =
    useReportModal();
  const [targetLessonForOptions, setTargetLessonForOptions] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState('success');
  const handleToastDismiss = useCallback(() => setToastMessage(''), []);
  const showToast = useCallback((message, variant = 'success') => {
    setToastVariant(variant);
    setToastMessage(message);
  }, []);

  const [initialFilters] = useState(getInitialFiltersFromUrl);

  // Dữ liệu danh sách bài học và phân trang
  const [lessons, setLessons] = useState([]);
  const [page, setPage] = useState(initialFilters.page);
  const [totalPages, setTotalPages] = useState(1);

  // Dữ liệu metadata bộ lọc
  const [cefrLevels, setCefrLevels] = useState([]);
  const [tags, setTags] = useState([]);

  // State bộ lọc và tìm kiếm
  const [searchQuery, setSearchQuery] = useState(initialFilters.q);
  const [debouncedQuery, setDebouncedQuery] = useState(initialFilters.q.trim());
  const [selectedCefrLevelIds, setSelectedCefrLevelIds] = useState(initialFilters.cefrIds);
  const [selectedTagIds, setSelectedTagIds] = useState(initialFilters.tagIds);
  const resolvedCefrLevelIds = useMemo(
    () => reconcileSelectedIds(selectedCefrLevelIds, cefrLevels),
    [selectedCefrLevelIds, cefrLevels]
  );
  const resolvedTagIds = useMemo(
    () => reconcileSelectedIds(selectedTagIds, tags),
    [selectedTagIds, tags]
  );
  const prevSearchQueryRef = useRef(initialFilters.q);

  // State trạng thái tải & lỗi
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // State bài học được chọn để mở modal
  const [selectedLesson, setSelectedLesson] = useState(null);

  // Ref chống race condition khi tìm kiếm hoặc đổi trang liên tục
  const activeRequestIdRef = useRef(0);

  // Tải danh sách CEFR levels và Tags khi mount
  useEffect(() => {
    let isMounted = true;

    const fetchMetadata = async () => {
      try {
        const [cefrRes, tagsRes] = await Promise.all([getCefrLevelsApi(), getTagsApi()]);

        if (!isMounted) return;

        const cefrList = normalizeApiResponse(cefrRes);
        const tagsList = normalizeApiResponse(tagsRes);

        if (cefrList.length > 0) {
          setCefrLevels(transformToFilterOptions(cefrList));
        }

        if (tagsList.length > 0) {
          setTags(transformToFilterOptions(tagsList));
        }
      } catch {
        // Lỗi metadata không chặn việc hiển thị bài học, tiếp tục bình thường
      }
    };

    void fetchMetadata();

    return () => {
      isMounted = false;
    };
  }, []);

  // Đồng bộ trạng thái lọc, tìm kiếm và trang hiện tại lên URL query params
  useEffect(() => {
    if (window.location.pathname !== '/lessons') return;

    const queryString = buildLessonsQueryString({
      q: debouncedQuery,
      cefrIds: resolvedCefrLevelIds,
      tagIds: resolvedTagIds,
      page,
    });
    const nextUrl = queryString ? `/lessons?${queryString}` : '/lessons';
    const currentUrl = `${window.location.pathname}${window.location.search}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [debouncedQuery, resolvedCefrLevelIds, resolvedTagIds, page]);

  // Đồng bộ lại state khi browser Back/Forward thay đổi query params trên /lessons
  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname !== '/lessons') return;
      const next = getInitialFiltersFromUrl();
      prevSearchQueryRef.current = next.q;
      setSearchQuery(next.q);
      setDebouncedQuery(next.q.trim());
      setSelectedCefrLevelIds(next.cefrIds);
      setSelectedTagIds(next.tagIds);
      setPage(next.page);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Debounce tìm kiếm 500ms
  useEffect(() => {
    if (searchQuery === prevSearchQueryRef.current) return;

    const timer = setTimeout(() => {
      prevSearchQueryRef.current = searchQuery;
      setDebouncedQuery(searchQuery.trim());
      setPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Tải danh sách bài học mỗi khi query, filter, page hoặc retryCount thay đổi
  useEffect(() => {
    let isMounted = true;
    const currentRequestId = ++activeRequestIdRef.current;

    const fetchLessons = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await getLessonsApi({
          keyword: debouncedQuery || undefined,
          cefrLevelIds: resolvedCefrLevelIds,
          tagIds: resolvedTagIds,
          page,
        });

        if (!isMounted || currentRequestId !== activeRequestIdRef.current) return;

        const { lessons: fetchedLessons, totalPages: fetchedTotalPages } =
          normalizeLessonsResponse(res);

        setLessons(fetchedLessons);
        setTotalPages(fetchedTotalPages);
      } catch {
        if (!isMounted || currentRequestId !== activeRequestIdRef.current) return;
        setError(t('common:loadError'));
      } finally {
        if (isMounted && currentRequestId === activeRequestIdRef.current) {
          setLoading(false);
        }
      }
    };

    void fetchLessons();

    return () => {
      isMounted = false;
    };
  }, [debouncedQuery, resolvedCefrLevelIds, resolvedTagIds, page, retryCount, t]);

  const handleCefrChange = (ids) => {
    setSelectedCefrLevelIds(ids);
    setPage(1);
  };

  const handleTagChange = (ids) => {
    setSelectedTagIds(ids);
    setPage(1);
  };

  // Xử lý chuyển trang và cuộn mượt lên đầu danh sách
  const handlePageChange = (newPage) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Xóa toàn bộ bộ lọc
  const handleClearFilters = () => {
    prevSearchQueryRef.current = '';
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCefrLevelIds([]);
    setSelectedTagIds([]);
    setPage(1);
  };

  // Điều hướng sang chế độ học được chọn trong modal
  const handleSelectMode = (mode, lesson) => {
    if (!lesson) return;
    const slug = encodeURIComponent(lesson.slug);
    const queryString = buildLessonsQueryString({
      q: debouncedQuery,
      cefrIds: resolvedCefrLevelIds,
      tagIds: resolvedTagIds,
      page,
    });
    const returnTo = queryString ? `/lessons?${queryString}` : '/lessons';
    setSelectedLesson(null);
    onNavigate?.(`/lessons/${mode}/${slug}`, { returnTo });
  };

  const isFiltering = !!(
    debouncedQuery ||
    resolvedCefrLevelIds.length > 0 ||
    resolvedTagIds.length > 0
  );

  const lessonOptions = useMemo(() => {
    if (!targetLessonForOptions || !user) return [];

    return [
      {
        id: 'report-lesson',
        label: t('report:report'),
        icon: 'flag',
        onSelect: () => {
          openReport({
            targetType: 'LESSON',
            targetId: targetLessonForOptions.id,
            targetLabel: targetLessonForOptions.title,
          });
        },
      },
    ];
  }, [targetLessonForOptions, user, t, openReport]);

  const handleFilterLimitExceeded = useCallback(
    (type, max) => {
      const key = type === 'cefr' ? 'common:filter.maxCefr' : 'common:filter.maxTags';
      showToast(t(key, { max }), 'error');
    },
    [showToast, t]
  );

  const hasLessons = lessons.length > 0;

  return (
    <main className="lessons-container">
      <Toast message={toastMessage} variant={toastVariant} onDismiss={handleToastDismiss} />

      {/* Filter Section */}
      <FilterSection
        searchQuery={searchQuery}
        onSearchChange={(e) => setSearchQuery(e.target.value)}
        searchPlaceholder={t('lessonList.searchPlaceholder')}
        cefrLevels={cefrLevels}
        tags={tags}
        selectedCefrLevelIds={resolvedCefrLevelIds}
        selectedTagIds={resolvedTagIds}
        onCefrChange={handleCefrChange}
        onTagChange={handleTagChange}
        hasActiveFilters={isFiltering}
        onClearFilters={handleClearFilters}
        maxCefrCount={MAX_CEFR_FILTER_COUNT}
        maxTagCount={MAX_TAG_FILTER_COUNT}
        onFilterLimitExceeded={handleFilterLimitExceeded}
      />

      {/* Nội dung danh sách bài học */}
      {loading ? (
        <PageLoading />
      ) : error || !hasLessons ? (
        <EmptyContent
          isFiltering={isFiltering}
          error={error}
          t={t}
          onRetry={() => setRetryCount((prev) => prev + 1)}
          onClearFilters={handleClearFilters}
        />
      ) : (
        <>
          <LessonsContent
            lessons={lessons}
            user={user}
            onCardClick={setSelectedLesson}
            onOptionsClick={setTargetLessonForOptions}
          />

          {/* Phân trang */}
          <div className="lessons-pagination-wrapper">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        </>
      )}

      {/* Modal chọn chế độ Dictation / Shadowing */}
      <LessonModeModal
        isOpen={!!selectedLesson}
        lesson={selectedLesson}
        onSelectMode={handleSelectMode}
        onClose={() => setSelectedLesson(null)}
      />

      <OptionsModal
        isOpen={!!targetLessonForOptions}
        title={t("lessonList.lessonOptions")}
        options={lessonOptions}
        onClose={() => setTargetLessonForOptions(null)}
      />

      <ReportModal
        isOpen={isReportOpen}
        targetType={targetType}
        targetId={targetId}
        targetLabel={targetLabel}
        onClose={closeReport}
        onSuccess={() => showToast(t('report:successMessage'))}
      />
    </main>
  );
}

export default LessonListPage;
