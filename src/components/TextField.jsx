import { useId, useState } from 'react';
import './TextField.css';

export default function TextField({
  id,
  label,
  placeholder,
  value,
  defaultValue,
  onChange,
  onFocus,
  onBlur,
  supportingText,
  error = false,
  disabled = false,
  leadingIcon,
  trailingIcon,
  onTrailingIconClick,
  bg,
  type = 'text',
  inputMode,
  className = '',
  style,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  const [isFocused, setIsFocused] = useState(false);
  const [internalValue, setInternalValue] = useState(defaultValue ?? '');

  const currentValue = value !== undefined ? value : internalValue;
  const isFilled = String(currentValue).length > 0;
  const hasPlaceholder = Boolean(placeholder);
  const isFloating = isFocused || isFilled || hasPlaceholder;
  const hasError = Boolean(error);

  const helperMessage =
    typeof error === 'string' && error.length > 0 ? error : supportingText;

  const resolvedTrailingIcon =
    trailingIcon !== undefined ? (
      trailingIcon
    ) : hasError ? (
      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
    ) : null;

  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const handleChange = (e) => {
    if (value === undefined) {
      setInternalValue(e.target.value);
    }
    onChange?.(e);
  };

  const wrapperClasses = [
    'text-field',
    label && 'has-label',
    isFocused && 'is-focused',
    isFilled && 'is-filled',
    isFloating && 'is-floating',
    hasError && 'is-error',
    disabled && 'is-disabled',
    leadingIcon && 'has-leading',
    resolvedTrailingIcon && 'has-trailing',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const fieldStyle = bg ? { '--text-field-bg': bg, ...style } : style;

  return (
    <div className={wrapperClasses} style={fieldStyle}>
      <div className="text-field__box">
        {leadingIcon && (
          <span className="text-field__icon text-field__icon--leading">
            {leadingIcon}
          </span>
        )}

        <input
          id={inputId}
          type={type}
          inputMode={inputMode}
          placeholder={placeholder}
          value={currentValue}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={helperMessage ? `${inputId}-helper` : undefined}
          className="text-field__input body-lg"
          {...props}
        />

        {label && (
          <label
            htmlFor={inputId}
            className={`text-field__label ${isFloating ? 'body-sm' : 'body-lg'}`}
          >
            {label}
          </label>
        )}

        {resolvedTrailingIcon &&
          (onTrailingIconClick && !disabled ? (
            <button
              type="button"
              onClick={onTrailingIconClick}
              className="text-field__icon text-field__icon--trailing text-field__icon-btn"
              aria-label="Clear or toggle input"
            >
              {resolvedTrailingIcon}
            </button>
          ) : (
            <span className="text-field__icon text-field__icon--trailing">
              {resolvedTrailingIcon}
            </span>
          ))}
      </div>

      {helperMessage && (
        <p
          id={`${inputId}-helper`}
          aria-live="polite"
          className="text-field__supporting body-sm"
        >
          {helperMessage}
        </p>
      )}
    </div>
  );
}