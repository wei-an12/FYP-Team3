import React, { useEffect, useState } from "react";
import { Check, IdCard, X } from "lucide-react";
import Button from "./Button";
import TextField from "./TextField";
import WipModal from "./WipModal";
import "./UpdatePatientProfileModal.css";

const DEFAULT_PATIENT = {
  name: "Lim Mei Ling",
  queueNumber: "123A",
  age: 31,
  mobile: "+65 9999 9999",
  address: "Blk 123 #01-01, Jurong West St 1, 640123",
  allergies: "Mango",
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
  const [showWipModal, setShowWipModal] = useState(false);

  const initialPhone = splitSgMobile(patient.mobile);
  const [mobile, setMobile] = useState(initialPhone.number);
  const [phoneError, setPhoneError] = useState("");
  const [address, setAddress] = useState(patient.address ?? "");
  const [allergies, setAllergies] = useState(patient.allergies ?? "");

  useEffect(() => {
    if (showWipModal) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, showWipModal]);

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
    <>
      {!showWipModal && (
        <div
          className="upp-scrim"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Patient Profile"
          onClick={onClose}
        >
          <div
            className="upp-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <form className="upp-form" onSubmit={handleSubmit} noValidate>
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

                <Button
                  type="button"
                  variant="text"
                  color="primary"
                  size="xs"
                  onClick={onClose}
                  className="upp-close-btn"
                  aria-label="Close edit patient profile modal"
                >
                  <X size={20} strokeWidth={2.4} />
                </Button>
              </div>

              {/* Form Fields using shared TextField */}
              <div className="upp-fields">
                <TextField
                  id="upp-mobile"
                  label="Mobile Number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  leadingIcon={<span>{initialPhone.prefix}</span>}
                  value={mobile}
                  error={phoneError || false}
                  onChange={handlePhoneChange}
                  placeholder="99999999"
                />

                <TextField
                  id="upp-address"
                  label="Address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter address..."
                />

                <TextField
                  id="upp-allergies"
                  label="Allergies (Optional)"
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="Enter allergies or medical notes..."
                />
              </div>

              {/* Footer using shared Button */}
              <div className="upp-footer">
                <Button
                  type="button"
                  variant="text"
                  color="primary"
                  size="sm"
                  onClick={onClose}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  variant="filled"
                  color="primary"
                  size="sm"
                  icon={<Check size={18} strokeWidth={2.4} />}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleWipClose} />
      )}
    </>
  );
}

export default UpdatePatientProfileModal;
