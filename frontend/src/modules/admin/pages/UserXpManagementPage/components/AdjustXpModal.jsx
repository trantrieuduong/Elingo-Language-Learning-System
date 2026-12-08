import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminModal from '../../../components/AdminModal/AdminModal';
import { TrendingUpIcon } from '../../../components/icons/AdminIcons';
import { getAdminErrorMessage } from '../../../utils/adminError';
import styles from './AdjustXpModal.module.css';

export default function AdjustXpModal({
  isOpen,
  userId,
  username,
  currentXp,
  onClose,
  onConfirm,
}) {
  const { t } = useTranslation('admin');
  const [amountInput, setAmountInput] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setAmountInput('');
      setReason('');
      setError('');
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const parsedAmount = Number(amountInput);
  const isValidInteger =
    amountInput.trim() !== '' &&
    Number.isInteger(parsedAmount) &&
    parsedAmount !== 0 &&
    parsedAmount >= -100000 &&
    parsedAmount <= 100000;

  const projectedXp = isValidInteger ? currentXp + parsedAmount : currentXp;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidInteger) {
      setError(t('userXp.adjustModal.validation.amountInvalid'));
      return;
    }
    if (projectedXp < 0) {
      setError(t('userXp.adjustModal.validation.insufficientXp', { currentXp }));
      return;
    }
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError(t('userXp.adjustModal.validation.reasonRequired'));
      return;
    }
    if (trimmedReason.length > 500) {
      setError(t('userXp.adjustModal.validation.reasonMaxLength'));
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onConfirm({ amount: parsedAmount, reason: trimmedReason });
    } catch (err) {
      const errorCode = err?.response?.data?.error?.code;
      const mappedError = errorCode ? t(`userXp.adjustModal.errors.${errorCode}`, { defaultValue: '' }) : '';
      setError(mappedError || getAdminErrorMessage(err, t('userXp.adjustModal.errors.fallback')));
    } finally {
      setSubmitting(false);
    }
  };

  const targetDisplay = username ? `${username} (#${userId})` : `#${userId}`;

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('userXp.adjustModal.title')}
      subtitle={t('userXp.adjustModal.subtitle', { target: targetDisplay })}
      icon={<TrendingUpIcon size={20} className={styles.headerIcon} />}
      closeLabel={t('userXp.adjustModal.close')}
      closeDisabled={submitting}
      titleId="adjust-xp-modal-title"
    >
      <form onSubmit={handleSubmit}>
        <div className={styles.modalBody}>
          {error && <div className={styles.errorAlert}>{error}</div>}

          <div className={styles.summaryGrid}>
            <div className={styles.summaryBox}>
              <span className={styles.summaryLabel}>{t('userXp.adjustModal.currentXpLabel')}</span>
              <span className={styles.summaryValue}>{currentXp.toLocaleString()} XP</span>
            </div>
            <div className={styles.summaryBox}>
              <span className={styles.summaryLabel}>{t('userXp.adjustModal.previewXpLabel')}</span>
              <span
                className={`${styles.summaryValue} ${
                  projectedXp < 0
                    ? styles.valueDanger
                    : isValidInteger && parsedAmount > 0
                      ? styles.valuePositive
                      : isValidInteger && parsedAmount < 0
                        ? styles.valueNegative
                        : ''
                }`}
              >
                {projectedXp.toLocaleString()} XP
              </span>
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="adjust-xp-amount" className={styles.formLabel}>
              {t('userXp.adjustModal.amountLabel')}
              <span className={styles.requiredMark}>*</span>
            </label>
            <input
              id="adjust-xp-amount"
              type="number"
              step="1"
              min="-100000"
              max="100000"
              className={styles.input}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder={t('userXp.adjustModal.amountPlaceholder')}
            />
            <span className={styles.hintText}>{t('userXp.adjustModal.amountHint')}</span>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="adjust-xp-reason" className={styles.formLabel}>
              {t('userXp.adjustModal.reasonLabel')}
              <span className={styles.requiredMark}>*</span>
            </label>
            <textarea
              id="adjust-xp-reason"
              className={styles.textarea}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('userXp.adjustModal.reasonPlaceholder')}
            />
            <span className={styles.charCount}>{reason.length}/500</span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onClose}
            disabled={submitting}
          >
            {t('userXp.adjustModal.cancel')}
          </button>
          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            {submitting ? t('userXp.adjustModal.submitting') : t('userXp.adjustModal.submit')}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

AdjustXpModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  userId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  username: PropTypes.string,
  currentXp: PropTypes.number.isRequired,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};
