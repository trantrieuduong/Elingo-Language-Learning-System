import React, { useState, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminModal from '../../../components/AdminModal/AdminModal';
import modalStyles from '../../../components/AdminModal/AdminModal.module.css';
import { TrendingUpIcon } from '../../../components/icons/AdminIcons';
import { createLevel, updateLevel } from '../../../services/adminGamificationApi';
import styles from '../LevelManagementPage.module.css';

export default function LevelFormModal({ isOpen, level, levels = [], onClose, onSaved }) {
  const { t } = useTranslation('admin');
  const isEdit = Boolean(level);
  const isDefaultLevel = isEdit && Number(level?.levelNo) === 1;

  const [requiredXp, setRequiredXp] = useState('');
  const [title, setTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (level) {
      setRequiredXp(
        level.requiredXp !== undefined && level.requiredXp !== null
          ? String(level.requiredXp)
          : '0'
      );
      setTitle(level.title || '');
    } else {
      const sorted = [...levels].sort((a, b) => Number(a.levelNo) - Number(b.levelNo));
      const lastLevel = sorted[sorted.length - 1];
      const suggestedXp = lastLevel ? Number(lastLevel.requiredXp) + 100 : 0;
      setRequiredXp(String(suggestedXp));
      setTitle('');
    }
  }, [isOpen, level, levels]);

  const xpRangeHint = useMemo(() => {
    if (isDefaultLevel) return '';
    const sorted = [...levels].sort((a, b) => Number(a.levelNo) - Number(b.levelNo));
    if (!isEdit) {
      const prev = sorted[sorted.length - 1];
      return prev ? `> ${Number(prev.requiredXp).toLocaleString()} XP` : '>= 0 XP';
    }
    const idx = sorted.findIndex((item) => Number(item.levelNo) === Number(level?.levelNo));
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const next = idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null;
    if (prev && next) {
      return `${Number(prev.requiredXp).toLocaleString()} < XP < ${Number(next.requiredXp).toLocaleString()}`;
    }
    if (prev) {
      return `> ${Number(prev.requiredXp).toLocaleString()} XP`;
    }
    return '>= 0 XP';
  }, [isDefaultLevel, isEdit, level, levels]);

  const validate = () => {
    if (!isDefaultLevel) {
      if (requiredXp === '' || requiredXp === null) {
        return t('levels.form.validation.xpRequired');
      }
      const parsedXp = Number(requiredXp);
      if (!Number.isInteger(parsedXp) || parsedXp < 0) {
        return t('levels.form.validation.xpInteger');
      }
    }
    if (title.trim().length > 100) {
      return t('levels.form.validation.titleMaxLength');
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');
      const payload = {
        requiredXp: isDefaultLevel ? Number(level.requiredXp) : Number(requiredXp),
        title: title.trim() || null,
      };
      const saved = isEdit
        ? await updateLevel(level.levelNo, payload)
        : await createLevel(payload);
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.response?.data?.error?.message ||
          err?.message ||
          t('levels.form.submitError')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isEdit
          ? t('levels.form.editTitle', { levelNo: level?.levelNo })
          : t('levels.form.createTitle')
      }
      subtitle={isEdit ? t('levels.form.editSubtitle') : t('levels.form.createSubtitle')}
      icon={<TrendingUpIcon size={20} className={modalStyles.headerIcon} />}
      closeLabel={t('levels.form.close')}
      closeDisabled={submitting}
      titleId="level-form-modal-title"
    >
      <form onSubmit={handleSubmit}>
        <div className={modalStyles.modalBody}>
          {errorMsg && <div className={modalStyles.errorAlert}>{errorMsg}</div>}

          <div className={modalStyles.formGroup}>
            <label htmlFor="level-required-xp" className={modalStyles.formLabel}>
              {t('levels.form.requiredXpLabel')}
              <span className={modalStyles.requiredMark}>*</span>
            </label>
            <input
              id="level-required-xp"
              type="number"
              min="0"
              step="1"
              className={styles.formInput}
              value={requiredXp}
              onChange={(e) => setRequiredXp(e.target.value)}
              placeholder={t('levels.form.requiredXpPlaceholder')}
              disabled={submitting || isDefaultLevel}
            />
            {isDefaultLevel ? (
              <p className={styles.formHint}>{t('levels.form.requiredXpDefaultHint')}</p>
            ) : (
              xpRangeHint && (
                <p className={styles.formHint}>
                  {t('levels.form.requiredXpRangeHint', { hint: xpRangeHint })}
                </p>
              )
            )}
          </div>

          <div className={modalStyles.formGroup}>
            <label htmlFor="level-title-input" className={modalStyles.formLabel}>
              {t('levels.form.titleLabel')}
            </label>
            <input
              id="level-title-input"
              type="text"
              maxLength={100}
              className={styles.formInput}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('levels.form.titlePlaceholder')}
              disabled={submitting}
            />
          </div>
        </div>

        <div className={modalStyles.modalFooter}>
          <button
            type="button"
            className={modalStyles.cancelBtn}
            onClick={onClose}
            disabled={submitting}
          >
            {t('levels.form.cancel')}
          </button>
          <button type="submit" className={modalStyles.primaryBtn} disabled={submitting}>
            {submitting
              ? t('levels.form.submitting')
              : isEdit
                ? t('levels.form.save')
                : t('levels.form.create')}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

LevelFormModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  level: PropTypes.object,
  levels: PropTypes.arrayOf(PropTypes.object),
  onClose: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
};
