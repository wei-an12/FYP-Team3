import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, Check, ChevronDown, X } from "lucide-react";
import Button from "./Button";
import Dialog from "./Dialog";
import TextField from "./TextField";
import WipModal from "./WipModal";
import DiscardModal from "./DiscardModal";
import "./EditAppointmentModal.css";

const DEFAULT_APPOINTMENT = {
  patientName: "Lim Mei Ling",
  bookingId: "B20261112-001",
  date: "2026-11-12", // YYYY-MM-DD for <input type="date">
  displayDate: "Nov 12, 2026",
  time: "11:30 AM",
};

// Mock clinic time slots (replace with API/Firebase data later)
const CLINIC_SLOTS = [
  "09:00 AM",
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "02:00 PM",
  "02:30 PM",
  "03:00 PM",
  "03:30 PM",
  "04:00 PM",
  "04:30 PM",
];

// Mock booked slots keyed by YYYY-MM-DD
const MOCK_BOOKED_BY_DATE = {
  "2026-11-12": ["09:30 AM", "11:30 AM", "03:00 PM"],
  "2026-11-13": ["10:00 AM", "02:30 PM"],
};

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function EditAppointmentModal({
  open = true,
  appointment = DEFAULT_APPOINTMENT,
  bookedSlotsByDate = MOCK_BOOKED_BY_DATE,
  onClose,
  onSave,
}) {
  const [showWipModal, setShowWipModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  const [newDate, setNewDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState({});

  const patientName = appointment?.patientName || "Patient";
  const bookingId = appointment?.bookingId || "Booking ID";
  const currentDate = appointment?.date || "";
  const currentDisplayDate =
    appointment?.displayDate || formatDisplayDate(currentDate);
  const currentTime = appointment?.time || "";

  const minDate = useMemo(() => getTodayIso(), []);

  // Compute slot availability for the selected date
  const slotOptions = useMemo(() => {
    const booked = bookedSlotsByDate?.[newDate] || [];
    return CLINIC_SLOTS.map((slot) => ({
      time: slot,
      isBooked: booked.includes(slot),
      isSameAsCurrent: newDate === currentDate && slot === currentTime,
    }));
  }, [newDate, bookedSlotsByDate, currentDate, currentTime]);

  const availableCount = slotOptions.filter(
    (s) => !s.isBooked && !s.isSameAsCurrent
  ).length;

  const requestClose = useCallback(() => {
    if (showWipModal || showDiscardModal) return;
    const hasChanges = Boolean(newDate || timeSlot || reason.trim());
    if (hasChanges) {
      setShowDiscardModal(true);
    } else {
      onClose?.();
    }
  }, [newDate, timeSlot, reason, showWipModal, showDiscardModal, onClose]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && open && !showWipModal && !showDiscardModal) {
        requestClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, showWipModal, showDiscardModal, requestClose]);

  const handleDateChange = (e) => {
    const picked = e.target.value;
    setNewDate(picked);
    setTimeSlot(""); // reset time when date changes so booked slots aren't kept
    setErrors((prev) => ({ ...prev, newDate: "", timeSlot: "" }));
  };

  const handleTimeChange = (e) => {
    setTimeSlot(e.target.value);
    if (errors.timeSlot) {
      setErrors((prev) => ({ ...prev, timeSlot: "" }));
    }
  };

  const handleWipClose = () => {
    setShowWipModal(false);
    onClose?.();
  };

  const handleDiscardCancel = () => {
    setShowDiscardModal(false);
  };

  const handleDiscardConfirm = () => {
    setShowDiscardModal(false);
    onClose?.();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!newDate) {
      nextErrors.newDate = "Please select a new date.";
    }
    if (!timeSlot) {
      nextErrors.timeSlot = "Please select an available time slot.";
    } else {
      const selected = slotOptions.find((s) => s.time === timeSlot);
      if (selected?.isBooked) {
        nextErrors.timeSlot = "This slot is already booked. Choose another time.";
      } else if (selected?.isSameAsCurrent) {
        nextErrors.timeSlot = "Please choose a different date or time.";
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave?.({
      bookingId,
      patientName,
      previousDate: currentDate,
      previousTime: currentTime,
      newDate,
      newDisplayDate: formatDisplayDate(newDate),
      timeSlot,
      reason: reason.trim(),
    });

    setShowWipModal(true);
  };

  return (
    <>
      <Dialog
        open={open && !showWipModal && !showDiscardModal}
        onClose={requestClose}
        closeOnBackdropClick
        cancelLabel=""
        confirmLabel=""
        className="editappointment-dialog"
      >
        <form
          className="editappointment-modal"
          onSubmit={handleSubmit}
          noValidate
        >
          {/* Header */}
          <div className="editappointment-header">
            <div className="editappointment-identity">
              <div className="editappointment-avatar" aria-hidden="true">
                <Calendar size={24} strokeWidth={2.2} />
              </div>

              <div className="editappointment-identity-text">
                <h1 className="editappointment-name">Reschedule Appointment</h1>
                <p className="editappointment-subtitle">
                  Moving <strong>{patientName}</strong> ({bookingId}) from{" "}
                  {currentDisplayDate} at {currentTime}.
                </p>
              </div>
            </div>

            <div className="editappointment-close-wrap">
              <Button
                type="button"
                variant="text"
                size="xs"
                onClick={requestClose}
                aria-label="Close reschedule appointment modal"
              >
                <X size={20} strokeWidth={2.4} />
              </Button>
            </div>
          </div>

          {/* Form Fields */}
          <div className="editappointment-fields">
            {/* New Date using shared TextField */}
            <TextField
              id="editappointment-date"
              label="New Date"
              type="date"
              min={minDate}
              value={newDate}
              error={errors.newDate || false}
              onChange={handleDateChange}
            />

            {/* Time Slot dropdown styled to match TextField */}
            <div className="editappointment-field-group">
              <div
                className={`editappointment-select-box ${
                  errors.timeSlot ? "is-error" : ""
                } ${!newDate ? "is-disabled" : ""}`}
              >
                <label
                  htmlFor="editappointment-time"
                  className={`editappointment-select-label ${
                    timeSlot || newDate ? "is-floating" : ""
                  }`}
                >
                  Time Slot
                </label>
                <select
                  id="editappointment-time"
                  className="editappointment-select-input"
                  value={timeSlot}
                  onChange={handleTimeChange}
                  disabled={!newDate}
                >
                  <option value="">
                    {newDate ? "Select time slot" : "Pick a date first"}
                  </option>
                  {slotOptions.map((slot) => (
                    <option
                      key={slot.time}
                      value={slot.time}
                      disabled={slot.isBooked || slot.isSameAsCurrent}
                    >
                      {slot.time}
                      {slot.isBooked
                        ? " (Booked)"
                        : slot.isSameAsCurrent
                        ? " (Current)"
                        : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={20}
                  className="editappointment-select-icon"
                  aria-hidden="true"
                />
              </div>

              {newDate && !errors.timeSlot && (
                <p className="editappointment-helper-text">
                  {availableCount} slot{availableCount === 1 ? "" : "s"} available
                  on {formatDisplayDate(newDate)}
                </p>
              )}

              {errors.timeSlot && (
                <p className="editappointment-error-text" role="alert">
                  {errors.timeSlot}
                </p>
              )}
            </div>

            {/* Reason (Optional) using shared TextField */}
            <TextField
              id="editappointment-reason"
              label="Reason (Optional)"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {/* Footer using shared Button */}
          <div className="editappointment-footer">
            <Button
              type="button"
              variant="text"
              size="sm"
              onClick={requestClose}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={<Check size={18} strokeWidth={2.4} />}
            >
              Confirm
            </Button>
          </div>
        </form>
      </Dialog>

      {showDiscardModal && (
        <DiscardModal
          showWipOnConfirm={false}
          message="Any unsaved reschedule details will be lost. Are you sure to close this form?"
          onCancel={handleDiscardCancel}
          onConfirm={handleDiscardConfirm}
        />
      )}

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleWipClose} />
      )}
    </>
  );
}

export default EditAppointmentModal;
