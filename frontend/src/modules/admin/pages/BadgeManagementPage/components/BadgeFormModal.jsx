import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import AdminModal from '../../../components/AdminModal/AdminModal';
import modalStyles from '../../../components/AdminModal/AdminModal.module.css';
import { AwardIcon, ImageIcon } from '../../../components/icons/AdminIcons';
import { createBadge, updateBadge } from '../../../services/adminGamificationApi';
import { uploadFileForVerification } from '../../../../../services/uploadFile';
import { getAdminErrorMessage } from '../../../utils/adminError';
import styles from '../BadgeManagementPage.module.css';

export default function BadgeFormModal({
  isOpen,
  badge,
  conditionTypes = [],
  onClose,
  onSaved,
}) {
  const { t } = useTranslation('admin');
  const isEdit = Boolean(badge);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [conditionType, setConditionType] = useState('');
  const [conditionValue, setConditionValue] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [iconPreview, setIconPreview] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (badge) {
      setCode(badge.code || '');
      setName(badge.name || '');
      setDescription(badge.description || '');
      setConditionType(badge.conditionType || conditionTypes[0] || '');
      setConditionValue(
        badge.conditionValue !== undefined && badge.conditionValue !== null
          ? String(badge.conditionValue)
          : ''
      );
      setIconUrl(badge.iconUrl || '');
      setIconPreview(badge.iconUrl || '');
    } else {
      setCode('');
      setName('');
      setDescription('');
      setConditionType(conditionTypes[0] || '');
      setConditionValue('');
      setIconUrl('');
      setIconPreview('');
    }
  }, [isOpen, badge, conditionTypes]);

  const handleIconFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const localPreviewUrl = URL.createObjectURL(file);
    setIconPreview(localPreviewUrl);
    setErrorMsg('');

    try {
      setUploadingIcon(true);
      const verifiedKey = await uploadFileForVerification(file, file.type || 'image/png');
      setIconUrl(verifiedKey);
    } catch (err) {
      setErrorMsg(
        getAdminErrorMessage(err, t('badges.form.validation.iconUploadFailed'))
      );
      setIconPreview(badge?.iconUrl || '');
      setIconUrl(badge?.iconUrl || '');
    } finally {
      setUploadingIcon(false);
      e.target.value = '';
    }
  };

  const handleRemoveIcon = () => {
    setIconUrl('');
    setIconPreview('');
  };

  const validate = () => {
    const trimmedCode = code.trim();
    if (!trimmedCode) {
      return t('badges.form.validation.codeRequired');
    }
    if (trimmedCode.length > 100) {
      return t('badges.form.validation.codeMaxLength');
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      return t('badges.form.validation.nameRequired');
    }
    if (trimmedName.length > 150) {
      return t('badges.form.validation.nameMaxLength');
    }
    if (description.trim().length > 500) {
      return t('badges.form.validation.descriptionMaxLength');
    }
    if (!conditionType) {
      return t('badges.form.validation.conditionTypeRequired');
    }
    const parsedValue = Number(conditionValue);
    if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
      return t('badges.form.validation.conditionValuePositive');
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploadingIcon) return;

    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');
      const payload = {
        code: code.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim() || null,
        iconUrl: iconUrl.trim() || null,
        conditionType,
        conditionValue: Number(conditionValue),
      };
      const saved = isEdit
        ? await updateBadge(badge.id, payload)
        : await createBadge(payload);
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.response?.data?.error?.message ||
          err?.message ||
          t('badges.form.submitError')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? t('badges.form.editTitle') : t('badges.form.createTitle')}
      subtitle={isEdit ? t('badges.form.editSubtitle') : t('badges.form.createSubtitle')}
      icon={<AwardIcon size={20} className={modalStyles.headerIcon} />}
      wide
      closeLabel={t('badges.form.close')}
      closeDisabled={submitting || uploadingIcon}
      titleId="badge-form-modal-title"
    >
      <form onSubmit={handleSubmit}>
        <div className={modalStyles.modalBody}>
          {errorMsg && <div className={modalStyles.errorAlert}>{errorMsg}</div>}

          <div className={styles.formRowTwo}>
            <div className={modalStyles.formGroup}>
              <label htmlFor="badge-code-input" className={modalStyles.formLabel}>
                {t('badges.form.codeLabel')}
                <span className={modalStyles.requiredMark}>*</span>
              </label>
              <input
                id="badge-code-input"
                type="text"
                maxLength={100}
                className={styles.formInput}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={t('badges.form.codePlaceholder')}
                disabled={submitting}
              />
              <p className={styles.formHint}>{t('badges.form.codeHint')}</p>
            </div>

            <div className={modalStyles.formGroup}>
              <label htmlFor="badge-name-input" className={modalStyles.formLabel}>
                {t('badges.form.nameLabel')}
                <span className={modalStyles.requiredMark}>*</span>
              </label>
              <input
                id="badge-name-input"
                type="text"
                maxLength={150}
                className={styles.formInput}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('badges.form.namePlaceholder')}
                disabled={submitting}
              />
            </div>
          </div>

          <div className={styles.formRowTwo}>
            <div className={modalStyles.formGroup}>
              <label htmlFor="badge-condition-type" className={modalStyles.formLabel}>
                {t('badges.form.conditionTypeLabel')}
                <span className={modalStyles.requiredMark}>*</span>
              </label>
              <select
                id="badge-condition-type"
                className={styles.formSelect}
                value={conditionType}
                onChange={(e) => setConditionType(e.target.value)}
                disabled={submitting}
              >
                {conditionTypes.map((type) => (
                  <option key={type} value={type}>
                    {t(`badges.conditionTypes.${type}`, { defaultValue: type })}
                  </option>
                ))}
              </select>
            </div>

            <div className={modalStyles.formGroup}>
              <label htmlFor="badge-condition-value" className={modalStyles.formLabel}>
                {t('badges.form.conditionValueLabel')}
                <span className={modalStyles.requiredMark}>*</span>
              </label>
              <input
                id="badge-condition-value"
                type="number"
                min="1"
                step="1"
                className={styles.formInput}
                value={conditionValue}
                onChange={(e) => setConditionValue(e.target.value)}
                placeholder={t('badges.form.conditionValuePlaceholder')}
                disabled={submitting}
              />
            </div>
          </div>

          <div className={modalStyles.formGroup}>
            <label htmlFor="badge-description-input" className={modalStyles.formLabel}>
              {t('badges.form.descriptionLabel')}
            </label>
            <textarea
              id="badge-description-input"
              maxLength={500}
              className={modalStyles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('badges.form.descriptionPlaceholder')}
              disabled={submitting}
            />
            <span className={modalStyles.charCount}>{description.length}/500</span>
          </div>

          <div className={modalStyles.formGroup}>
            <span className={modalStyles.formLabel}>{t('badges.form.iconLabel')}</span>
            <div className={styles.iconUploadRow}>
              <div className={styles.iconPreviewBox}>
                {iconPreview ? (
                  <img src={iconPreview} alt={name || 'Badge'} className={styles.iconPreviewImg} />
                ) : (
                  <ImageIcon size={22} />
                )}
              </div>
              <div className={styles.iconUploadActions}>
                <div className={styles.iconUploadBtns}>
                  <label className={styles.uploadLabelBtn}>
                    <input
                      type="file"
                      accept="image/*"
                      className={styles.hiddenFileInput}
                      onChange={handleIconFileChange}
                      disabled={submitting || uploadingIcon}
                    />
                    {uploadingIcon ? t('badges.form.uploading') : t('badges.form.uploadBtn')}
                  </label>
                  {iconPreview && (
                    <button
                      type="button"
                      className={styles.removeIconBtn}
                      onClick={handleRemoveIcon}
                      disabled={submitting || uploadingIcon}
                    >
                      {t('badges.form.removeIcon')}
                    </button>
                  )}
                </div>
                <p className={styles.formHint}>{t('badges.form.iconHint')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className={modalStyles.modalFooter}>
          <button
            type="button"
            className={modalStyles.cancelBtn}
            onClick={onClose}
            disabled={submitting || uploadingIcon}
          >
            {t('badges.form.cancel')}
          </button>
          <button
            type="submit"
            className={modalStyles.primaryBtn}
            disabled={submitting || uploadingIcon}
          >
            {submitting
              ? t('badges.form.submitting')
              : isEdit
                ? t('badges.form.save')
                : t('badges.form.create')}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

BadgeFormModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  badge: PropTypes.object,
  conditionTypes: PropTypes.arrayOf(PropTypes.string),
  onClose: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
};
