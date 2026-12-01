import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import './LessonModeModal.css';
import '../../../../../components/ModalBase/ModalBase.css';

function LessonModeModal({ isOpen, lesson, onSelectMode, onClose }) {
  const { t } = useTranslation(['learning', 'common']);

  // Đóng modal khi nhấn Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !lesson) return null;

  const { title, userProgress } = lesson;

  // Helper tính trạng thái và nhãn hành động cho từng chế độ
  const getModeActionInfo = (status, progressPct) => {
    if (status === 'COMPLETED') {
      return {
        actionLabel: t('lessonMode.restart'),
        statusLabel: t('lessonMode.completedPct', { pct: 100 }),
        statusType: 'completed',
      };
    }
    if (status === 'IN_PROGRESS') {
      const pct = typeof progressPct === 'number' ? Math.round(progressPct) : 0;
      return {
        actionLabel: t('lessonMode.continue'),
        statusLabel: t('lessonMode.progressPct', { pct }),
        statusType: 'progress',
      };
    }
    return {
      actionLabel: t('lessonMode.start'),
      statusLabel: t('lessonMode.notStarted'),
      statusType: 'not_started',
    };
  };

  const dictationInfo = getModeActionInfo(
    userProgress?.dictationStatus,
    userProgress?.dictationProgressPct
  );
  const shadowingInfo = getModeActionInfo(
    userProgress?.shadowingStatus,
    userProgress?.shadowingProgressPct
  );

  return createPortal(
    <div // NOSONAR
      className="app-modal-backdrop lesson-mode-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-mode-title"
      onClick={onClose}
    >
      <div // NOSONAR
        className="app-modal lesson-mode-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="app-modal__header">
          <div className="app-modal__header-info">
            <span className="material-symbols-outlined app-modal__header-icon">school</span>
            <div>
              <h2 id="lesson-mode-title" className="app-modal__title text-headline-sm">
                {t('lessonMode.title')}
              </h2>
              <p className="app-modal__subtitle lesson-mode-modal__subtitle text-body-sm">
                {title}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn-icon app-modal__close"
            onClick={onClose}
            aria-label={t('lessonMode.close')}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>

        {/* Body: Hai thẻ chọn chế độ */}
        <div className="lesson-mode-modal__body">
          {/* Dictation Card */}
          <div // NOSONAR
            className="lesson-mode-card glass-card"
            tabIndex={0} // NOSONAR
            onClick={() => onSelectMode('dictation', lesson)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectMode('dictation', lesson);
              }
            }}
          >
            <div className="lesson-mode-card__icon-wrapper lesson-mode-card__icon-wrapper--blue">
              <span className="material-symbols-outlined lesson-mode-card__icon">edit_note</span>
            </div>
            <div className="lesson-mode-card__content">
              <div className="lesson-mode-card__header-row">
                <h3 className="lesson-mode-card__name">{t('lessonList.dictation')}</h3>
                <span
                  className={`lesson-mode-card__status-tag lesson-mode-card__status-tag--${dictationInfo.statusType}`}
                >
                  {dictationInfo.statusLabel}
                </span>
              </div>
              <p className="lesson-mode-card__desc">{t('lessonMode.dictationDesc')}</p>
            </div>
            <div className="lesson-mode-card__action">
              <span className="btn-primary lesson-mode-card__btn">
                {dictationInfo.actionLabel}
                <span className="material-symbols-outlined lesson-mode-card__arrow">
                  arrow_forward
                </span>
              </span>
            </div>
          </div>

          {/* Shadowing Card */}
          <div // NOSONAR
            className="lesson-mode-card glass-card"
            tabIndex={0} // NOSONAR
            onClick={() => onSelectMode('shadowing', lesson)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectMode('shadowing', lesson);
              }
            }}
          >
            <div className="lesson-mode-card__icon-wrapper lesson-mode-card__icon-wrapper--lavender">
              <span className="material-symbols-outlined lesson-mode-card__icon">
                record_voice_over
              </span>
            </div>
            <div className="lesson-mode-card__content">
              <div className="lesson-mode-card__header-row">
                <h3 className="lesson-mode-card__name">{t('lessonList.shadowing')}</h3>
                <span
                  className={`lesson-mode-card__status-tag lesson-mode-card__status-tag--${shadowingInfo.statusType}`}
                >
                  {shadowingInfo.statusLabel}
                </span>
              </div>
              <p className="lesson-mode-card__desc">{t('lessonMode.shadowingDesc')}</p>
            </div>
            <div className="lesson-mode-card__action">
              <span className="btn-primary lesson-mode-card__btn">
                {shadowingInfo.actionLabel}
                <span className="material-symbols-outlined lesson-mode-card__arrow">
                  arrow_forward
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default LessonModeModal;
