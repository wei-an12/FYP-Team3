import React, { useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import Button from "./Button";
import Dialog from "./Dialog";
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
      <Dialog
        open={!showWipModal}
        onClose={onCancel}
        closeOnBackdropClick
        cancelLabel=""
        confirmLabel=""
        className="discard-dialog"
      >
        <div className="discard-content">
          <div className="discard-close-wrap">
            <Button
              type="button"
              variant="text"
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
              size="sm"
              onClick={onCancel}
            >
              Keep Editing
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={<Trash2 size={18} strokeWidth={2.2} aria-hidden="true" />}
              onClick={handleConfirmClick}
              className="discard-btn-confirm"
            >
              Discard
            </Button>
          </div>
        </div>
      </Dialog>

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleWipClose} />
      )}
    </>
  );
}

export default DiscardModal;
