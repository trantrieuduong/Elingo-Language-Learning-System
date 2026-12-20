import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminDecisionModal from '../../../components/AdminModal/AdminDecisionModal';
import { deleteAdminComment } from '../../../services/adminCommunityApi';

export default function CommentDeleteModal({
  isOpen,
  comment,
  onClose,
  onSuccess,
}) {
  const { t } = useTranslation('admin');

  if (!isOpen || !comment) return null;

  const handleConfirm = async (reason) => {
    await deleteAdminComment(comment.id, reason);
    onSuccess();
  };

  return (
    <AdminDecisionModal
      isOpen={isOpen}
      isReject
      resetKey={comment.id}
      title={t('comments.delete.title')}
      subtitle={t('comments.delete.subtitle', { id: comment.id })}
      closeLabel={t('comments.detail.close')}
      noteInputId="comment-delete-reason"
      noteLabel={t('comments.delete.reasonLabel')}
      notePlaceholder={t('comments.delete.reasonPlaceholder')}
      noteRequiredMessage={t('comments.delete.reasonRequired')}
      submitErrorFallback={t('comments.delete.submitError')}
      cancelLabel={t('comments.delete.cancel')}
      submitLabel={t('comments.delete.confirm')}
      submittingLabel={t('comments.delete.submitting')}
      onClose={onClose}
      onConfirm={handleConfirm}
    />
  );
}

CommentDeleteModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  comment: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
};
