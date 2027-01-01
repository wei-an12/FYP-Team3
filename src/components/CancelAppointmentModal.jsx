import React, { useState } from "react";
import { CalendarX2, Check, X } from "lucide-react";
import Button from "./Button";
import Dialog from "./Dialog";
import ConfirmationModal from "./ConfirmationModal";
import "./CancelAppointmentModal.css";

const DEFAULT_APPOINTMENT = {
  patientName: "Lim Mei Ling",
  bookingId: "B20261112-001",
};

function CancelAppointmentModal({
  open = true,
  appointmentData = DEFAULT_APPOINTMENT,
  onConfirm,
  onCancel,
  onClose,
}) {
  const [reason, setReason] = useState("");
  const [showConfirmStep, setShowConfirmStep] = useState(false);

  const patientName = appointmentData?.patientName || "Patient";
  const bookingId = appointmentData?.bookingId || "Booking ID";

  const closeSelf = () => {
    (onClose ?? onCancel)?.();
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
    <>
      <Dialog
        open={open && !showConfirmStep}
        onClose={onCancel}
        closeOnBackdropClick
        cancelLabel=""
        confirmLabel=""
        className="cancel-appointment-dialog"
      >
        <div className="confirm-card">
          <div className="confirm-close-wrap">
            <Button
              type="button"
              variant="text"
              size="xs"
              onClick={onCancel}
              aria-label="Close Cancel Appointment dialog"
            >
              <X size={20} strokeWidth={2.2} />
            </Button>
          </div>

          <div className="confirm-icon-badge" aria-hidden="true">
            <CalendarX2 size={26} strokeWidth={2.2} />
          </div>

          <h2 className="confirm-title">Cancel Appointment</h2>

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
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={<Check size={18} strokeWidth={2.2} />}
              onClick={() => setShowConfirmStep(true)}
              className="confirm-btn-yes"
            >
              Confirm
            </Button>
          </div>
        </div>
      </Dialog>

      {showConfirmStep && (
        <ConfirmationModal
          title="Confirm Cancellation?"
          message={`Please confirm again to cancel ${patientName} (${bookingId}).`}
          onCancel={() => setShowConfirmStep(false)}
          onConfirm={handleFinalConfirm}
        />
      )}
    </>
  );
}

export default CancelAppointmentModal;
