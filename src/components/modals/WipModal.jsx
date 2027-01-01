import React, { useRef, useState } from "react";
import { Pickaxe, X } from "lucide-react";
import ConfirmationModal from "./ConfirmationModal";
import "./WipModal.css";

// requireConfirm defaults to true so the direct WIP button still asks for confirmation
function WipModal({ onClose, requireConfirm = true }) {
  const modalRef = useRef(null);
  const [showConfirmBack, setShowConfirmBack] = useState(false);

  // Close immediately when requireConfirm is false; otherwise open ConfirmationModal
  const requestClose = () => {
    if (requireConfirm) {
      setShowConfirmBack(true);
    } else {
      onClose();
    }
  };

  // Handle clicking the dimmed backdrop outside the card
  const closeModal = (e) => {
    if (modalRef.current === e.target && !showConfirmBack) {
      requestClose();
    }
  };

  return (
    <div ref={modalRef} onClick={closeModal} className="wip-modal-backdrop">
      <div className="wip-modal-container">
        <button
          type="button"
          onClick={requestClose}
          className="wip-modal-close-btn"
          aria-label="Close modal"
        >
          <X size={30} />
        </button>

        <div className="wip-modal-card">
          <h1 className="wip-modal-title">WORK IN PROGRESS</h1>
          <p className="wip-modal-subtitle">
            This feature is currently under development.
          </p>
          <button
            type="button"
            onClick={requestClose}
            className="wip-modal-action-btn"
          >
            <Pickaxe size={18} />
            Back to Main Page
          </button>
        </div>
      </div>

      {showConfirmBack && (
        <ConfirmationModal
          title="Back to Main Page?"
          message="Do you want to close this dialog and return to the main page?"
          onCancel={() => setShowConfirmBack(false)}
          onConfirm={() => {
            setShowConfirmBack(false);
            onClose();
          }}
        />
      )}
    </div>
  );
}

export default WipModal;
