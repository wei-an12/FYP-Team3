import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import WipModal from "./WipModal";
import "./DiscardModal.css";

function DiscardModal({
  title = "Discard Changes?",
  message = "Any unsaved patient details you entered will be lost. Are you sure to close this form?",
  onCancel,
  onConfirm,
  showWipOnConfirm = false,
}) {
  const backdropRef = useRef(null);
  const [showWipModal, setShowWipModal] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !showWipModal) {
        onCancel?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, showWipModal]);

  const handleBackdropClick = (e) => {
    if (backdropRef.current === e.target && !showWipModal) {
      onCancel?.();
    }
  };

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
      <div
        ref={backdropRef}
        onClick={handleBackdropClick}
        className="discard-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="discard-modal-title"
      >
        <div className="discard-card">
          <button
            type="button"
            onClick={onCancel}
            className="discard-close-btn"
            aria-label="Close discard confirmation dialog"
          >
            <X size={24} strokeWidth={2.2} />
          </button>

          <div className="discard-icon-badge" aria-hidden="true">
            <AlertTriangle size={26} strokeWidth={2.2} />
          </div>

          <h2 id="discard-modal-title" className="discard-title">
            {title}
          </h2>

          <p className="discard-message">{message}</p>

          <div className="discard-actions">
            <button
              type="button"
              onClick={onCancel}
              className="discard-btn discard-btn-cancel"
            >
              Keep Editing
            </button>

            <button
              type="button"
              onClick={handleConfirmClick}
              className="discard-btn discard-btn-confirm"
            >
              <Trash2 size={18} strokeWidth={2.2} aria-hidden="true" />
              <span>Discard</span>
            </button>
          </div>
        </div>
      </div>

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleWipClose} />
      )}
    </>
  );
}

export default DiscardModal;
