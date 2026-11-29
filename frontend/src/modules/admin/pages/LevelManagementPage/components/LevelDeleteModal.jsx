import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminModal from '../../../components/AdminModal/AdminModal';
import modalStyles from '../../../components/AdminModal/AdminModal.module.css';
import { AlertTriangleIcon } from '../../../components/icons/AdminIcons';
import { deleteLevel } from '../../../services/adminGamificationApi';
import styles from '../LevelManagementPage.module.css';

export default function LevelDeleteModal({ isOpen, level, onClose, onDeleted }) {
  const { t, i18n } = useTranslation('admin');
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
    }
  }, [isOpen, level]);

  const handleConfirm = async () => {
    if (!level) return;
    try {
      setSubmitting(true);
      setErrorMsg('');
      await deleteLevel(level.levelNo);
      onDeleted(level.levelNo);
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.response?.data?.error?.message ||
          err?.message ||
          t('levels.delete.submitError')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('levels.delete.title')}
      subtitle={t('levels.delete.subtitle')}
      icon={<AlertTriangleIcon size={20} className={modalStyles.iconRed} />}
      closeLabel={t('levels.form.close')}
      closeDisabled={submitting}
      titleId="level-delete-modal-title"
      footer={
        <>
          <button
            type="button"
            className={modalStyles.cancelBtn}
            onClick={onClose}
            disabled={submitting}
          >
            {t('levels.delete.cancel')}
          </button>
          <button
            type="button"
            className={modalStyles.rejectBtn}
            onClick={handleConfirm}
            disabled={submitting}
          >
            {submitting ? t('levels.delete.submitting') : t('levels.delete.confirm')}
          </button>
        </>
      }
    >
      <div className={modalStyles.modalBody}>
        {errorMsg && <div className={modalStyles.errorAlert}>{errorMsg}</div>}
        <p className={styles.confirmText}>
          {t('levels.delete.confirmMessage', {
            levelNo: level?.levelNo ?? '',
            xp:
              level?.requiredXp !== undefined && level?.requiredXp !== null
                ? Number(level.requiredXp).toLocaleString(locale)
                : '0',
          })}
        </p>
      </div>
    </AdminModal>
  );
}

LevelDeleteModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  level: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onDeleted: PropTypes.func.isRequired,
};
