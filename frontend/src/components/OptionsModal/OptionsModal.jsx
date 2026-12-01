import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import '../ModalBase/ModalBase.css';
import './OptionsModal.css';

function OptionsModal({ isOpen, title, options = [], onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleOptionClick = (option) => {
    option.onSelect?.();
    onClose?.();
  };

  return createPortal(
    <div
      className="app-modal-backdrop options-modal__overlay"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'default',
        }}
      />
      <div
        className="app-modal options-modal__container"
        style={{ position: 'relative', zIndex: 1 }}
      >
        <header className="app-modal__header options-modal__header">
          <h2 className="app-modal__title text-headline-sm">{title}</h2>
          <button
            type="button"
            className="btn-icon app-modal__close options-modal__close"
            onClick={onClose}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>
        <div className="options-modal__list">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`btn-secondary options-modal__item${option.variant ? ` options-modal__item--${option.variant}` : ''}`}
              onClick={() => handleOptionClick(option)}
              disabled={option.disabled}
            >
              {option.icon && <span className="material-symbols-outlined">{option.icon}</span>}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default OptionsModal;
