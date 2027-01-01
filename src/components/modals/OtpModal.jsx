import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import Button from '../ui/Button';
import './OtpModal.css';

export default function OtpModal({
  open = false,
  onClose,
  closeOnBackdropClick = false,
  icon = <i className="fa-solid fa-shield-halved" aria-hidden="true" />,
  title = 'Two-Step Verification',
  subtitle,
  length = 6,
  value = [],
  onChange,
  onBlur,
  error = false,
  supportingText,
  resendTimer = 0,
  onResend,
  resendLabel = 'Resend SMS Code',
  cancelLabel = 'Cancel',
  confirmLabel = 'Verify',
  confirmIcon = <i className="fa-solid fa-check" aria-hidden="true" />,
  onConfirm,
  loading = false,
  disabled = false,
  autoFocus = true,
  className = '',
}) {
  const titleId = useId();
  const subtitleId = useId();
  const helperId = useId();
  const inputRefs = useRef([]);

  const isDisabled = disabled || loading;
  const digits = Array.from({ length }, (_, index) => value[index] || '');
  const hasError = Boolean(error);
  const helperMessage =
    typeof error === 'string' && error.length > 0 ? error : supportingText;

  // Focus the first digit box each time the modal opens
  useEffect(() => {
    if (open && autoFocus && !isDisabled) {
      inputRefs.current[0]?.focus();
    }
  }, [open, autoFocus, isDisabled]);

  // Lock background scroll while open
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Allow Escape key to close when not submitting
  useEffect(() => {
    if (!open) return;
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !loading) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [open, loading, onClose]);

  if (!open) return null;

  const focusBox = (index) => {
    const target = inputRefs.current[index];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleChange = (index, e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '');

    if (!digitsOnly) {
      const next = [...digits];
      next[index] = '';
      onChange?.(next);
      return;
    }

    // Handle mobile SMS autofill or multi-character input
    if (digitsOnly.length > 1) {
      const next = [...digits];
      const start = digitsOnly.length >= length ? 0 : index;
      const slice = digitsOnly.slice(0, length - start);

      slice.split('').forEach((digit, offset) => {
        next[start + offset] = digit;
      });

      onChange?.(next);
      focusBox(Math.min(start + slice.length, length - 1));
      return;
    }

    const next = [...digits];
    next[index] = digitsOnly;
    onChange?.(next);

    if (index < length - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];

      if (next[index]) {
        next[index] = '';
        onChange?.(next);
      } else if (index > 0) {
        next[index - 1] = '';
        onChange?.(next);
        focusBox(index - 1);
      }
      return;
    }

    if (e.key === 'Delete') {
      e.preventDefault();
      const next = [...digits];
      next[index] = '';
      onChange?.(next);
      return;
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
      return;
    }

    if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index, e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, length);

    if (!pasted) return;

    const next = [...digits];
    const start = pasted.length >= length ? 0 : index;
    const slice = pasted.slice(0, length - start);

    slice.split('').forEach((digit, offset) => {
      next[start + offset] = digit;
    });

    onChange?.(next);
    focusBox(Math.min(start + slice.length, length - 1));
  };

  // Only fire onBlur when focus exits all boxes (not when moving between digits)
  const handleGroupBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      onBlur?.(e);
    }
  };

  const handleBackdropClick = (e) => {
    if (closeOnBackdropClick && !loading && e.target === e.currentTarget) {
      onClose?.();
    }
  };

  const handleCancel = () => {
    if (loading) return;
    onClose?.();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isDisabled) return;
    onConfirm?.(e);
  };

  const fieldClasses = [
    'otp-field',
    hasError && 'is-error',
    isDisabled && 'is-disabled',
  ]
    .filter(Boolean)
    .join(' ');

  return createPortal(
    <div className="otp-modal__overlay" onClick={handleBackdropClick}>
      <div
        className={`otp-modal__card ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
      >
        {icon && (
          <div className="otp-modal__icon" aria-hidden="true">
            {icon}
          </div>
        )}

        <h2 id={titleId} className="headline-sm otp-modal__title">
          {title}
        </h2>

        {subtitle && (
          <p id={subtitleId} className="body-md otp-modal__subtitle">
            {subtitle}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className={fieldClasses}>
            <div
              className="otp-field__boxes"
              role="group"
              aria-label={`${length}-digit verification code`}
              aria-describedby={helperMessage ? helperId : undefined}
              onBlur={handleGroupBlur}
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  aria-label={`Digit ${index + 1} of ${length}`}
                  aria-invalid={hasError || undefined}
                  value={digit}
                  onChange={(e) => handleChange(index, e)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={(e) => handlePaste(index, e)}
                  onFocus={(e) => e.target.select()}
                  disabled={isDisabled}
                  className={`otp-field__box headline-sm ${digit ? 'is-filled' : ''}`}
                />
              ))}
            </div>

            {helperMessage && (
              <p
                id={helperId}
                aria-live="polite"
                className="otp-field__supporting body-sm"
              >
                {helperMessage}
              </p>
            )}
          </div>

          {onResend && (
            <div className="otp-modal__resend">
              {resendTimer > 0 ? (
                <span className="body-sm otp-modal__resend-wait">
                  Resend code in {resendTimer}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onResend}
                  className="otp-modal__resend-btn label-lg"
                  disabled={isDisabled}
                >
                  {resendLabel}
                </button>
              )}
            </div>
          )}

          <div className="otp-modal__actions">
            <Button
              variant="text"
              color="primary"
              size="sm"
              onClick={handleCancel}
              disabled={loading}
            >
              {cancelLabel}
            </Button>

            <Button
              type="submit"
              variant="filled"
              color="primary"
              size="sm"
              icon={confirmIcon}
              disabled={isDisabled}
            >
              {confirmLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}