import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, IdCard, X } from "lucide-react";
import WipModal from "./WipModal";
import "./UpdatePatientProfileModal.css";

const DEFAULT_PATIENT = {
  name: "Lim Mei Ling",
  queueNumber: "123A",
  age: 31,
  mobile: "+65 9999 9999",
  address: "Blk 123 #01-01, Jurong West St 1, 640123",
  allergies: "",
};

function splitSgMobile(mobile = "") {
  const trimmed = mobile.trim();
  const prefix = trimmed.startsWith("+65") ? "+65" : "+65";
  const digits = trimmed
    .replace(/^\+65\s*/, "")
    .replace(/\D/g, "")
    .slice(0, 8);
  return { prefix, number: digits };
}

function UpdatePatientProfileModal({
  patient = DEFAULT_PATIENT,
  onClose,
  onSave,
}) {
  const backdropRef = useRef(null);
  const [showWipModal, setShowWipModal] = useState(false);

  const initialPhone = splitSgMobile(patient.mobile);
  const [mobile, setMobile] = useState(initialPhone.number);
  const [phoneError, setPhoneError] = useState("");
  const [address, setAddress] = useState(patient.address ?? "");
  const [allergies, setAllergies] = useState(patient.allergies ?? "");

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
    setMobile(digitsOnly);
    if (phoneError && digitsOnly.length === 8) {
      setPhoneError("");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const digitsOnly = mobile.replace(/\D/g, "");

    if (digitsOnly.length < 8) {
      setPhoneError("Please enter a valid number.");
      return;
    }

    setPhoneError("");
    onSave?.({
      ...patient,
      mobile: `${initialPhone.prefix} ${digitsOnly}`,
      address: address.trim(),
      allergies: allergies.trim(),
    });

    setShowWipModal(true);
  };

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdropClick}
      className="upp-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Patient Profile"
    >
      <form className="upp-modal" onSubmit={handleSubmit} noValidate>
        {/* Header */}
        <div className="upp-header">
          <div className="upp-identity">
            <div className="upp-avatar" aria-hidden="true">
              <IdCard size={28} strokeWidth={2.2} />
            </div>

            <div className="upp-identity-text">
              <div className="upp-badges">
                {patient.queueNumber && (
                  <span className="upp-badge upp-badge-meta">
                    {patient.queueNumber}
                  </span>
                )}
                {patient.age != null && (
                  <span className="upp-badge upp-badge-meta">
                    {patient.age} y.o
                  </span>
                )}
              </div>
              <h1 className="upp-name">{patient.name}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="upp-icon-close"
            aria-label="Close edit patient profile modal"
          >
            <X size={28} strokeWidth={2.4} />
          </button>
        </div>

        {/* Form Fields */}
        <div className="upp-questions">
          {/* Mobile Number */}
          <div className="upp-question-block">
            <div
              className={`upp-outlined-field ${phoneError ? "is-error" : ""}`}
            >
              <label htmlFor="upp-mobile" className="upp-outlined-label">
                Mobile Number
              </label>
              <div className="upp-phone-row">
                <span className="upp-phone-prefix">{initialPhone.prefix}</span>
                <input
                  id="upp-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  aria-invalid={Boolean(phoneError)}
                  aria-describedby={phoneError ? "upp-mobile-error" : undefined}
                  className="upp-phone-input"
                  value={mobile}
                  onChange={handlePhoneChange}
                  placeholder="99999999"
                />
                {phoneError && (
                  <AlertCircle
                    size={22}
                    className="upp-error-icon"
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>

            {phoneError && (
              <p id="upp-mobile-error" className="upp-error-text" role="alert">
                {phoneError}
              </p>
            )}
          </div>

          {/* Address */}
          <div className="upp-question-block">
            <div className="upp-outlined-field">
              <label htmlFor="upp-address" className="upp-outlined-label">
                Address
              </label>
              <input
                id="upp-address"
                type="text"
                className="upp-text-input"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter address..."
              />
            </div>
          </div>

          {/* Allergies */}
          <div className="upp-question-block">
            <div className="upp-outlined-field upp-allergies-field">
              <label htmlFor="upp-allergies" className="upp-outlined-label">
                Allergies (Optional)
              </label>
              <textarea
                id="upp-allergies"
                rows={3}
                className="upp-textarea-input"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Enter allergies or medical notes..."
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="upp-footer">
          <button type="button" onClick={onClose} className="upp-btn-cancel">
            Cancel
          </button>

          <button type="submit" className="upp-btn-checkin">
            <Check size={18} strokeWidth={2.4} />
            <span>Save Changes</span>
          </button>
        </div>
      </form>

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleWipClose} />
      )}
    </div>
  );
}

export default UpdatePatientProfileModal;
