import React, { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
} from '../icons/AdminIcons';
import styles from './AdminToast.module.css';

const VARIANT_ICONS = {
  success: CheckCircleIcon,
  error: XCircleIcon,
  warning: AlertTriangleIcon,
  info: CheckCircleIcon,
};

/**
 * Thông báo toast nổi dùng chung cho toàn bộ các trang quản trị Admin.
 */
export default function AdminToast({
  message,
  variant = 'success',
  duration = 4000,
  onClose,
  closeLabel,
}) {
  const { t } = useTranslation('admin');

  useEffect(() => {
    if (!message || !duration || duration <= 0) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const Icon = VARIANT_ICONS[variant] || CheckCircleIcon;
  const resolvedCloseLabel = closeLabel || t('common.close', { defaultValue: 'Close' });

  return (
    <div
      className={`${styles.toast} ${styles[variant] || styles.success}`}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <Icon size={16} className={styles.toastIcon} />
      <span className={styles.toastMessage}>{message}</span>
      {onClose && (
        <button
          type="button"
          className={styles.toastCloseBtn}
          onClick={onClose}
          aria-label={resolvedCloseLabel}
        >
          ×
        </button>
      )}
    </div>
  );
}

AdminToast.propTypes = {
  message: PropTypes.string,
  variant: PropTypes.oneOf(['success', 'error', 'warning', 'info']),
  duration: PropTypes.number,
  onClose: PropTypes.func,
  closeLabel: PropTypes.string,
};
