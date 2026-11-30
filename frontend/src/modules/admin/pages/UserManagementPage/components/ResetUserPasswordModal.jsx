import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminModal from '../../../components/AdminModal/AdminModal';
import { AlertTriangleIcon, KeyIcon } from '../../../components/icons/AdminIcons';
import { resetUserPassword } from '../../../services/adminUserApi';
import { mapUserActionError } from '../../../utils/userActionError';
import styles from './ResetUserPasswordModal.module.css';

export default function ResetUserPasswordModal({ user, onClose, onSuccess }) {
  const { t } = useTranslation('admin');
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedReason = reason.trim();

    if (!trimmedReason) {
      setError(t('users.resetPasswordModal.reasonRequired'));
      return;
    }
    if (trimmedReason.length > 500) {
      setError(t('users.resetPasswordModal.reasonMaxLength'));
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const updatedUser = await resetUserPassword(user.id, trimmedReason);
      onSuccess(updatedUser);
    } catch (err) {
      setError(mapUserActionError(err, t, 'users.resetPasswordModal.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      isOpen={Boolean(user)}
      onClose={onClose}
      closeOnBackdrop
      closeDisabled={submitting}
      closeLabel={t('common.close')}
      titleId="reset-password-modal-title"
      title={t('users.resetPasswordModal.title')}
      subtitle={t('users.resetPasswordModal.subtitle')}
      icon={
        <div className={styles.headerIconWrapper}>
          <KeyIcon size={20} className={styles.headerIcon} />
        </div>
      }
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.body}>
          <div className={styles.targetCard}>
            <span className={styles.targetLabel}>
              {t('users.resetPasswordModal.targetLabel')}:
            </span>
            <span className={styles.targetName}>
              {user.fullName || user.username} (@{user.username}) - #{user.id}
            </span>
            <span className={styles.targetEmail}>{user.email}</span>
          </div>

          <div className={styles.infoBox}>
            <AlertTriangleIcon size={16} className={styles.infoIcon} />
            <p className={styles.infoText}>{t('users.resetPasswordModal.infoText')}</p>
          </div>

          <div className={styles.fieldGroup}>
            <div className={styles.fieldHeader}>
              <label htmlFor="reset-password-reason" className={styles.fieldLabel}>
                {t('users.resetPasswordModal.reasonLabel')}{' '}
                <span className={styles.required}>*</span>
              </label>
              <span className={styles.charCounter}>
                {reason.length}/500 {t('users.resetPasswordModal.charCount')}
              </span>
            </div>
            <textarea
              id="reset-password-reason"
              className={styles.textarea}
              rows={4}
              maxLength={500}
              placeholder={t('users.resetPasswordModal.reasonPlaceholder')}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              disabled={submitting}
              autoFocus // NOSONAR
            />
          </div>

          {error && <div className={styles.errorAlert}>{error}</div>}
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onClose}
            disabled={submitting}
          >
            {t('users.resetPasswordModal.cancelling')}
          </button>
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting || !reason.trim()}
          >
            <KeyIcon size={14} />
            <span>
              {submitting ? t('common.save') : t('users.resetPasswordModal.confirmBtn')}
            </span>
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

ResetUserPasswordModal.propTypes = {
  user: PropTypes.shape({
    id: PropTypes.number.isRequired,
    username: PropTypes.string.isRequired,
    email: PropTypes.string,
    fullName: PropTypes.string,
  }),
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
};
