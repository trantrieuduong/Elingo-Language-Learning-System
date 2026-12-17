import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminFilterBar, {
  AdminFilterNumber,
  AdminFilterSearch,
} from '../../../components/AdminFilterBar/AdminFilterBar';

export default function CommentFilterBar({
  keyword,
  onKeywordChange,
  postId,
  onPostIdChange,
  userId,
  onUserIdChange,
  parentCommentId,
  onParentCommentIdChange,
  sort,
  onSortChange,
  onReset,
  loading = false,
}) {
  const { t } = useTranslation('admin');

  const sortOptions = [
    { value: 'createdAt,desc', label: t('comments.filter.sortCreatedDesc') },
    { value: 'createdAt,asc', label: t('comments.filter.sortCreatedAsc') },
    { value: 'id,desc', label: t('comments.filter.sortIdDesc') },
    { value: 'id,asc', label: t('comments.filter.sortIdAsc') },
  ];

  return (
    <AdminFilterBar
      showDateRange={false}
      showSort
      sortValue={sort}
      onSortChange={onSortChange}
      sortLabel={t('comments.filter.sortLabel')}
      sortOptions={sortOptions}
      resetLabel={t('common.clearFilters')}
      onReset={onReset}
      loading={loading}
    >
      <AdminFilterSearch
        label={t('comments.filter.keywordPlaceholder')}
        value={keyword}
        onChange={onKeywordChange}
        placeholder={t('comments.filter.keywordPlaceholder')}
      />
      <AdminFilterNumber
        label={t('comments.filter.postIdPlaceholder')}
        value={postId}
        onChange={onPostIdChange}
        placeholder={t('comments.filter.postIdPlaceholder')}
      />
      <AdminFilterNumber
        label={t('comments.filter.userIdPlaceholder')}
        value={userId}
        onChange={onUserIdChange}
        placeholder={t('comments.filter.userIdPlaceholder')}
      />
      <AdminFilterNumber
        label={t('comments.filter.parentCommentIdPlaceholder')}
        value={parentCommentId}
        onChange={onParentCommentIdChange}
        placeholder={t('comments.filter.parentCommentIdPlaceholder')}
      />
    </AdminFilterBar>
  );
}

CommentFilterBar.propTypes = {
  keyword: PropTypes.string.isRequired,
  onKeywordChange: PropTypes.func.isRequired,
  postId: PropTypes.string.isRequired,
  onPostIdChange: PropTypes.func.isRequired,
  userId: PropTypes.string.isRequired,
  onUserIdChange: PropTypes.func.isRequired,
  parentCommentId: PropTypes.string.isRequired,
  onParentCommentIdChange: PropTypes.func.isRequired,
  sort: PropTypes.string.isRequired,
  onSortChange: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
  loading: PropTypes.bool,
};
