import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, IdCard, UserCheck, X } from "lucide-react";
import WipModal from "./WipModal";
import "./UpdateCheckInModal.css";

const DEFAULT_APPOINTMENT = {
  name: "Lim Mei Ling",
  queueNumber: "123A",
  date: "Nov 12, 2026",
  time: "09:30 AM",
  status: "Scheduled",
  mobile: "+65 9999 9999",
  address: "Blk 123 #01-01, Jurong West St 1, 640123",
};

function getStatusBadgeClass(status = "") {
  const normalized = status.toLowerCase();
  if (normalized === "completed" || normalized === "checked in") {
    return "uci-badge-status--completed";
  }
  if (normalized === "cancelled") {
    return "uci-badge-status--cancelled";
  }
  return "uci-badge-status--scheduled";
}

function splitSgMobile(mobile = "") {
  const trimmed = mobile.trim();
  if (trimmed.startsWith("+65")) {
    return {
      prefix: "+65",
      number: trimmed.replace(/^\+65\s*/, "").replace(/\D/g, "").slice(0, 8),
    };
  }
  return {
    prefix: "+65",
    number: trimmed.replace(/\D/g, "").slice(0, 8),
  };
}

function UpdateCheckInModal({
  appointment = DEFAULT_APPOINTMENT,
  onClose,
  onCheckIn,
}) {
  const backdropRef = useRef(null);
  const [showWipModal, setShowWipModal] = useState(false);

  const [sameNumber, setSameNumber] = useState(false);
  const [newMobile, setNewMobile] = useState(
    () => splitSgMobile(appointment.mobile).number
  );
  const [phoneError, setPhoneError] = useState("");

  const [hasNewAllergies, setHasNewAllergies] = useState(false);
  const [allergyNotes, setAllergyNotes] = useState("");

  const [addressLatest, setAddressLatest] = useState(true);
  const [newAddress, setNewAddress] = useState("");

  const { prefix: mobilePrefix } = splitSgMobile(appointment.mobile);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !showWipModal) onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, showWipModal]);

  const handleBackdropClick = (e) => {
    if (backdropRef.current === e.target && !showWipModal) {
      onClose?.();
    }
  };

  const handleWipClose = () => {
    setShowWipModal(false);
    onClose?.();
  };

  const handlePhoneChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 8);
    setNewMobile(digitsOnly);

    if (phoneError && digitsOnly.length === 8) {
      setPhoneError("");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const digitsOnly = newMobile.replace(/\D/g, "");
    if (!sameNumber && digitsOnly.length < 8) {
      setPhoneError("Please enter a valid number.");
      return;
    }

    setPhoneError("");

    const resolvedMobile = sameNumber
      ? appointment.mobile
      : `${mobilePrefix} ${digitsOnly}`;

    onCheckIn?.({
      bookingId: appointment.bookingId,
      sameNumber,
      mobile: resolvedMobile,
      hasNewAllergies,
      allergyNotes: hasNewAllergies ? allergyNotes.trim() : "",
      addressLatest,
      address: addressLatest ? appointment.address : newAddress.trim(),
    });

    setShowWipModal(true);
  };

  const displayName = appointment.queueNumber
    ? `${appointment.name} (${appointment.queueNumber})`
    : appointment.name;

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdropClick}
      className="uci-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Update Check-In"
    >
      <form className="uci-modal" onSubmit={handleSubmit} noValidate>
        {/* Header */}
        <div className="uci-header">
          <div className="uci-identity">
            <div className="uci-avatar" aria-hidden="true">
              <IdCard size={28} strokeWidth={2.2} />
            </div>

            <div className="uci-identity-text">
              <div className="uci-badges">
                <span className="uci-badge uci-badge-meta">
                  {appointment.date}
                </span>
                <span className="uci-badge uci-badge-meta">
                  {appointment.time}
                </span>
                <span
                  className={`uci-badge ${getStatusBadgeClass(
                    appointment.status
                  )}`}
                >
                  {appointment.status}
                </span>
              </div>
              <h1 className="uci-name">{displayName}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="uci-icon-close"
            aria-label="Close check-in modal"
          >
            <X size={28} strokeWidth={2.4} />
          </button>
        </div>

        {/* Verification Checklist */}
        <div className="uci-questions">
          {/* 1. Mobile Number */}
          <div className="uci-question-block">
            <p className="uci-question-text">
              1. Is the number still the same ({appointment.mobile})?
            </p>
            <div
              className="uci-toggle-row"
              role="group"
              aria-label="Same mobile number"
            >
              <button
                type="button"
                onClick={() => {
                  setSameNumber(true);
                  setPhoneError("");
                }}
                className={`uci-pill-btn ${sameNumber ? "is-selected" : ""}`}
              >
                {sameNumber && <Check size={16} strokeWidth={2.5} />}
                <span>Yes</span>
              </button>
              <button
                type="button"
                onClick={() => setSameNumber(false)}
                className={`uci-pill-btn ${!sameNumber ? "is-selected" : ""}`}
              >
                {!sameNumber && <Check size={16} strokeWidth={2.5} />}
                <span>No</span>
              </button>
            </div>

            {!sameNumber && (
              <>
                <div
                  className={`uci-outlined-field ${
                    phoneError ? "is-error" : ""
                  }`}
                >
                  <label
                    htmlFor="uci-new-mobile"
                    className="uci-outlined-label"
                  >
                    Mobile Number
                  </label>
                  <div className="uci-phone-row">
                    <span className="uci-phone-prefix">{mobilePrefix}</span>
                    <input
                      id="uci-new-mobile"
                      type="tel"
                      inputMode="numeric"
                      maxLength={8}
                      aria-invalid={Boolean(phoneError)}
                      aria-describedby={
                        phoneError ? "uci-mobile-error" : undefined
                      }
                      className="uci-phone-input"
                      value={newMobile}
                      onChange={handlePhoneChange}
                      placeholder="99999999"
                    />
                    {phoneError && (
                      <AlertCircle
                        size={22}
                        className="uci-error-icon"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>

                {phoneError && (
                  <p id="uci-mobile-error" className="uci-error-text" role="alert">
                    {phoneError}
                  </p>
                )}
              </>
            )}
          </div>

          {/* 2. Allergies / Medical Conditions */}
          <div className="uci-question-block">
            <p className="uci-question-text">
              2. Any new allergies / medical conditions?
            </p>
            <div
              className="uci-toggle-row"
              role="group"
              aria-label="New allergies or medical conditions"
            >
              <button
                type="button"
                onClick={() => setHasNewAllergies(true)}
                className={`uci-pill-btn ${hasNewAllergies ? "is-selected" : ""}`}
              >
                {hasNewAllergies && <Check size={16} strokeWidth={2.5} />}
                <span>Yes</span>
              </button>
              <button
                type="button"
                onClick={() => setHasNewAllergies(false)}
                className={`uci-pill-btn ${!hasNewAllergies ? "is-selected" : ""}`}
              >
                {!hasNewAllergies && <Check size={16} strokeWidth={2.5} />}
                <span>No</span>
              </button>
            </div>

            {hasNewAllergies && (
              <div className="uci-outlined-field">
                <label
                  htmlFor="uci-allergy-notes"
                  className="uci-outlined-label"
                >
                  Allergy / Condition Details
                </label>
                <input
                  id="uci-allergy-notes"
                  type="text"
                  className="uci-text-input"
                  value={allergyNotes}
                  onChange={(e) => setAllergyNotes(e.target.value)}
                  placeholder="Enter new allergy or condition..."
                />
              </div>
            )}
          </div>

          {/* 3. Address */}
          <div className="uci-question-block">
            <p className="uci-question-text">
              3. Is the address latest ({appointment.address})?
            </p>
            <div
              className="uci-toggle-row"
              role="group"
              aria-label="Address is latest"
            >
              <button
                type="button"
                onClick={() => setAddressLatest(true)}
                className={`uci-pill-btn ${addressLatest ? "is-selected" : ""}`}
              >
                {addressLatest && <Check size={16} strokeWidth={2.5} />}
                <span>Yes</span>
              </button>
              <button
                type="button"
                onClick={() => setAddressLatest(false)}
                className={`uci-pill-btn ${!addressLatest ? "is-selected" : ""}`}
              >
                {!addressLatest && <Check size={16} strokeWidth={2.5} />}
                <span>No</span>
              </button>
            </div>

            {!addressLatest && (
              <div className="uci-outlined-field">
                <label htmlFor="uci-new-address" className="uci-outlined-label">
                  New Address
                </label>
                <input
                  id="uci-new-address"
                  type="text"
                  className="uci-text-input"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Enter updated address..."
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="uci-footer">
          <button type="button" onClick={onClose} className="uci-btn-cancel">
            Cancel
          </button>

          <button type="submit" className="uci-btn-checkin">
            <UserCheck size={18} strokeWidth={2.2} />
            <span>Check In</span>
          </button>
        </div>
      </form>

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleWipClose} />
      )}
    </div>
  );
}

export default UpdateCheckInModal;
