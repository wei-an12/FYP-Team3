import { useEffect, useState } from "react";
import Button from "./Button";
import TextField from "./TextField";
import "./PatientSearchBox.css";

export default function PatientSearchBox({
  value,
  onChange,
  onClear,
  placeholderLabel = "Search patient",
  helpTitle = "Search Tips",
  helpText = "Search by patient name or phone number.",
  confirmLabel = "Got it",
  showHelp = true,
  maxWidth = "340px",
  className = "",
  id,
  name,
  disabled = false,
}) {
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!helpOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setHelpOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [helpOpen]);

  const hasValue = Boolean(value);
  const showTrailingIcon = hasValue || showHelp;

  const handleTrailingClick = () => {
    if (hasValue) {
      onClear?.();
    } else if (showHelp) {
      setHelpOpen(true);
    }
  };

  return (
    <div
      className={`patient-search ${className}`.trim()}
      style={maxWidth ? { "--search-max-width": maxWidth } : undefined}
    >
      <TextField
        id={id}
        name={name}
        label={placeholderLabel}
        value={value}
        onChange={onChange}
        disabled={disabled}
        leadingIcon={
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
        }
        trailingIcon={
          showTrailingIcon ? (
            hasValue ? (
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            ) : (
              <i className="fa-regular fa-circle-question" aria-hidden="true" />
            )
          ) : null
        }
        onTrailingIconClick={showTrailingIcon ? handleTrailingClick : undefined}
        bg="var(--color-surface-container-lowest)"
        className="patient-search__field"
      />

      {helpOpen && (
        <div
          className="patient-search__scrim"
          role="dialog"
          aria-modal="true"
          aria-labelledby="search-tips-title"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="patient-search__dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="search-tips-title" className="patient-search__dialog-title">
              {helpTitle}
            </h2>
            <p className="patient-search__dialog-text">{helpText}</p>
            <div className="patient-search__dialog-actions">
              <Button
                type="button"
                variant="filled"
                color="primary"
                size="sm"
                onClick={() => setHelpOpen(false)}
              >
                {confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
