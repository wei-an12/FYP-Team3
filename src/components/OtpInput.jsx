import { useEffect, useId, useRef } from 'react';
import './OtpInput.css';

export default function OtpInput({
  length = 6,
  value = Array(6).fill(''),
  onChange,
  onBlur,
  error = false,
  supportingText,
  disabled = false,
  autoFocus = false,
  className = '',
}) {
  const groupId = useId();
  const inputRefs = useRef([]);

  const hasError = Boolean(error);
  const helperMessage =
    typeof error === 'string' && error.length > 0 ? error : supportingText;

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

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
      const next = [...value];
      next[index] = '';
      onChange?.(next);
      return;
    }

    // Handle mobile SMS autofill or multi-character input
    if (digitsOnly.length > 1) {
      const next = [...value];
      const start = digitsOnly.length >= length ? 0 : index;
      const slice = digitsOnly.slice(0, length - start);

      slice.split('').forEach((digit, offset) => {
        next[start + offset] = digit;
      });

      onChange?.(next);
      focusBox(Math.min(start + slice.length, length - 1));
      return;
    }

    const next = [...value];
    next[index] = digitsOnly;
    onChange?.(next);

    if (index < length - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...value];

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
      const next = [...value];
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

    const next = [...value];
    const start = pasted.length >= length ? 0 : index;
    const slice = pasted.slice(0, length - start);

    slice.split('').forEach((digit, offset) => {
      next[start + offset] = digit;
    });

    onChange?.(next);
    focusBox(Math.min(start + slice.length, length - 1));
  };

  // Only fire onBlur when focus exits all 6 boxes (not when moving between digits)
  const handleGroupBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      onBlur?.(e);
    }
  };

  const wrapperClasses = [
    'otp-field',
    hasError && 'is-error',
    disabled && 'is-disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClasses}>
      <div
        className="otp-field__boxes"
        role="group"
        aria-label="6-digit verification code"
        aria-describedby={helperMessage ? `${groupId}-helper` : undefined}
        onBlur={handleGroupBlur}
      >
        {Array.from({ length }).map((_, index) => {
          const digit = value[index] || '';
          return (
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
              disabled={disabled}
              className={`otp-field__box headline-sm ${digit ? 'is-filled' : ''}`}
            />
          );
        })}
      </div>

      {helperMessage && (
        <p
          id={`${groupId}-helper`}
          aria-live="polite"
          className="otp-field__supporting body-sm"
        >
          {helperMessage}
        </p>
      )}
    </div>
  );
}