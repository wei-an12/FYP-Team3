import React, { useEffect, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import Button from "./Button";
import WipModal from "./WipModal";
import "./DiscardModal.css";

function DiscardModal({
  title = "Discard Changes?",
  message = "Any unsaved patient details you entered will be lost. Are you sure to close this form?",
  onCancel,
  onConfirm,
  showWipOnConfirm = false,
}) {
  const [showWipModal, setShowWipModal] = useState(false);

  useEffect(() => {
    if (showWipModal) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onCancel?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, showWipModal]);

  const handleConfirmClick = () => {
    if (showWipOnConfirm) {
      setShowWipModal(true);
    } else {
      onConfirm?.();
    }
  };

  const handleWipClose = () => {
    setShowWipModal(false);
    onConfirm?.();
  };

  return (
    <>
      {!showWipModal && (
        <div
          className="discard-scrim"
          role="dialog"
          aria-modal="true"
          onClick={onCancel}
        >
          <div
            className="discard-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="discard-content">
              <div className="discard-close-wrap">
                <Button
                  type="button"
                  variant="text"
                  color="primary"
                  size="xs"
                  onClick={onCancel}
                  aria-label="Close discard confirmation dialog"
                >
                  <X size={20} strokeWidth={2.2} />
                </Button>
              </div>

              <div className="discard-icon-badge" aria-hidden="true">
                <AlertTriangle size={26} strokeWidth={2.2} />
              </div>

              <h2 className="discard-title">{title}</h2>
              <p className="discard-message">{message}</p>

              <div className="discard-actions">
                <Button
                  type="button"
                  variant="text"
                  color="primary"
                  size="sm"
                  onClick={onCancel}
                >
                  Keep Editing
                </Button>

                <Button
                  type="button"
                  variant="filled"
                  color="error"
                  size="sm"
                  icon={<Trash2 size={18} strokeWidth={2.2} aria-hidden="true" />}
                  onClick={handleConfirmClick}
                >
                  Discard
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleWipClose} />
      )}
    </>
  );
}

export default DiscardModal;
