import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../../components/EmptyState/EmptyState';
import FilterSidebar from '../../../../components/FilterSidebar/FilterSidebar';
import Toast from '../../../../components/Toast/Toast';
import PostCard from '../../../community/components/PostCard/PostCard';
import PostFormModal from '../../../community/components/PostFormModal/PostFormModal';
import { getPostGroupsApi, getUserPostsApi } from '../../../community/communityApi';
import useCommunityPostActions from '../../../community/hooks/useCommunityPostActions';
import useCommunityPostDelete from '../../../community/hooks/useCommunityPostDelete';
import useCommunityPostEditor from '../../../community/hooks/useCommunityPostEditor';
import useInfiniteScroll from '../../../community/hooks/useInfiniteScroll';
import { mapPost } from '../../../community/utils/mapPost';
import { readQueryParams, useQuerySync } from '../../../../hooks/useQuerySync';
import './ProfilePosts.css';

const OWN_PROFILE_STATUSES = ['ALL', 'PUBLISHED', 'PENDING', 'NEEDS_REVIEW', 'REJECTED'];

const normalizeProfileFilter = (value, isOwnProfile) => {
  if (!value || value === 'ALL') return 'ALL';
  if (isOwnProfile) {
    return OWN_PROFILE_STATUSES.includes(value) ? value : 'ALL';
  }
  return /^\d+$/.test(String(value)) ? Number(value) : value;
};

function ProfilePosts({ userId, onNavigate, isOwnProfile = false }) {
  const { t } = useTranslation(['community', 'common', 'user']);
  const filterSchema = useMemo(
    () => ({
      filter: {
        defaultValue: 'ALL',
        allowedValues: isOwnProfile ? OWN_PROFILE_STATUSES : undefined,
      },
    }),
    [isOwnProfile]
  );
  const [initialQuery] = useState(() => readQueryParams(filterSchema));
  const [posts, setPosts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState(() =>
    normalizeProfileFilter(initialQuery.filter, isOwnProfile)
  );

  useQuerySync({
    schema: filterSchema,
    values: { filter: selectedFilter },
    onPopState: (next) => setSelectedFilter(normalizeProfileFilter(next.filter, isOwnProfile)),
  });
  const [loading, setLoading] = useState(true);
  const [isAutoFetching, setIsAutoFetching] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', variant: 'success' });
  const sectionRef = useRef(null);
  const requestGenerationRef = useRef(0);
  const isAutoFetchingRef = useRef(false);
  const tRef = useRef(t);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const fetchNextPage = useCallback(
    async (nextCursor) => {
      const response = await getUserPostsApi(userId, { cursor: nextCursor, limit: 20 });
      if (!response?.success) {
        throw new Error(response?.message || tRef.current('common:loadError'));
      }
      return response.data || {};
    },
    [userId]
  );

  const handlePageLoaded = useCallback((pageData) => {
    const items = pageData?.items || [];
    setPosts((previousPosts) => {
      const existingIds = new Set(previousPosts.map((post) => post.id));
      const nextItems = items.filter((post) => !existingIds.has(post.id));
      return [...previousPosts, ...nextItems];
    });
    const nextCursor = pageData?.nextCursor || null;
    setCursor(nextCursor);
    setHasMore(Boolean(pageData?.hasMore && nextCursor));
  }, []);

  const { isLoadingMore, resetLoadingMore, sentinelRef } = useInfiniteScroll({
    cursor,
    fetchPage: fetchNextPage,
    hasMore,
    isLoadingFirstPage: loading || isAutoFetching,
    onPageLoaded: handlePageLoaded,
    requestGenerationRef,
  });

  const loadPosts = useCallback(async () => {
    if (!userId) return;
    const generation = ++requestGenerationRef.current;
    resetLoadingMore();
    isAutoFetchingRef.current = false;
    setIsAutoFetching(false);
    setLoading(true);
    setError('');
    setPosts([]);
    setCursor(null);
    setHasMore(false);
    try {
      const [postsResponse, groupsResponse] = await Promise.all([
        getUserPostsApi(userId, { limit: 20 }),
        getPostGroupsApi().catch(() => null),
      ]);
      if (generation !== requestGenerationRef.current) return;
      if (!postsResponse?.success) throw new Error(postsResponse?.message);
      const pageData = postsResponse.data || {};
      const nextCursor = pageData.nextCursor || null;
      setPosts(pageData.items || []);
      setCursor(nextCursor);
      setHasMore(Boolean(pageData.hasMore && nextCursor));
      setGroups(groupsResponse?.data || []);
    } catch {
      if (generation !== requestGenerationRef.current) return;
      setError(tRef.current('common:loadError'));
    } finally {
      if (generation === requestGenerationRef.current) {
        setLoading(false);
      }
    }
  }, [resetLoadingMore, userId]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const { handleLikePost } = useCommunityPostActions({
    setPosts,
    onLikeError: () => setError(t('common:loadError')),
  });

  const handlePostDeleted = useCallback(
    (postId) => {
      setPosts((previousPosts) => previousPosts.filter((post) => post.id !== postId));
      setToast({ message: t('community:postCard.deleteSuccess'), variant: 'success' });
    },
    [t]
  );

  const handlePostDeleteError = useCallback(
    (message) => setToast({ message, variant: 'error' }),
    []
  );

  const { handleDeletePost } = useCommunityPostDelete({
    onDeleted: handlePostDeleted,
    onError: handlePostDeleteError,
  });

  const handlePostCreated = useCallback(() => {
    setToast({
      message: t('community:postForm.successAlert'),
      variant: 'success',
    });
  }, [t]);

  const handlePostUpdated = useCallback(
    (updatedPost) => {
      setPosts((previousPosts) =>
        previousPosts.map((post) => (post.id === updatedPost.id ? updatedPost : post))
      );
      setToast({ message: t('community:postForm.updateSuccess'), variant: 'success' });
    },
    [t]
  );

  const handlePostEditError = useCallback(
    (message) => setToast({ message, variant: 'error' }),
    []
  );

  const handleCommentCreated = useCallback(
    (postId) => {
      setPosts((previousPosts) =>
        previousPosts.map((post) =>
          post.id === postId ? { ...post, commentCount: (post.commentCount || 0) + 1 } : post
        )
      );
      setToast({ message: t('community:commentSuccess'), variant: 'success' });
    },
    [t]
  );

  const handleCommentDeleted = useCallback(
    (postId, commentId, parentCommentId, removedCommentCount = 1) => {
      setPosts((previousPosts) =>
        previousPosts.map((post) =>
          post.id === postId
            ? {
                ...post,
                commentCount: Math.max(0, (post.commentCount || 0) - removedCommentCount),
              }
            : post
        )
      );
    },
    []
  );

  const handleCommentDeleteSuccess = useCallback(() => {
    setToast({ message: t('community:comments.deleteSuccess'), variant: 'success' });
  }, [t]);

  const handleCommentError = useCallback(
    (message) => setToast({ message: message || t('api:common.UNKNOWN_ERROR'), variant: 'error' }),
    [t]
  );

  const {
    editingPost,
    handleClosePostForm,
    handleOpenCreatePostForm,
    handleOpenEditPostForm,
    handleSubmitPostForm,
    isModalOpen,
  } = useCommunityPostEditor({
    onEditError: handlePostEditError,
    onPostCreated: handlePostCreated,
    onPostUpdated: handlePostUpdated,
    setPosts,
  });

  const filteredPosts = useMemo(() => {
    if (selectedFilter === 'ALL') return posts;
    if (isOwnProfile) {
      return posts.filter((post) => post.status === selectedFilter);
    }
    return posts.filter((post) => post.groupId === selectedFilter);
  }, [isOwnProfile, posts, selectedFilter]);

  useEffect(() => {
    if (loading || error || isAutoFetchingRef.current || isLoadingMore) return;
    if (filteredPosts.length > 0 || !hasMore || !cursor) return;

    const generation = requestGenerationRef.current;
    isAutoFetchingRef.current = true;

    Promise.resolve()
      .then(() => {
        if (generation !== requestGenerationRef.current) return null;
        setIsAutoFetching(true);
        return fetchNextPage(cursor);
      })
      .then((pageData) => {
        if (!pageData || generation !== requestGenerationRef.current) return;
        if (pageData.nextCursor === cursor) {
          setHasMore(false);
          return;
        }
        handlePageLoaded(pageData);
      })
      .catch((requestError) => {
        if (generation !== requestGenerationRef.current) return;
        setError(requestError?.message || tRef.current('common:loadError'));
      })
      .finally(() => {
        if (generation === requestGenerationRef.current) {
          isAutoFetchingRef.current = false;
          setIsAutoFetching(false);
        }
      });
  }, [
    cursor,
    error,
    fetchNextPage,
    filteredPosts.length,
    handlePageLoaded,
    hasMore,
    isLoadingMore,
    loading,
  ]);

  const handleFilterChange = (value) => {
    if (value === selectedFilter) return;
    setSelectedFilter(value);
    const sectionEl = sectionRef.current;
    if (sectionEl) {
      const scrollMarginTop = Number.parseFloat(getComputedStyle(sectionEl).scrollMarginTop);
      if (sectionEl.getBoundingClientRect().top < scrollMarginTop) {
        sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const groupOptions = groups.map((g) => ({ value: g.id.toString(), label: g.groupName }));

  const postsContent =
    loading || (filteredPosts.length === 0 && hasMore && !error) ? (
      <div className="glass-card profile-posts__loading">
        <div className="app-loading-spinner" />
      </div>
    ) : error ? (
      <EmptyState
        icon="error"
        isError
        description={error}
        actionLabel={t('common:retry')}
        onAction={loadPosts}
      />
    ) : filteredPosts.length === 0 ? (
      isOwnProfile ? (
        <EmptyState
          icon="inbox"
          title={t('community:feed.emptyTitle')}
          description={t('community:feed.emptyMyFeed')}
          onAction={handleOpenCreatePostForm}
          actionVariant="primary"
        />
      ) : (
        <EmptyState
          icon="inbox"
          title={t('community:feed.emptyTitle')}
          description={t('community:feed.emptyGroup')}
        />
      )
    ) : (
      <>
        <div className="profile-posts__list">
          {filteredPosts.map((post) => {
            const mapped = mapPost(post, groups);
            return (
              <PostCard
                key={post.id}
                postId={post.id}
                author={mapped.author}
                group={mapped.groupName}
                createdAt={post.createdAt}
                status={post.status}
                title={post.title}
                content={post.content}
                media={mapped.medias}
                likeCount={post.likeCount}
                commentCount={post.commentCount}
                likedByMe={post.likedByMe}
                onLike={(nextLiked) => handleLikePost(post.id, nextLiked)}
                onCommentCreated={handleCommentCreated}
                onCommentError={handleCommentError}
                onCommentDeleted={handleCommentDeleted}
                onCommentDeleteSuccess={handleCommentDeleteSuccess}
                onEdit={handleOpenEditPostForm}
                onDelete={handleDeletePost}
                onOpenPost={() => onNavigate?.(`/community/posts/${post.id}`)}
                onNavigate={onNavigate}
              />
            );
          })}
        </div>
        <div ref={sentinelRef} className="profile-posts__sentinel" />
        {isLoadingMore && (
          <div className="profile-posts__loading-more">
            <div className="app-loading-spinner" />
          </div>
        )}
      </>
    );

  return (
    <section ref={sectionRef} className="profile-posts" aria-labelledby="profile-posts-title">
      <div className="profile-posts__heading">
        <div className="profile-posts__heading-icon glass-thumb">
          <span className="material-symbols-outlined">article</span>
        </div>
        <h2 id="profile-posts-title" className="text-headline-sm">
          {t('user:posts')}
        </h2>
      </div>

      <div className="profile-posts__content-layout">
        <aside className="profile-posts__sidebar-col">
          {isOwnProfile && (
            <button
              type="button"
              className="btn-primary profile-posts__create-post-btn"
              onClick={handleOpenCreatePostForm}
            >
              <span className="material-symbols-outlined">add</span>
              <span>{t('community:createPost')}</span>
            </button>
          )}
          <FilterSidebar
            filterType={isOwnProfile ? 'status' : 'group'}
            selectedValue={selectedFilter}
            onSelect={handleFilterChange}
            groups={groups}
          />
        </aside>
        <div className="profile-posts__main">{postsContent}</div>
      </div>

      <PostFormModal
        isOpen={isModalOpen}
        onClose={handleClosePostForm}
        onSubmit={handleSubmitPostForm}
        groups={groupOptions}
        initialPost={editingPost}
      />

      <Toast
        message={toast.message}
        variant={toast.variant}
        onDismiss={() => setToast((prev) => ({ ...prev, message: '' }))}
      />
    </section>
  );
}

export default ProfilePosts;
