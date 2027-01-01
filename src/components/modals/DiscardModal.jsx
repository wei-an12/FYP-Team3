import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import Button from '../ui/Button';
import './DiscardModal.css';

export default function DiscardModal({
  open = false,
  onKeep,
  onDiscard,
  title = 'Discard Changes?',
  message = 'Any unsaved changes you entered will be lost. Are you sure you want to close this form?',
  keepLabel = 'Keep Editing',
  discardLabel = 'Discard',
  closeOnBackdropClick = false,
  lockScroll = true,
}) {
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    if (!open || !lockScroll) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, lockScroll]);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onKeep?.();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [open, onKeep]);

  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (closeOnBackdropClick && e.target === e.currentTarget) {
      onKeep?.();
    }
  };

  return createPortal(
    <div className="discard-modal__overlay" onClick={handleBackdropClick}>
      <div
        className="discard-modal__card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
      >
        <div className="discard-modal__top">
          <div className="discard-modal__icon" aria-hidden="true">
            <i className="fa-solid fa-triangle-exclamation" />
          </div>

          <button
            type="button"
            className="discard-modal__close"
            onClick={onKeep}
            aria-label="Keep editing"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <h2 id={titleId} className="headline-sm discard-modal__title">
          {title}
        </h2>
        <p id={messageId} className="body-md discard-modal__message">
          {message}
        </p>

        <div className="discard-modal__actions">
          <Button
            variant="text"
            color="primary"
            size="sm"
            onClick={onKeep}
            autoFocus
          >
            {keepLabel}
          </Button>

          <Button
            variant="filled"
            color="error"
            size="sm"
            icon={<i className="fa-regular fa-trash-can" aria-hidden="true" />}
            onClick={onDiscard}
          >
            {discardLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}