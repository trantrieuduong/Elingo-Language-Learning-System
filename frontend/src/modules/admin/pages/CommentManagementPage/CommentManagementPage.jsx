import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable/DataTable';
import AdminPagination from '../../components/AdminPagination/AdminPagination';
import { AdminErrorState } from '../../components/Feedback/AdminFeedback';
import AdminToast from '../../components/AdminToast/AdminToast';
import {
  EyeIcon,
  ImageIcon,
  MessageSquareIcon,
  RefreshIcon,
  TrashIcon,
} from '../../components/icons/AdminIcons';
import { searchComments } from '../../services/adminCommunityApi';
import { getAdminErrorMessage } from '../../utils/adminError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { readAdminQueryParams, useAdminQuerySync } from '../../hooks/useAdminQuerySync';
import CommentFilterBar from './components/CommentFilterBar';
import CommentDetailModal from './components/CommentDetailModal';
import CommentDeleteModal from './components/CommentDeleteModal';
import styles from './CommentManagementPage.module.css';

const POST_STATUS_BADGE_MAP = {
  PUBLISHED: styles.badgeGreen,
  NEEDS_REVIEW: styles.badgeAmber,
  PENDING: styles.badgeBlue,
  REJECTED: styles.badgeRed,
  DELETED: styles.badgeMuted,
};

const formatDateTime = (isoString, locale) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const COMMENT_QUERY_SCHEMA = {
  commentId: { defaultValue: '' },
  keyword: { defaultValue: '' },
  postId: { defaultValue: '' },
  userId: { defaultValue: '' },
  parentCommentId: { defaultValue: '' },
  sort: {
    defaultValue: 'createdAt,desc',
    allowedValues: ['createdAt,desc', 'createdAt,asc', 'id,desc', 'id,asc'],
  },
  page: { type: 'page', defaultValue: 1 },
};

export default function CommentManagementPage({ initialCommentId = '', onNavigate }) {
  const { t, i18n } = useTranslation('admin');
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';
  const [initialQuery] = useState(() => readAdminQueryParams(COMMENT_QUERY_SCHEMA));

  const [keyword, setKeyword] = useState(initialQuery.keyword);
  const debouncedKeyword = useDebouncedValue(keyword, 400);
  const [postId, setPostId] = useState(initialQuery.postId);
  const debouncedPostId = useDebouncedValue(postId, 400);
  const [userId, setUserId] = useState(initialQuery.userId);
  const debouncedUserId = useDebouncedValue(userId, 400);
  const [parentCommentId, setParentCommentId] = useState(initialQuery.parentCommentId);
  const debouncedParentCommentId = useDebouncedValue(parentCommentId, 400);
  const [sort, setSort] = useState(initialQuery.sort);

  const [page, setPage] = useState(initialQuery.page);
  const pageSize = 20;

  const [commentData, setCommentData] = useState({
    content: [],
    page: 1,
    size: 20,
    totalElements: 0,
    totalPages: 1,
    isLast: true,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [detailRefreshTick, setDetailRefreshTick] = useState(0);

  const [detailModal, setDetailModal] = useState({
    isOpen: Boolean(initialCommentId || initialQuery.commentId),
    commentId: initialCommentId || initialQuery.commentId || null,
  });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, comment: null });

  useEffect(() => {
    if (initialCommentId) {
      setDetailModal({ isOpen: true, commentId: initialCommentId });
    }
  }, [initialCommentId]);

  const fetchComments = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await searchComments({
        keyword: debouncedKeyword,
        postId: debouncedPostId,
        userId: debouncedUserId,
        parentCommentId: debouncedParentCommentId,
        sort,
        page,
        size: pageSize,
      });
      setCommentData(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    debouncedKeyword,
    debouncedPostId,
    debouncedUserId,
    debouncedParentCommentId,
    sort,
    page,
  ]);

  useAdminQuerySync({
    schema: COMMENT_QUERY_SCHEMA,
    values: {
      commentId: detailModal.isOpen && detailModal.commentId ? String(detailModal.commentId) : '',
      keyword: debouncedKeyword,
      postId: debouncedPostId,
      userId: debouncedUserId,
      parentCommentId: debouncedParentCommentId,
      sort,
      page,
    },
    resetPage: setPage,
    resetDeps: [
      debouncedKeyword,
      debouncedPostId,
      debouncedUserId,
      debouncedParentCommentId,
      sort,
    ],
    onPopState: (next) => {
      setKeyword(next.keyword);
      setPostId(next.postId);
      setUserId(next.userId);
      setParentCommentId(next.parentCommentId);
      setSort(next.sort);
      setPage(next.page);
      setDetailModal({
        isOpen: Boolean(next.commentId),
        commentId: next.commentId || null,
      });
    },
  });

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  const handleResetFilters = () => {
    setKeyword('');
    setPostId('');
    setUserId('');
    setParentCommentId('');
    setSort('createdAt,desc');
    setPage(1);
  };

  const handleDeleteSuccess = () => {
    const deletedComment = deleteModal.comment;
    setDeleteModal({ isOpen: false, comment: null });
    if (
      detailModal.isOpen &&
      deletedComment &&
      String(detailModal.commentId) === String(deletedComment.id)
    ) {
      setDetailModal({ isOpen: false, commentId: null });
    } else if (detailModal.isOpen) {
      setDetailRefreshTick((prev) => prev + 1);
    }
    setToastMessage(t('comments.toast.deleted'));
    void fetchComments(true);
  };

  const columns = useMemo(() => [
    {
      key: 'id',
      dataIndex: 'id',
      title: 'ID',
      width: '72px',
      render: (val) => `#${val}`,
    },
    {
      key: 'content',
      title: t('comments.columns.comment'),
      render: (_, record) => (
        <div className={styles.commentCell}>
          <span className={styles.commentSnippet} title={record.content || ''}>
            {record.content}
          </span>
          {(record.parentCommentId || record.imageUrl) && (
            <div className={styles.commentMetaRow}>
              {record.parentCommentId && (
                <span className={`${styles.badge} ${styles.badgeBlue}`}>
                  {t('comments.badges.replyOf', { id: record.parentCommentId })}
                </span>
              )}
              {record.imageUrl && (
                <span className={`${styles.badge} ${styles.badgeMuted}`}>
                  <ImageIcon size={11} />
                  <span>{t('comments.badges.hasImage')}</span>
                </span>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'author',
      title: t('comments.columns.author'),
      render: (_, record) => (
        <div className={styles.authorCell}>
          <span className={styles.authorName}>{record.author?.username || '—'}</span>
          <span className={styles.mutedMeta}>#{record.author?.id || '—'}</span>
        </div>
      ),
    },
    {
      key: 'post',
      title: t('comments.columns.post'),
      render: (_, record) => (
        <div className={styles.postCell}>
          <div className={styles.postTitleRow}>
            {onNavigate ? (
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => onNavigate(`/admin/posts?postId=${record.postId}`)}
              >
                #{record.postId}
              </button>
            ) : (
              <span className={styles.mutedMeta}>#{record.postId}</span>
            )}
            <span
              className={`${styles.badge} ${
                POST_STATUS_BADGE_MAP[record.postStatus] || styles.badgeMuted
              }`}
            >
              {t(`postModeration.status.${record.postStatus}`, record.postStatus)}
            </span>
          </div>
          <span className={styles.postTitleText} title={record.postTitle || ''}>
            {record.postTitle || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'engagement',
      title: t('comments.columns.engagement'),
      render: (_, record) => (
        <div className={styles.engagementCell}>
          <span>{t('comments.badges.likes', { count: record.likeCount ?? 0 })}</span>
          <span>{t('comments.badges.replies', { count: record.replyCount ?? 0 })}</span>
        </div>
      ),
    },
    {
      key: 'createdAt',
      dataIndex: 'createdAt',
      title: t('comments.columns.createdAt'),
      render: (val) => formatDateTime(val, locale),
    },
    {
      key: 'actions',
      title: t('comments.columns.actions'),
      align: 'right',
      render: (_, record) => (
        <div className={styles.actionGroup}>
          <button
            type="button"
            className={styles.iconBtn}
            title={t('comments.actions.view')}
            aria-label={t('comments.actions.view')}
            onClick={() => setDetailModal({ isOpen: true, commentId: record.id })}
          >
            <EyeIcon size={15} />
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
            title={t('comments.actions.delete')}
            aria-label={t('comments.actions.delete')}
            onClick={() => setDeleteModal({ isOpen: true, comment: record })}
          >
            <TrashIcon size={15} />
          </button>
        </div>
      ),
    },
  ], [t, locale, onNavigate]);

  return (
    <div className={styles.pageContainer}>
      <AdminToast
        message={toastMessage}
        duration={3500}
        onClose={() => setToastMessage(null)}
        closeLabel={t('comments.detail.close')}
      />

      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <div className={styles.titleRow}>
            <MessageSquareIcon size={22} className={styles.headerIcon} />
            <h1 className={styles.title}>{t('comments.title')}</h1>
          </div>
          <p className={styles.subtitle}>{t('comments.subtitle')}</p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => fetchComments(true)}
            disabled={refreshing || loading}
          >
            <RefreshIcon size={15} className={refreshing ? styles.spinning : ''} />
            <span>{t('comments.refresh')}</span>
          </button>
        </div>
      </div>

      <CommentFilterBar
        keyword={keyword}
        onKeywordChange={setKeyword}
        postId={postId}
        onPostIdChange={setPostId}
        userId={userId}
        onUserIdChange={setUserId}
        parentCommentId={parentCommentId}
        onParentCommentIdChange={setParentCommentId}
        sort={sort}
        onSortChange={setSort}
        onReset={handleResetFilters}
        loading={loading || refreshing}
      />

      {error ? (
        <AdminErrorState
          message={getAdminErrorMessage(error, t('feedback.errorDesc'))}
          onRetry={() => fetchComments()}
        />
      ) : (
        <div className={styles.tableSection}>
          <DataTable
            columns={columns}
            data={commentData.content}
            isLoading={loading}
            emptyMessage={t('comments.emptyList')}
          />
          <AdminPagination
            page={page}
            totalPages={commentData.totalPages}
            totalElements={commentData.totalElements}
            isLast={Boolean(commentData.isLast ?? commentData.last)}
            onPageChange={setPage}
            unitLabel={t('comments.commentsCountSuffix')}
            isLoading={loading}
          />
        </div>
      )}

      <CommentDetailModal
        isOpen={detailModal.isOpen}
        commentId={detailModal.commentId}
        refreshTick={detailRefreshTick}
        onClose={() => setDetailModal({ isOpen: false, commentId: null })}
        onOpenDelete={(comment) => setDeleteModal({ isOpen: true, comment })}
        onNavigate={onNavigate}
      />

      <CommentDeleteModal
        isOpen={deleteModal.isOpen}
        comment={deleteModal.comment}
        onClose={() => setDeleteModal({ isOpen: false, comment: null })}
        onSuccess={handleDeleteSuccess}
      />
    </div>
  );
}

CommentManagementPage.propTypes = {
  initialCommentId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onNavigate: PropTypes.func,
};
