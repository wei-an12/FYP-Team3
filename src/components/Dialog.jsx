import { useEffect, useId } from 'react';
import Button from './Button';
import './Dialog.css';

export default function Dialog({
  open,
  onClose,
  icon,
  title,
  supportingText,
  children,
  cancelLabel = 'Cancel',
  cancelIcon,
  onCancel,
  confirmLabel = 'Confirm',
  confirmIcon,
  confirmVariant = 'primary',
  onConfirm,
  loading = false,
  closeOnBackdropClick = true,
  className = '',
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, loading, onClose]);

  if (!open) return null;

  const hasIcon = Boolean(icon);
  const handleCancel = onCancel || onClose;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && closeOnBackdropClick && !loading) {
      onClose?.();
    }
  };

  return (
    <div
      className="dialog-scrim"
      onMouseDown={handleBackdropClick}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={supportingText ? descId : undefined}
        className={`dialog ${hasIcon ? 'dialog--with-icon' : ''} ${className}`.trim()}
      >
        {hasIcon && (
          <div className="dialog__icon" aria-hidden="true">
            {icon}
          </div>
        )}

        {title && (
          <h2 id={titleId} className="dialog__title headline-sm">
            {title}
          </h2>
        )}

        {supportingText && (
          <p id={descId} className="dialog__supporting body-md">
            {supportingText}
          </p>
        )}

        {children && <div className="dialog__body">{children}</div>}

        {(cancelLabel || confirmLabel) && (
          <div className="dialog__actions">
            {cancelLabel && (
              <Button
                type="button"
                size="sm"
                variant="text"
                icon={cancelIcon}
                onClick={handleCancel}
                disabled={loading}
              >
                {cancelLabel}
              </Button>
            )}

            {confirmLabel && (
              <Button
                type="button"
                size="sm"
                variant={confirmVariant}
                icon={confirmIcon}
                onClick={onConfirm}
                disabled={loading}
              >
                {loading ? 'Please wait...' : confirmLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}