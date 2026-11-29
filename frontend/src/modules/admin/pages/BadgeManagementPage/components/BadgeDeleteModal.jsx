import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminModal from '../../../components/AdminModal/AdminModal';
import modalStyles from '../../../components/AdminModal/AdminModal.module.css';
import { AlertTriangleIcon } from '../../../components/icons/AdminIcons';
import { deleteBadge } from '../../../services/adminGamificationApi';
import styles from '../BadgeManagementPage.module.css';

export default function BadgeDeleteModal({ isOpen, badge, onClose, onDeleted }) {
  const { t } = useTranslation('admin');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
    }
  }, [isOpen, badge]);

  const handleConfirm = async () => {
    if (!badge) return;
    try {
      setSubmitting(true);
      setErrorMsg('');
      await deleteBadge(badge.id);
      onDeleted(badge);
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.response?.data?.error?.message ||
          err?.message ||
          t('badges.delete.submitError')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('badges.delete.title')}
      subtitle={t('badges.delete.subtitle')}
      icon={<AlertTriangleIcon size={20} className={modalStyles.iconRed} />}
      closeLabel={t('badges.form.close')}
      closeDisabled={submitting}
      titleId="badge-delete-modal-title"
      footer={
        <>
          <button
            type="button"
            className={modalStyles.cancelBtn}
            onClick={onClose}
            disabled={submitting}
          >
            {t('badges.delete.cancel')}
          </button>
          <button
            type="button"
            className={modalStyles.rejectBtn}
            onClick={handleConfirm}
            disabled={submitting}
          >
            {submitting ? t('badges.delete.submitting') : t('badges.delete.confirm')}
          </button>
        </>
      }
    >
      <div className={modalStyles.modalBody}>
        {errorMsg && <div className={modalStyles.errorAlert}>{errorMsg}</div>}
        <p className={styles.confirmText}>
          {t('badges.delete.confirmMessage', {
            name: badge?.name || '',
            code: badge?.code || '',
          })}
        </p>
      </div>
    </AdminModal>
  );
}

BadgeDeleteModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  badge: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onDeleted: PropTypes.func.isRequired,
};
