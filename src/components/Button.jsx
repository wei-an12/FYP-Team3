import { Link } from 'react-router-dom';
import './Button.css';

const VARIANT_CLASS = {
  filled: 'btn--filled',
  outlined: 'btn--outlined',
  text: 'btn--text',
};

const COLOR_CLASS = {
  primary: 'btn--color-primary',
  secondary: 'btn--color-secondary',
  error: 'btn--color-error',
};

const SIZE_TEXT_CLASS = {
  xs: 'label-lg',
  sm: 'label-lg',
  md: 'body-lg',
  lg: 'headline-sm',
  xl: 'headline-lg',
};

export default function Button({
  children,
  variant = 'filled',
  color = 'primary',
  onColor,
  size = 'sm',
  to,
  icon,
  type = 'button',
  disabled = false,
  className = '',
  style,
  tabIndex,
  onClick,
  ...props
}) {
  const variantClass = VARIANT_CLASS[variant] || VARIANT_CLASS.filled;
  const isPresetColor = Object.hasOwn(COLOR_CLASS, color);
  const colorClass = isPresetColor ? COLOR_CLASS[color] : '';
  const textClass = SIZE_TEXT_CLASS[size] || 'label-lg';

  const classes = [
    'btn',
    variantClass,
    colorClass,
    `btn--${size}`,
    textClass,
    disabled && 'btn--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const mergedStyle = {
    ...(!isPresetColor && color ? { '--btn-color': color } : {}),
    ...(onColor ? { '--btn-on-color': onColor } : {}),
    ...style,
  };

  const content = (
    <>
      {icon && (
        <span className="btn__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children != null && children !== '' && <span>{children}</span>}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={classes}
        style={mergedStyle}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : tabIndex}
        onClick={(e) => {
          if (disabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
        {...props}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      style={mergedStyle}
      disabled={disabled}
      tabIndex={tabIndex}
      onClick={onClick}
      {...props}
    >
      {content}
    </button>
  );
}