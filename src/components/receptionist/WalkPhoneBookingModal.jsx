import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarPlus,
  Check,
  ChevronDown,
  Footprints,
  PhoneCall,
  X,
} from "lucide-react";
import WipModal from "./WipModal";
import DiscardModal from "./DiscardModal";
import "./WalkPhoneBookingModal.css";

const PATIENT_OPTIONS = [
  { id: "P001", label: "(123A) Lim Mei Ling" },
  { id: "P002", label: "(124B) Tan Wei Ming" },
  { id: "P003", label: "(125C) Nurul Aisyah" },
];

const TREATMENT_OPTIONS = [
  "Consultation",
  "Acupuncture",
  "Cupping",
  "Tuina Massage",
  "Herbal Refill",
];

const TIME_SLOTS = [
  "03:30 PM (Immediate)",
  "04:00 PM",
  "04:30 PM",
  "05:00 PM",
];

function WalkPhoneBookingModal({
  initialMode = "walk-in",
  patients = PATIENT_OPTIONS,
  onClose,
  onCreate,
}) {
  const backdropRef = useRef(null);
  const [showWipModal, setShowWipModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  const [mode, setMode] = useState(initialMode); // "walk-in" | "called"
  const [isFirstVisit, setIsFirstVisit] = useState("yes"); // "yes" | "no" (used when mode === "called")

  // Returning patient fields
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");
  const [hasNewAllergies, setHasNewAllergies] = useState("no"); // "yes" | "no"
  const [chiefComplaint, setChiefComplaint] = useState("");

  // First-time called patient fields
  const [guestName, setGuestName] = useState("");
  const [mobile, setMobile] = useState("");

  // Shared fields
  const [treatmentType, setTreatmentType] = useState(TREATMENT_OPTIONS[0]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [errors, setErrors] = useState({});

  const isFirstTimeCalledFlow = mode === "called" && isFirstVisit === "yes";

  const hasUnsavedChanges = () => {
    if (isFirstTimeCalledFlow) {
      return Boolean(guestName.trim() || mobile.trim() || chiefComplaint.trim());
    }
    return Boolean(chiefComplaint.trim() || hasNewAllergies === "yes");
  };

  const requestClose = () => {
    if (showWipModal) return;
    if (hasUnsavedChanges()) {
      setShowDiscardModal(true);
    } else {
      onClose?.();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !showWipModal && !showDiscardModal) {
        requestClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleBackdropClick = (e) => {
    if (backdropRef.current === e.target && !showWipModal && !showDiscardModal) {
      requestClose();
    }
  };

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    if (nextMode === "walk-in") {
      setIsFirstVisit("no");
    }
  };

  const handlePhoneChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 8);
    setMobile(digitsOnly);
    if (errors.mobile && digitsOnly.length === 8) {
      setErrors((prev) => ({ ...prev, mobile: "" }));
    }
  };

  const handleDiscardCancel = () => {
    setShowDiscardModal(false);
  };

  const handleDiscardConfirm = () => {
    setShowDiscardModal(false);
    onClose?.();
  };

  const handleWipClose = () => {
    setShowWipModal(false);
    onClose?.();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (isFirstTimeCalledFlow) {
      if (!guestName.trim()) {
        nextErrors.guestName = "Please enter patient name.";
      }
      if (mobile.length < 8) {
        nextErrors.mobile = "Please enter a valid 8-digit SG mobile number.";
      }
    } else if (!patientId) {
      nextErrors.patientId = "Please select a patient.";
    }

    if (!treatmentType) {
      nextErrors.treatmentType = "Please select a treatment type.";
    }
    if (!timeSlot) {
      nextErrors.timeSlot = "Please select a time slot.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const selectedPatient = patients.find((p) => p.id === patientId);

    onCreate?.(
      isFirstTimeCalledFlow
        ? {
            mode,
            isFirstVisit: true,
            name: guestName.trim(),
            mobile: `+65 ${mobile}`,
            treatmentType,
            timeSlot,
          }
        : {
            mode,
            isFirstVisit: false,
            patientId,
            patientLabel: selectedPatient?.label ?? "",
            hasNewAllergies: hasNewAllergies === "yes",
            treatmentType,
            timeSlot,
            chiefComplaint: chiefComplaint.trim(),
          }
    );

    setShowWipModal(true);
  };

  return (
    <>
      <div
        ref={backdropRef}
        onClick={handleBackdropClick}
        className="wpb-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="Walk-In / Phone Booking"
      >
        <form className="wpb-modal" onSubmit={handleSubmit} noValidate>
          {/* Header */}
          <div className="wpb-header">
            <div className="wpb-avatar" aria-hidden="true">
              <CalendarPlus size={24} strokeWidth={2.2} />
            </div>

            <button
              type="button"
              onClick={requestClose}
              className="wpb-icon-close"
              aria-label="Close booking modal"
            >
              <X size={26} strokeWidth={2.4} />
            </button>
          </div>

          <div className="wpb-title-block">
            <h1 className="wpb-title">Walk-In / Phone Booking</h1>
            <p className="wpb-subtitle">
              Assign a queue number and consultation slot for walk-in or called
              patient.
            </p>
          </div>

          <div className="wpb-fields">
            {/* Mode Toggle */}
            <div className="wpb-group">
              <span className="wpb-label">Mode</span>
              <div className="wpb-pill-row">
                <button
                  type="button"
                  onClick={() => handleModeChange("walk-in")}
                  className={`wpb-pill-btn ${mode === "walk-in" ? "is-selected" : ""}`}
                >
                  {mode === "walk-in" ? (
                    <Check size={16} strokeWidth={2.4} />
                  ) : (
                    <Footprints size={16} strokeWidth={2.2} />
                  )}
                  <span>Walk-In</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleModeChange("called")}
                  className={`wpb-pill-btn ${mode === "called" ? "is-selected" : ""}`}
                >
                  {mode === "called" ? (
                    <Check size={16} strokeWidth={2.4} />
                  ) : (
                    <PhoneCall size={16} strokeWidth={2.2} />
                  )}
                  <span>Called</span>
                </button>
              </div>
            </div>

            {/* First-Visit Toggle (only when Called) */}
            {mode === "called" && (
              <div className="wpb-group">
                <span className="wpb-label">First-Visit</span>
                <div className="wpb-pill-row">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFirstVisit("yes");
                      setErrors({});
                    }}
                    className={`wpb-pill-btn wpb-pill-compact ${
                      isFirstVisit === "yes" ? "is-selected" : ""
                    }`}
                  >
                    Yes
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsFirstVisit("no");
                      setErrors({});
                    }}
                    className={`wpb-pill-btn wpb-pill-compact ${
                      isFirstVisit === "no" ? "is-selected" : ""
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>
            )}

            {/* Branch A: First-time Called Patient */}
            {isFirstTimeCalledFlow ? (
              <>
                <div className="wpb-group">
                  <div
                    className={`wpb-outlined-field ${
                      errors.guestName ? "is-error" : ""
                    }`}
                  >
                    <label htmlFor="wpb-name" className="wpb-outlined-label">
                      Name
                    </label>
                    <input
                      id="wpb-name"
                      type="text"
                      className="wpb-text-input"
                      value={guestName}
                      onChange={(e) => {
                        setGuestName(e.target.value);
                        if (errors.guestName) {
                          setErrors((p) => ({ ...p, guestName: "" }));
                        }
                      }}
                      placeholder="Mei Ling"
                    />
                  </div>
                  {errors.guestName && (
                    <p className="wpb-error-text" role="alert">
                      {errors.guestName}
                    </p>
                  )}
                </div>

                <div className="wpb-group">
                  <div
                    className={`wpb-outlined-field ${
                      errors.mobile ? "is-error" : ""
                    }`}
                  >
                    <label htmlFor="wpb-mobile" className="wpb-outlined-label">
                      Mobile Number
                    </label>
                    <div className="wpb-phone-row">
                      <span className="wpb-phone-prefix">+65</span>
                      <input
                        id="wpb-mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={8}
                        className="wpb-phone-input"
                        value={mobile}
                        onChange={handlePhoneChange}
                        placeholder="99999999"
                      />
                      {errors.mobile && (
                        <AlertCircle
                          size={20}
                          className="wpb-error-icon"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>
                  {errors.mobile && (
                    <p className="wpb-error-text" role="alert">
                      {errors.mobile}
                    </p>
                  )}
                </div>
              </>
            ) : (
              /* Branch B: Returning Patient (Walk-In or Called + First-Visit No) */
              <>
                <div className="wpb-group">
                  <div
                    className={`wpb-outlined-field ${
                      errors.patientId ? "is-error" : ""
                    }`}
                  >
                    <label htmlFor="wpb-patient" className="wpb-outlined-label">
                      Patient
                    </label>
                    <div className="wpb-select-wrap">
                      <select
                        id="wpb-patient"
                        className="wpb-select-input"
                        value={patientId}
                        onChange={(e) => {
                          setPatientId(e.target.value);
                          if (errors.patientId) {
                            setErrors((p) => ({ ...p, patientId: "" }));
                          }
                        }}
                      >
                        {patients.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={20}
                        className="wpb-select-icon"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  {errors.patientId && (
                    <p className="wpb-error-text" role="alert">
                      {errors.patientId}
                    </p>
                  )}
                </div>

                <div className="wpb-group">
                  <span className="wpb-label">Any new allergies?</span>
                  <div className="wpb-pill-row">
                    <button
                      type="button"
                      onClick={() => setHasNewAllergies("yes")}
                      className={`wpb-pill-btn wpb-pill-compact ${
                        hasNewAllergies === "yes" ? "is-selected" : ""
                      }`}
                    >
                      Yes
                    </button>

                    <button
                      type="button"
                      onClick={() => setHasNewAllergies("no")}
                      className={`wpb-pill-btn wpb-pill-compact ${
                        hasNewAllergies === "no" ? "is-selected" : ""
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Shared: Treatment Type */}
            <div className="wpb-group">
              <div className="wpb-outlined-field">
                <label htmlFor="wpb-treatment" className="wpb-outlined-label">
                  Treatment Type
                </label>
                <div className="wpb-select-wrap">
                  <select
                    id="wpb-treatment"
                    className="wpb-select-input"
                    value={treatmentType}
                    onChange={(e) => setTreatmentType(e.target.value)}
                  >
                    {TREATMENT_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={20}
                    className="wpb-select-icon"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Shared: Time Slot */}
            <div className="wpb-group">
              <div className="wpb-outlined-field">
                <label htmlFor="wpb-slot" className="wpb-outlined-label">
                  Time Slot
                </label>
                <div className="wpb-select-wrap">
                  <select
                    id="wpb-slot"
                    className="wpb-select-input"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={20}
                    className="wpb-select-icon"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Chief Complaint (only for returning patient flow, matching screenshot) */}
            {!isFirstTimeCalledFlow && (
              <div className="wpb-group">
                <div className="wpb-outlined-field">
                  <label
                    htmlFor="wpb-complaint"
                    className="wpb-outlined-label"
                  >
                    Chief Complaint (Optional)
                  </label>
                  <input
                    id="wpb-complaint"
                    type="text"
                    className="wpb-text-input"
                    value={chiefComplaint}
                    onChange={(e) => setChiefComplaint(e.target.value)}
                    placeholder="Back Pain"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="wpb-footer">
            <button
              type="button"
              onClick={requestClose}
              className="wpb-btn-cancel"
            >
              Cancel
            </button>

            <button type="submit" className="wpb-btn-create">
              <Check size={18} strokeWidth={2.4} />
              <span>Create</span>
            </button>
          </div>
        </form>
      </div>

      {showDiscardModal && (
        <DiscardModal
          showWipOnConfirm={false}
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

export default WalkPhoneBookingModal;
