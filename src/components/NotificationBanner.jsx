import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './NotificationBanner.css';

const VARIANT_CONFIG = {
  success: {
    className: 'notification-banner--success',
    icon: 'fa-solid fa-circle-check',
    role: 'status',
    ariaLive: 'polite',
    defaultDuration: 5000,
  },
  error: {
    className: 'notification-banner--error',
    icon: 'fa-solid fa-circle-exclamation',
    role: 'alert',
    ariaLive: 'assertive',
    defaultDuration: 6500,
  },
};

export default function NotificationBanner({
  open = false,
  variant = 'success',
  title,
  message,
  icon,
  onClose,
  duration,
}) {
  const [isPaused, setIsPaused] = useState(false);

  const config = Object.hasOwn(VARIANT_CONFIG, variant)
    ? VARIANT_CONFIG[variant]
    : VARIANT_CONFIG.success;

  const autoCloseMs = duration !== undefined ? duration : config.defaultDuration;
  const hasAutoClose = typeof autoCloseMs === 'number' && autoCloseMs > 0;
  const resetKey = `${variant}|${autoCloseMs}|${title ?? ''}|${message ?? ''}`;

  const onCloseRef = useRef(onClose);
  const remainingRef = useRef(hasAutoClose ? autoCloseMs : 0);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Reset pause state and remaining duration whenever the banner closes, opens, or changes content
  useEffect(() => {
    if (!open) {
      setIsPaused(false);
    }
    remainingRef.current = hasAutoClose ? autoCloseMs : 0;
  }, [open, hasAutoClose, autoCloseMs, resetKey]);

  // Pause and resume with the exact remaining time so JS close stays synced with the CSS bar
  useEffect(() => {
    if (!open || !hasAutoClose || isPaused) return;

    const startedAt = Date.now();
    const timer = setTimeout(() => {
      remainingRef.current = 0;
      onCloseRef.current?.();
    }, remainingRef.current);

    return () => {
      clearTimeout(timer);
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startedAt)
      );
    };
  }, [open, hasAutoClose, isPaused, resetKey]);

  if (!open) return null;

  return createPortal(
    <div
      className={`notification-banner ${config.className}${
        isPaused ? ' is-paused' : ''
      }`}
      role={config.role}
      aria-live={config.ariaLive}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <span className="notification-banner__icon" aria-hidden="true">
        {icon || <i className={config.icon} />}
      </span>

      <div className="notification-banner__content">
        {title && (
          <p className="title-sm notification-banner__title">{title}</p>
        )}
        {message && (
          <p className="body-sm notification-banner__message">{message}</p>
        )}
      </div>

      <button
        type="button"
        className="notification-banner__close"
        onClick={onClose}
        aria-label="Dismiss notification"
      >
        <i className="fa-solid fa-xmark" aria-hidden="true" />
      </button>

      {hasAutoClose && (
        <div className="notification-banner__progress" aria-hidden="true">
          <div
            key={resetKey}
            className="notification-banner__progress-bar"
            style={{ animationDuration: `${autoCloseMs}ms` }}
          />
        </div>
      )}
    </div>,
    document.body
  );
}