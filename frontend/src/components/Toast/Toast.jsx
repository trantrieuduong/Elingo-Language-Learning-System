import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import './Toast.css';

const TOAST_VARIANTS = {
  success: {
    className: 'toast--success',
    icon: 'check_circle',
    role: 'status',
    ariaLive: 'polite',
  },
  error: {
    className: 'toast--error',
    icon: 'error',
    role: 'alert',
    ariaLive: 'assertive',
  },
  levelUp: {
    className: 'toast--level-up',
    icon: 'stars',
    role: 'status',
    ariaLive: 'polite',
  },
};

function ToastItem({ message, variant = 'success', onDismiss, duration = 3000 }) {
  const { t } = useTranslation('common');
  const toastVariant = TOAST_VARIANTS[variant] || TOAST_VARIANTS.success;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const hasDismiss = Boolean(onDismiss);

  useEffect(() => {
    if (!message || !hasDismiss) return undefined;

    const timer = setTimeout(() => {
      onDismissRef.current?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, hasDismiss, duration]);

  if (!message) return null;

  return (
    <div
      className={`toast ${toastVariant.className} glass-card`}
      role={toastVariant.role}
      aria-live={toastVariant.ariaLive}
      aria-atomic="true"
    >
      <span className="material-symbols-outlined toast__icon" aria-hidden="true">
        {toastVariant.icon}
      </span>
      <span className="toast__message">{message}</span>
      {hasDismiss && (
        <button
          type="button"
          className="toast__close"
          onClick={() => onDismissRef.current?.()}
          aria-label={t('close')}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            close
          </span>
        </button>
      )}
    </div>
  );
}

export function ToastQueue({ toasts = [], onDismiss }) {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const firstToastId = toasts[0]?.id;

  useEffect(() => {
    if (firstToastId === undefined || !onDismissRef.current) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onDismissRef.current?.(firstToastId);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [firstToastId]);

  if (!toasts.length) return null;

  return createPortal(
    <div className="toast-container">
      {toasts.map((item) => (
        <ToastItem
          key={item.id}
          message={item.message}
          variant={item.variant}
          duration={item.duration}
          onDismiss={onDismiss ? () => onDismissRef.current?.(item.id) : undefined}
        />
      ))}
    </div>,
    document.body
  );
}

function Toast({ message, variant = 'success', onDismiss, duration = 3000 }) {
  const toasts = message ? [{ id: 'single', message, variant, duration }] : [];
  return <ToastQueue toasts={toasts} onDismiss={onDismiss ? () => onDismiss() : undefined} />;
}

export default Toast;
