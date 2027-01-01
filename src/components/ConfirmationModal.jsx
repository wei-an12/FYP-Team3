import React from "react";
import Button from "./Button";
import Dialog from "./Dialog";
import "./ConfirmationModal.css";

function ConfirmationModal({
  open = true,
  title = "Leave this page?",
  message = "Are you sure you want to go back to the main page?",
  confirmLabel = "Yes",
  cancelLabel = "No",
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      closeOnBackdropClick
      cancelLabel=""
      confirmLabel=""
      className="confirmation-dialog"
    >
      <div className="confirm-card">
        <h2 className="confirm-title">{title}</h2>
        <p className="confirm-message">{message}</p>

        <div className="confirm-actions">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="confirm-btn-no"
          >
            {cancelLabel}
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={onConfirm}
            className="confirm-btn-yes"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export default ConfirmationModal;
