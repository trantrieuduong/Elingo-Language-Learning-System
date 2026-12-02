import { useTranslation } from 'react-i18next';
import PostCardLikeButton from './PostCardLikeButton';
import './PostCardActions.css';

function PostCardActions({
  onLike,
  isCommentOpen,
  onCommentToggle,
  isPostUnpublished = false,
  isAuthRequired = false,
  isLikePending = false,
  isLiked,
}) {
  const { t } = useTranslation();
  const isDisabled = isPostUnpublished || isAuthRequired;
  const disabledTitle = isPostUnpublished
    ? t('community:postCard.cannotInteractUnpublished')
    : isAuthRequired
      ? t('community:postCard.loginToInteract')
      : undefined;

  return (
    <div className="post-card-actions">
      <PostCardLikeButton
        isLiked={isLiked}
        onLike={onLike}
        isPending={isDisabled || isLikePending}
        title={disabledTitle}
      />

      <button
        type="button"
        disabled={isDisabled}
        onClick={onCommentToggle}
        title={disabledTitle}
        className={`post-card-actions__btn ${
          isDisabled ? 'post-card-actions__btn--disabled' : ''
        }`}
      >
        <span className="material-symbols-outlined post-card-actions__icon">chat_bubble</span>
        <span>{t('community:postCard.comment')}</span>
      </button>
    </div>
  );
}

export default PostCardActions;
