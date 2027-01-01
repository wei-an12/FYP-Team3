import React, { useRef, useState } from "react";
import { IdCard, UserCheck, X } from "lucide-react";
import "./PatientAppointmentModal.css";

const INITIAL_APPOINTMENT = {
  date: "Nov 12, 2026",
  time: "09:30 AM",
  status: "Scheduled",
  name: "Lim Mei Ling",
  mobile: "+65 9999 9999",
  nricLast4: "123A",
  assignedPhysician: "Dr. Yong",
  treatmentType: "Consultation",
  allergies: "Alcohol",
};

const STATUS_CLASS_MAP = {
  completed: "pa-badge-status--completed",
  cancelled: "pa-badge-status--cancelled",
  scheduled: "pa-badge-status--scheduled",
  reschedule: "pa-badge-status--scheduled",
};

function getStatusBadgeClass(status) {
  const key = String(status || "").trim().toLowerCase();
  return STATUS_CLASS_MAP[key] || "pa-badge-status";
}

function PatientAppointmentModal({
  onClose,
  appointmentData = INITIAL_APPOINTMENT,
  onStatusUpdate,
}) {
  const modalRef = useRef(null);
  const [appointment, setAppointment] = useState(appointmentData);

  const normalizedStatus = String(appointment.status || "")
    .trim()
    .toLowerCase();
  const showVisitActions =
    normalizedStatus === "scheduled" || normalizedStatus === "reschedule";

  const closeModal = (e) => {
    if (modalRef.current === e.target) {
      onClose();
    }
  };

  const updateStatus = (nextStatus) => {
    setAppointment((prev) => ({ ...prev, status: nextStatus }));
    onStatusUpdate?.(nextStatus);
  };

  const handleStatusChange = (e) => {
    updateStatus(e.target.value);
  };

  return (
    <div ref={modalRef} onClick={closeModal} className="pa-backdrop">
      <div
        className="pa-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Scheduled Appointment"
      >
        {/* Top Header */}
        <div className="pa-header">
          <div className="pa-identity">
            <div className="pa-avatar" aria-hidden="true">
              <IdCard size={28} strokeWidth={2.2} />
            </div>

            <div className="pa-identity-text">
              <div className="pa-badges">
                <span className="pa-badge pa-badge-meta">{appointment.date}</span>
                <span className="pa-badge pa-badge-meta">{appointment.time}</span>
                <span
                  className={`pa-badge ${getStatusBadgeClass(appointment.status)}`}
                >
                  {appointment.status}
                </span>
              </div>
              <h1 className="pa-name">{appointment.name}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pa-icon-close"
            aria-label="Close appointment modal"
          >
            <X size={28} strokeWidth={2.4} />
          </button>
        </div>

        {/* Info Box */}
        <div className="pa-info-panel">
          <div className="pa-grid">
            <div className="pa-field">
              <span className="pa-label">Mobile Number</span>
              <span className="pa-value">{appointment.mobile}</span>
            </div>

            <div className="pa-field">
              <span className="pa-label">NRIC (Last 4)</span>
              <span className="pa-value">{appointment.nricLast4}</span>
            </div>

            <div className="pa-field">
              <span className="pa-label">Assigned Physician</span>
              <span className="pa-value">{appointment.assignedPhysician}</span>
            </div>

            <div className="pa-field">
              <span className="pa-label">Treatment Type</span>
              <span className="pa-value">{appointment.treatmentType}</span>
            </div>

            <div className="pa-field">
              <span className="pa-label">Allergies</span>
              <span className="pa-value">{appointment.allergies}</span>
            </div>

            {/* Optional test dropdown—remove once driven by your table/database */}
            <div className="pa-field">
              <label className="pa-label" htmlFor="pa-status-select">
                Status (Test)
              </label>
              <select
                id="pa-status-select"
                value={appointment.status}
                onChange={handleStatusChange}
                className="pa-input"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pa-footer">
          {showVisitActions ? (
            <>
              <button
                type="button"
                onClick={() => updateStatus("Cancelled")}
                className="pa-btn pa-btn-danger-outline"
              >
                Cancel Visit
              </button>

              <button
                type="button"
                onClick={() => updateStatus("Scheduled")}
                className="pa-btn pa-btn-outline"
              >
                Reschedule
              </button>

              <button
                type="button"
                onClick={() => updateStatus("Completed")}
                className="pa-btn pa-btn-primary"
              >
                <UserCheck size={18} strokeWidth={2.2} />
                Check In
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="pa-btn pa-btn-outline"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default PatientAppointmentModal;
