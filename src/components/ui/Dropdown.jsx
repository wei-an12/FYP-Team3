import { useEffect, useId, useMemo, useRef, useState } from 'react';
import './Dropdown.css';

function renderIcon(icon) {
  if (!icon) return null;
  if (typeof icon === 'string') {
    return <i className={icon} aria-hidden="true" />;
  }
  return icon;
}

export default function Dropdown({
  id,
  name,
  label,
  ariaLabel,
  value,
  onChange,
  onFocus,
  onBlur,
  options = [],
  placeholder,
  supportingText,
  error = false,
  disabled = false,
  required = false,
  bg,
  className = '',
  style,
}) {
  const generatedId = useId();
  const triggerId = id || `${generatedId}-trigger`;
  const labelId = `${generatedId}-label`;
  const listboxId = `${generatedId}-listbox`;
  const helperId = `${generatedId}-helper`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  const [open, setOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string' ? { value: opt, label: opt } : opt
      ),
    [options]
  );

  const selectedIndex = normalizedOptions.findIndex(
    (opt) => opt.value === value
  );
  const selectedOption =
    selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;

  const resolvedPlaceholder =
    placeholder !== undefined ? placeholder : label ? '' : 'Select an option';
  const isMenuOpen = open && !disabled;
  const isActive = !disabled && (isFocused || isMenuOpen);
  const hasValue = Boolean(selectedOption);
  const hasPlaceholder = Boolean(resolvedPlaceholder);
  const isFloating = isActive || hasValue || hasPlaceholder;
  const hasError = Boolean(error);

  const helperMessage =
    typeof error === 'string' && error.length > 0 ? error : supportingText;

  const findEnabledIndex = (startIndex, direction) => {
    const count = normalizedOptions.length;
    if (count === 0) return -1;
    for (let i = 0; i < count; i += 1) {
      const idx = (startIndex + i * direction + count) % count;
      if (!normalizedOptions[idx].disabled) return idx;
    }
    return -1;
  };

  const openMenu = (preferred = 'selected') => {
    if (disabled || normalizedOptions.length === 0) return;

    let nextIndex = -1;
    if (
      preferred === 'selected' &&
      selectedIndex >= 0 &&
      !normalizedOptions[selectedIndex].disabled
    ) {
      nextIndex = selectedIndex;
    } else if (preferred === 'last') {
      nextIndex = findEnabledIndex(normalizedOptions.length - 1, -1);
    } else {
      nextIndex = findEnabledIndex(0, 1);
    }

    setHighlightedIndex(nextIndex);
    setOpen(true);
  };

  const closeMenu = () => {
    setOpen(false);
    setHighlightedIndex(-1);
  };

  const handleSelect = (option) => {
    if (option.disabled) return;
    onChange?.(option.value);
    closeMenu();
    triggerRef.current?.focus();
  };

  // Close when clicking/tapping outside the dropdown
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleOutside = (e) => {
      if (!containerRef.current?.contains(e.target)) {
        closeMenu();
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [isMenuOpen]);

  // Capture Escape so it closes only the dropdown and not a parent modal
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeMenu();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, [isMenuOpen]);

  // Keep the keyboard-highlighted option visible inside scrollable menus
  useEffect(() => {
    if (!isMenuOpen || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [isMenuOpen, highlightedIndex]);

  const handleKeyDown = (e) => {
    if (disabled) return;

    if (!isMenuOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu('selected');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu('last');
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        const start =
          highlightedIndex >= 0
            ? (highlightedIndex + 1) % normalizedOptions.length
            : 0;
        setHighlightedIndex(findEnabledIndex(start, 1));
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        const start =
          highlightedIndex >= 0
            ? (highlightedIndex - 1 + normalizedOptions.length) %
              normalizedOptions.length
            : normalizedOptions.length - 1;
        setHighlightedIndex(findEnabledIndex(start, -1));
        break;
      }
      case 'Home':
        e.preventDefault();
        setHighlightedIndex(findEnabledIndex(0, 1));
        break;
      case 'End':
        e.preventDefault();
        setHighlightedIndex(findEnabledIndex(normalizedOptions.length - 1, -1));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (highlightedIndex >= 0) {
          handleSelect(normalizedOptions[highlightedIndex]);
        }
        break;
      case 'Tab':
        closeMenu();
        break;
      default:
        break;
    }
  };

  const handleTriggerFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleTriggerBlur = () => {
    setIsFocused(false);
  };

  const handleContainerBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      onBlur?.(e);
    }
  };

  const activeOptionId =
    isMenuOpen && highlightedIndex >= 0
      ? `${listboxId}-opt-${highlightedIndex}`
      : undefined;

  const dropdownStyle = bg ? { '--dropdown-bg': bg, ...style } : style;

  return (
    <div
      ref={containerRef}
      style={dropdownStyle}
      className={[
        'ui-dropdown',
        label && 'has-label',
        isFocused && !disabled && 'is-focused',
        isMenuOpen && 'is-open',
        hasValue && 'is-filled',
        isFloating && 'is-floating',
        hasError && 'is-error',
        disabled && 'is-disabled',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onBlur={handleContainerBlur}
    >
      {name && <input type="hidden" name={name} value={value ?? ''} />}

      <div className="ui-dropdown__control">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isMenuOpen}
          aria-controls={isMenuOpen ? listboxId : undefined}
          aria-label={!label ? ariaLabel : undefined}
          aria-labelledby={label ? `${labelId} ${triggerId}` : undefined}
          aria-describedby={helperMessage ? helperId : undefined}
          aria-invalid={hasError || undefined}
          aria-required={required || undefined}
          aria-activedescendant={activeOptionId}
          className="ui-dropdown__trigger body-lg"
          onClick={() => (isMenuOpen ? closeMenu() : openMenu('selected'))}
          onFocus={handleTriggerFocus}
          onBlur={handleTriggerBlur}
          onKeyDown={handleKeyDown}
        >
          <span
            className={`ui-dropdown__value ${
              !selectedOption ? 'ui-dropdown__placeholder' : ''
            }`}
          >
            {selectedOption?.icon && (
              <span className="ui-dropdown__icon">
                {renderIcon(selectedOption.icon)}
              </span>
            )}
            <span className="ui-dropdown__text">
              {selectedOption
                ? selectedOption.label
                : !label || isFloating
                  ? resolvedPlaceholder
                  : ''}
            </span>
          </span>

          <span className="ui-dropdown__chevron" aria-hidden="true">
            <i className="fa-solid fa-chevron-down" />
          </span>
        </button>

        {label && (
          <label
            id={labelId}
            htmlFor={triggerId}
            className={`ui-dropdown__label ${
              isFloating ? 'body-sm' : 'body-lg'
            }`}
          >
            {label}
          </label>
        )}

        {isMenuOpen && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label={!label ? ariaLabel : undefined}
            aria-labelledby={label ? labelId : undefined}
            className="ui-dropdown__menu"
          >
            {normalizedOptions.map((option, index) => {
              const isSelected = option.value === value;
              const isHighlighted = index === highlightedIndex;
              return (
                <li
                  key={option.value}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  id={`${listboxId}-opt-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={Boolean(option.disabled)}
                  className={[
                    'ui-dropdown__option body-lg',
                    isSelected ? 'is-selected' : '',
                    isHighlighted ? 'is-highlighted' : '',
                    option.disabled ? 'is-disabled' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onMouseEnter={() => {
                    if (!option.disabled) setHighlightedIndex(index);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(option)}
                >
                  <span className="ui-dropdown__option-content">
                    {option.icon && (
                      <span className="ui-dropdown__icon">
                        {renderIcon(option.icon)}
                      </span>
                    )}
                    <span className="ui-dropdown__text">{option.label}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {helperMessage && (
        <p
          id={helperId}
          aria-live="polite"
          role={hasError ? 'alert' : undefined}
          className="ui-dropdown__supporting body-sm"
        >
          {helperMessage}
        </p>
      )}
    </div>
  );
}