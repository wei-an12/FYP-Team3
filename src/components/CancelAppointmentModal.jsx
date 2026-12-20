import React, { useRef, useState } from "react";
import { CalendarX2, Check, X } from "lucide-react";
import ConfirmationModal from "./ConfirmationModal";
import "./CancelAppointmentModal.css";

const DEFAULT_APPOINTMENT = {
  patientName: "Lim Mei Ling",
  bookingId: "B20261112-001",
};

function CancelAppointmentModal({
  appointmentData = DEFAULT_APPOINTMENT,
  onConfirm,
  onCancel,
  onClose,
}) {
  const backdropRef = useRef(null);
  const [reason, setReason] = useState("");
  const [showConfirmStep, setShowConfirmStep] = useState(false);

  const patientName = appointmentData?.patientName || "Patient";
  const bookingId = appointmentData?.bookingId || "Booking ID";

  const closeSelf = () => {
    (onClose ?? onCancel)?.();
  };

  const handleBackdropClick = (e) => {
    if (backdropRef.current === e.target && !showConfirmStep) {
      onCancel?.();
    }
  };

  const handleFinalConfirm = () => {
    setShowConfirmStep(false);
    onConfirm?.({
      bookingId,
      patientName,
      reason: reason.trim(),
    });
    closeSelf();
  };

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdropClick}
      className="confirm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-appointment-title"
    >
      <div className="confirm-card">
        <button
          type="button"
          onClick={onCancel}
          className="confirm-close-btn"
          aria-label="Close Cancel Appointment dialog"
        >
          <X size={24} strokeWidth={2.2} />
        </button>

        <div className="confirm-icon-badge" aria-hidden="true">
          <CalendarX2 size={26} strokeWidth={2.2} />
        </div>

        <h2 id="cancel-appointment-title" className="confirm-title">
          Cancel Appointment
        </h2>

        <p className="confirm-message">
          Are you sure to cancel {patientName} ({bookingId}) appointment?
        </p>

        <div className="cancel-reason-group">
          <label htmlFor="cancel-reason-input" className="cancel-reason-label">
            Reason (Optional)
          </label>
          <textarea
            id="cancel-reason-input"
            className="cancel-reason-input"
            rows={2}
            placeholder="Enter cancellation reason..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <div className="confirm-actions">
          <button
            type="button"
            onClick={onCancel}
            className="confirm-btn confirm-btn-no"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => setShowConfirmStep(true)}
            className="confirm-btn confirm-btn-yes"
          >
            <Check size={18} strokeWidth={2.2} />
            <span>Confirm</span>
          </button>
        </div>
      </div>

      {showConfirmStep && (
        <ConfirmationModal
          title="Confirm Cancellation?"
          message={`Please confirm again to cancel ${patientName} (${bookingId}).`}
          onCancel={() => setShowConfirmStep(false)}
          onConfirm={handleFinalConfirm}
        />
      )}
    </div>
  );
}

export default CancelAppointmentModal;
