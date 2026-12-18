import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminModal from '../../../components/AdminModal/AdminModal';
import AdminPagination from '../../../components/AdminPagination/AdminPagination';
import {
  ExternalLinkIcon,
  MessageSquareIcon,
  TrashIcon,
} from '../../../components/icons/AdminIcons';
import {
  getCommentDetail,
  getCommentReplies,
} from '../../../services/adminCommunityApi';
import { getAdminErrorMessage } from '../../../utils/adminError';
import styles from './CommentDetailModal.module.css';

const POST_STATUS_BADGE_MAP = {
  PUBLISHED: styles.badgeGreen,
  NEEDS_REVIEW: styles.badgeAmber,
  PENDING: styles.badgeBlue,
  REJECTED: styles.badgeRed,
  DELETED: styles.badgeMuted,
};

const formatDateTime = (iso, locale) => {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function CommentDetailModal({
  isOpen,
  commentId,
  refreshTick = 0,
  onClose,
  onOpenDelete,
  onNavigate,
}) {
  const { t, i18n } = useTranslation('admin');
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [replyPage, setReplyPage] = useState(1);
  const [repliesData, setRepliesData] = useState({
    content: [],
    page: 1,
    size: 10,
    totalElements: 0,
    totalPages: 1,
    isLast: true,
  });
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [repliesError, setRepliesError] = useState('');

  useEffect(() => {
    setReplyPage(1);
  }, [commentId]);

  useEffect(() => {
    if (!isOpen || !commentId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    setDetail(null);

    getCommentDetail(commentId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getAdminErrorMessage(err, t('comments.detail.loadError')));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, commentId, refreshTick, t]);

  useEffect(() => {
    if (!isOpen || !detail || detail.parentCommentId || (detail.replyCount || 0) <= 0) {
      return undefined;
    }
    let cancelled = false;
    setRepliesLoading(true);
    setRepliesError('');

    getCommentReplies(detail.id, {
      page: replyPage,
      size: 10,
      sort: 'createdAt,asc',
    })
      .then((data) => {
        if (!cancelled) setRepliesData(data);
      })
      .catch((err) => {
        if (!cancelled) setRepliesError(getAdminErrorMessage(err, t('comments.detail.repliesLoadError')));
      })
      .finally(() => {
        if (!cancelled) setRepliesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, detail, replyPage, refreshTick, t]);

  if (!isOpen) return null;

  const handleOpenPostInModeration = () => {
    if (!detail?.post?.id || !onNavigate) return;
    onClose();
    onNavigate(`/admin/posts?postId=${detail.post.id}`);
  };

  const footer = (
    <>
      <button type="button" className={styles.cancelBtn} onClick={onClose}>
        {t('comments.detail.close')}
      </button>
      {!loading && !error && detail && (
        <button
          type="button"
          className={styles.deleteBtn}
          onClick={() => onOpenDelete(detail)}
        >
          <TrashIcon size={15} />
          <span>{t('comments.actions.delete')}</span>
        </button>
      )}
    </>
  );

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      wide
      title={`${t('comments.detail.title')} #${commentId}`}
      subtitle={t('comments.detail.subtitle')}
      icon={<MessageSquareIcon size={20} className={styles.headerIcon} />}
      closeLabel={t('comments.detail.close')}
      footer={footer}
    >
      <div className={styles.modalBody}>
        {loading && <div className={styles.loadingText}>{t('feedback.loadingList')}</div>}
        {error && <div className={styles.errorAlert}>{error}</div>}

        {!loading && !error && detail && (
          <>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionTitle}>{t('comments.detail.commentSection')}</span>
              {detail.parentCommentId && (
                <span className={`${styles.badge} ${styles.badgeBlue}`}>
                  {t('comments.badges.replyOf', { id: detail.parentCommentId })}
                </span>
              )}
            </div>

            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>{t('comments.columns.author')}</span>
                <span className={styles.detailValue}>
                  {detail.author?.username || '—'} (#{detail.author?.id || '—'})
                </span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>{t('comments.columns.engagement')}</span>
                <span className={styles.detailValue}>
                  {t('comments.badges.likes', { count: detail.likeCount ?? 0 })} ·{' '}
                  {t('comments.badges.replies', { count: detail.replyCount ?? 0 })}
                </span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>{t('comments.columns.createdAt')}</span>
                <span className={styles.detailValue}>{formatDateTime(detail.createdAt, locale)}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>{t('comments.detail.updatedAt')}</span>
                <span className={styles.detailValue}>{formatDateTime(detail.updatedAt, locale)}</span>
              </div>
            </div>

            <div className={styles.contentBox}>
              <p className={styles.textContent}>{detail.content}</p>
              {detail.imageUrl && (
                <a
                  href={detail.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.commentImageLink}
                >
                  <img
                    src={detail.imageUrl}
                    alt={t('comments.detail.imageAlt')}
                    className={styles.commentImage}
                  />
                </a>
              )}
            </div>

            {detail.parentComment && (
              <>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>
                    {t('comments.detail.parentCommentSection')} (#{detail.parentComment.id})
                  </span>
                  <span className={styles.replyTime}>
                    {formatDateTime(detail.parentComment.createdAt, locale)}
                  </span>
                </div>
                <div className={styles.contentBox}>
                  <span className={styles.replyAuthor}>
                    {detail.parentComment.author?.username || '—'} (#{detail.parentComment.author?.id || '—'})
                  </span>
                  <p className={styles.textContent}>{detail.parentComment.content}</p>
                  {detail.parentComment.imageUrl && (
                    <a
                      href={detail.parentComment.imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.commentImageLink}
                    >
                      <img
                        src={detail.parentComment.imageUrl}
                        alt={t('comments.detail.imageAlt')}
                        className={styles.commentImage}
                      />
                    </a>
                  )}
                </div>
              </>
            )}

            {detail.post && (
              <>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>
                    {t('comments.detail.postSection')} (#{detail.post.id})
                  </span>
                  {onNavigate && (
                    <button
                      type="button"
                      className={styles.linkActionBtn}
                      onClick={handleOpenPostInModeration}
                    >
                      <span>{t('comments.actions.openPostInModeration')}</span>
                      <ExternalLinkIcon size={12} />
                    </button>
                  )}
                </div>

                <div className={styles.detailGrid}>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>{t('comments.detail.postAuthor')}</span>
                    <span className={styles.detailValue}>
                      {detail.post.author?.username || '—'} (#{detail.post.author?.id || '—'})
                    </span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>{t('comments.detail.postGroup')}</span>
                    <span className={styles.detailValue}>{detail.post.groupName || '—'}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>{t('comments.detail.postStatus')}</span>
                    <div>
                      <span
                        className={`${styles.badge} ${
                          POST_STATUS_BADGE_MAP[detail.post.status] || styles.badgeMuted
                        }`}
                      >
                        {t(`postModeration.status.${detail.post.status}`, detail.post.status)}
                      </span>
                    </div>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>{t('comments.detail.postEngagement')}</span>
                    <span className={styles.detailValue}>
                      {t('comments.badges.likes', { count: detail.post.likeCount ?? 0 })} ·{' '}
                      {t('comments.badges.replies', { count: detail.post.commentCount ?? 0 })}
                    </span>
                  </div>
                </div>

                <div className={styles.contentBox}>
                  <h3 className={styles.postTitle}>{detail.post.title}</h3>
                  <p className={styles.textContent}>{detail.post.content}</p>
                </div>

                {Array.isArray(detail.post.medias) && detail.post.medias.length > 0 && (
                  <>
                    <div className={styles.sectionHeader}>
                      <span className={styles.sectionTitle}>{t('comments.detail.postMediaSection')}</span>
                    </div>
                    <div className={styles.mediaGrid}>
                      {detail.post.medias.map((media, idx) => (
                        <div key={`${media.mediaUrl}-${idx}`} className={styles.mediaCard}>
                          {media.mediaType === 'VIDEO' ? (
                            <video className={styles.mediaVideo} controls src={media.mediaUrl}>
                              <track kind="captions" />
                            </video>
                          ) : (
                            <a href={media.mediaUrl} target="_blank" rel="noopener noreferrer">
                              <img
                                className={styles.mediaImage}
                                src={media.mediaUrl}
                                alt={detail.post.title}
                              />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {!detail.parentCommentId && (detail.replyCount || 0) > 0 && (
              <>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>
                    {t('comments.detail.repliesSection')} ({detail.replyCount})
                  </span>
                </div>

                {repliesLoading && <div className={styles.loadingText}>{t('feedback.loadingList')}</div>}
                {repliesError && <div className={styles.errorAlert}>{repliesError}</div>}

                {!repliesLoading && !repliesError && (
                  <>
                    {repliesData.content.length === 0 ? (
                      <p className={styles.emptyNote}>{t('comments.detail.noReplies')}</p>
                    ) : (
                      <div className={styles.replyList}>
                        {repliesData.content.map((reply) => (
                          <div key={reply.id} className={styles.replyItem}>
                            <div className={styles.replyTop}>
                              <div className={styles.replyMeta}>
                                <span className={styles.replyAuthor}>
                                  #{reply.id} · {reply.author?.username || '—'} (#{reply.author?.id || '—'})
                                </span>
                                <span className={styles.replyTime}>
                                  {formatDateTime(reply.createdAt, locale)}
                                </span>
                              </div>
                              <div className={styles.replyActions}>
                                <span className={`${styles.badge} ${styles.badgeMuted}`}>
                                  {t('comments.badges.likes', { count: reply.likeCount ?? 0 })}
                                </span>
                                <button
                                  type="button"
                                  className={styles.inlineDeleteBtn}
                                  onClick={() => onOpenDelete(reply)}
                                >
                                  <TrashIcon size={12} />
                                  <span>{t('comments.actions.delete')}</span>
                                </button>
                              </div>
                            </div>
                            <p className={styles.textContent}>{reply.content}</p>
                            {reply.imageUrl && (
                              <a
                                href={reply.imageUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.commentImageLink}
                              >
                                <img
                                  src={reply.imageUrl}
                                  alt={t('comments.detail.imageAlt')}
                                  className={styles.commentImage}
                                />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {repliesData.totalPages > 1 && (
                      <AdminPagination
                        page={replyPage}
                        totalPages={repliesData.totalPages}
                        totalElements={repliesData.totalElements}
                        isLast={Boolean(repliesData.isLast ?? repliesData.last)}
                        onPageChange={setReplyPage}
                        unitLabel={t('comments.detail.repliesCountSuffix')}
                        isLoading={repliesLoading}
                      />
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </AdminModal>
  );
}

CommentDetailModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  commentId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  refreshTick: PropTypes.number,
  onClose: PropTypes.func.isRequired,
  onOpenDelete: PropTypes.func.isRequired,
  onNavigate: PropTypes.func,
};
