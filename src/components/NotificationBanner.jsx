import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!open || !autoCloseMs || autoCloseMs <= 0 || isPaused) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, autoCloseMs);
    return () => clearTimeout(timer);
  }, [open, autoCloseMs, isPaused, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className={`notification-banner ${config.className}`}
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
    </div>,
    document.body
  );
}