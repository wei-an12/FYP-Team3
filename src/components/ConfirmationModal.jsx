import React, { useRef } from "react";
import "./ConfirmationModal.css";

function ConfirmationModal({
  title = "Leave this page?",
  message = "Are you sure you want to go back to the main page?",
  onConfirm,
  onCancel,
}) {
  const backdropRef = useRef(null);

  const handleBackdropClick = (e) => {
    if (backdropRef.current === e.target) {
      onCancel();
    }
  };

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdropClick}
      className="confirm-backdrop"
      role="dialog"
      aria-modal="true"
    >
      <div className="confirm-card">
        <h2 className="confirm-title">{title}</h2>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button
            type="button"
            onClick={onCancel}
            className="confirm-btn confirm-btn-no"
          >
            No
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="confirm-btn confirm-btn-yes"
          >
            Yes
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmationModal;
