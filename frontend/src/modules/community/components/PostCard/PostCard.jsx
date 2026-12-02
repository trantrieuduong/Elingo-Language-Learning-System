import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../../context/AuthContext';
import PostCardHeader from '../PostCardHeader/PostCardHeader';
import PostCardContent from '../PostCardContent/PostCardContent';
import PostCardMedia from '../PostCardMedia/PostCardMedia';
import PostCardStats from '../PostCardStats/PostCardStats';
import PostCardActions from '../PostCardActions/PostCardActions';
import PostCardCommentInput from '../PostCardCommentInput/PostCardCommentInput';
import PostComments from '../PostComments/PostComments';
import useCommunityComments from '../../hooks/useCommunityComments';
import OptionsModal from '../../../../components/OptionsModal/OptionsModal';
import ConfirmModal from '../../../../components/ConfirmModal/ConfirmModal';
import Toast from '../../../../components/Toast/Toast';
import ReportModal from '../../../report/components/ReportModal/ReportModal';
import { useReportModal } from '../../../report/hooks/useReportModal';
import './PostCard.css';

/**
 * @param {Object} author - Thông tin tác giả ({ id, fullName, username, avatarUrl })
 * @param {Array} media - Danh sách media (ảnh, video)
 */
function PostCard({
  postId,
  author,
  group,
  createdAt,
  status,
  title,
  content,
  media = [],
  likeCount = 0,
  commentCount = 0,
  likedByMe = false,
  onLike,
  onCommentCreated,
  onCommentError,
  onCommentDeleted,
  onCommentDeleteSuccess,
  onEdit,
  onDelete,
  onOpenPost,
  onNavigate,
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(likedByMe);
  const [isCommentOpen, setIsCommentOpen] = useState(false);
  const [isLikePending, setIsLikePending] = useState(false);
  const [commentScrollToTopTrigger, setCommentScrollToTopTrigger] = useState(0);
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
  const { isReportOpen, targetType, targetId, targetLabel, openReport, closeReport } =
    useReportModal();
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [optionsToast, setOptionsToast] = useState({ message: '', variant: 'success' });
  const handleCommentUpdated = useCallback(
    () =>
      setOptionsToast({
        message: t('community:comments.updateSuccess'),
        variant: 'success',
      }),
    [t]
  );
  const {
    comments,
    hasMore: hasMoreComments,
    isLoadingFirstPage: isLoadingFirstPageComments,
    isLoadingMore: isLoadingMoreComments,
    loadError: commentsError,
    loadComments,
    repliesByCommentId,
    handleCreateComment,
    handleCreateReply,
    handleUpdateComment,
    handleDeleteComment,
    handleLikeComment,
    handleLoadReplies,
    handleLoadComments,
    handleLoadMoreComments,
  } = useCommunityComments({
    postId,
    onCommentCreated,
    onCommentError,
    onCommentLikeError: onCommentError,
    onCommentUpdated: handleCommentUpdated,
    onCommentDeleted,
    onCommentDeleteSuccess,
  });

  const isPublished = status === 'PUBLISHED';
  const isAuthenticated = Boolean(user?.id);
  const isOwnPost = Boolean(user?.id && author?.id) && String(user.id) === String(author.id);

  const displayedLikeCount = likeCount + (isLiked ? 1 : 0) - (likedByMe ? 1 : 0);

  const handleLike = async () => {
    if (!isAuthenticated || !isPublished || isLikePending || !onLike) return;

    const previousLiked = isLiked;
    const nextLiked = !previousLiked;
    setIsLiked(nextLiked);

    setIsLikePending(true);
    try {
      const succeeded = await onLike(nextLiked);
      if (succeeded === false) setIsLiked(previousLiked);
    } catch {
      setIsLiked(previousLiked);
    } finally {
      setIsLikePending(false);
    }
  };

  const handleCommentToggle = () => {
    if (!isAuthenticated || !isPublished) return;
    if (isCommentOpen) {
      setIsCommentOpen(false);
      return;
    }

    setIsCommentOpen(true);
    handleLoadComments();
  };

  const handleCommentSubmit = async (newComment, imageFile) => {
    const created = await handleCreateComment(newComment, imageFile);
    if (created) {
      setCommentScrollToTopTrigger((prev) => prev + 1);
    }
    return created;
  };

  const handleConfirmDelete = async () => {
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(postId);
      setIsDeleteConfirmOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyPostLink = async () => {
    try {
      const postUrl = new URL(
        `/community/posts/${encodeURIComponent(postId)}`,
        window.location.origin
      ).toString();
      await navigator.clipboard.writeText(postUrl);
      setOptionsToast({ message: t('community:postCard.postLinkCopied'), variant: 'success' });
    } catch {
      setOptionsToast({ message: t('community:postCard.copyPostLinkFailed'), variant: 'error' });
    }
  };

  const postOptions = [
    ...(isOwnPost
      ? [
          {
            id: 'edit-post',
            label: t('community:postCard.editPost'),
            icon: 'edit',
            onSelect: () => onEdit(postId),
          },
          {
            id: 'delete-post',
            label: t('community:postCard.deletePost'),
            icon: 'delete',
            variant: 'danger',
            onSelect: () => setIsDeleteConfirmOpen(true),
          },
        ]
      : []),
    {
      id: 'copy-post-link',
      label: t('community:postCard.copyPostLink'),
      icon: 'content_copy',
      onSelect: handleCopyPostLink,
    },
    ...(!isOwnPost && user?.id
      ? [
          {
            id: 'report-post',
            label: t('report:report'),
            icon: 'flag',
            onSelect: () =>
              openReport({
                targetType: 'POST',
                targetId: postId,
                targetLabel: title,
              }),
          },
        ]
      : []),
  ];

  return (
    <article className="post-card glass-card">
      <div className="post-card__body">
        <PostCardHeader
          author={author}
          group={group}
          createdAt={createdAt}
          status={status}
          onAuthorClick={() => {
            const authorId = author?.id;
            if (authorId && onNavigate) {
              onNavigate(`/profile/${authorId}`);
            }
          }}
          onOptionsClick={isAuthenticated ? () => setIsOptionsModalOpen(true) : undefined}
        />

        <PostCardContent title={title} content={content} onOpenPost={onOpenPost} />
      </div>

      <PostCardMedia media={media} />

      <div className="post-card__footer">
        <PostCardStats
          likeCount={displayedLikeCount}
          commentCount={commentCount}
          onCommentClick={handleCommentToggle}
        />

        <PostCardActions
          isLiked={isLiked}
          onLike={handleLike}
          isCommentOpen={isCommentOpen}
          onCommentToggle={handleCommentToggle}
          isPostUnpublished={!isPublished}
          isAuthRequired={!isAuthenticated}
          isLikePending={isLikePending}
        />

        {isCommentOpen && (
          <div className="post-card__comments">
            <PostComments
              comments={comments}
              hasMore={hasMoreComments}
              currentUserId={user?.id}
              onCommentError={onCommentError}
              isLoadingFirstPage={isLoadingFirstPageComments}
              isLoadingMore={isLoadingMoreComments}
              error={commentsError}
              onLoadMore={handleLoadMoreComments}
              onRetry={comments.length > 0 ? handleLoadMoreComments : () => loadComments()}
              onUpdateComment={handleUpdateComment}
              onDeleteComment={handleDeleteComment}
              onLikeComment={handleLikeComment}
              onLoadReplies={handleLoadReplies}
              onCreateReply={handleCreateReply}
              onReportComment={openReport}
              onAuthorClick={(targetUserId) => {
                if (targetUserId && onNavigate) {
                  onNavigate(`/profile/${targetUserId}`);
                }
              }}
              repliesByCommentId={repliesByCommentId}
              avatarUrl={user?.avatarUrl}
              userName={user?.fullName}
              scrollToTopTrigger={commentScrollToTopTrigger}
            />
            <PostCardCommentInput
              avatarUrl={user?.avatarUrl}
              userName={user?.fullName}
              onCommentError={onCommentError}
              onSubmit={handleCommentSubmit}
            />
          </div>
        )}
      </div>
      {isAuthenticated && isOptionsModalOpen && (
        <OptionsModal
          isOpen={isOptionsModalOpen}
          title={t('community:postCard.postOptionsTitle')}
          options={postOptions}
          onClose={() => setIsOptionsModalOpen(false)}
        />
      )}
      <ReportModal
        isOpen={isReportOpen}
        targetType={targetType}
        targetId={targetId}
        targetLabel={targetLabel}
        onClose={closeReport}
        onSuccess={() => {
          setOptionsToast({
            message: t('report:successMessage'),
            variant: 'success',
          });
        }}
      />
      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title={t('community:postCard.deleteConfirmTitle')}
        message={t('community:postCard.deleteConfirmMessage')}
        confirmText={t('common:delete')}
        cancelText={t('common:cancel')}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        isDanger
        isLoading={isDeleting}
      />
      <Toast
        message={optionsToast.message}
        variant={optionsToast.variant}
        onDismiss={() => setOptionsToast((previousToast) => ({ ...previousToast, message: '' }))}
      />
    </article>
  );
}

export default PostCard;
