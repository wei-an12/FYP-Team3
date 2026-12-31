import React, { useState } from "react";
import { Pickaxe } from "lucide-react";
import Button from "./Button";
import "./WipModal.css";

// requireConfirm defaults to true so the direct WIP button still asks for confirmation
function WipModal({ onClose, requireConfirm = true }) {
  const [showConfirmBack, setShowConfirmBack] = useState(false);

  // Close immediately when requireConfirm is false; otherwise open confirmation view
  const requestClose = () => {
    if (requireConfirm) {
      setShowConfirmBack(true);
    } else {
      onClose?.();
    }
  };

  return (
    <div
      className="wip-scrim"
      role="dialog"
      aria-modal="true"
      onClick={showConfirmBack ? () => setShowConfirmBack(false) : requestClose}
    >
      <div
        className="wip-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {!showConfirmBack ? (
          <div className="wip-modal-card">
            <h1 className="wip-modal-title">WORK IN PROGRESS</h1>
            <p className="wip-modal-subtitle">
              This feature is currently under development.
            </p>
            <Button
              type="button"
              variant="filled"
              color="primary"
              size="md"
              icon={<Pickaxe size={18} />}
              onClick={requestClose}
              className="wip-modal-action-btn"
            >
              Back to Main Page
            </Button>
          </div>
        ) : (
          <div className="wip-confirm-card">
            <h2 className="wip-confirm-title">Back to Main Page?</h2>
            <p className="wip-confirm-text">
              Do you want to close this dialog and return to the main page?
            </p>
            <div className="wip-confirm-actions">
              <Button
                type="button"
                variant="outlined"
                color="primary"
                size="sm"
                onClick={() => setShowConfirmBack(false)}
              >
                Keep Viewing
              </Button>
              <Button
                type="button"
                variant="filled"
                color="primary"
                size="sm"
                onClick={() => {
                  setShowConfirmBack(false);
                  onClose?.();
                }}
              >
                Yes, Go Back
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default WipModal;
