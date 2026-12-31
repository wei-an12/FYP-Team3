import React, { useEffect, useState } from "react";
import { Check, ChevronDown, UserRoundPlus, X } from "lucide-react";
import Button from "./Button";
import TextField from "./TextField";
import DiscardModal from "./DiscardModal";
import "./NewPatientModal.css";

const DEFAULT_FORM = {
  fullName: "",
  nric: "",
  dob: "",
  mobile: "",
  gender: "",
  address: "",
  allergies: "",
};

function isValidDob(ddmmyyyy) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(ddmmyyyy.trim());
  if (!match) return false;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1900 || year > new Date().getFullYear()) return false;
  if (month < 1 || month > 12) return false;

  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function NewPatientModal({
  initialValues = DEFAULT_FORM,
  onClose,
  onCreate,
}) {
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  const [fullName, setFullName] = useState(initialValues.fullName ?? "");
  const [nric, setNric] = useState(initialValues.nric ?? "");
  const [dob, setDob] = useState(initialValues.dob ?? "");
  const [mobile, setMobile] = useState(
    (initialValues.mobile ?? "")
      .replace(/^\+65\s*/, "")
      .replace(/\D/g, "")
      .slice(0, 8)
  );
  const [gender, setGender] = useState(initialValues.gender ?? "");
  const [address, setAddress] = useState(initialValues.address ?? "");
  const [allergies, setAllergies] = useState(initialValues.allergies ?? "");

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (showDiscardModal) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowDiscardModal(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showDiscardModal]);

  const requestDiscard = () => {
    setShowDiscardModal(true);
  };

  const handleDiscardCancel = () => {
    setShowDiscardModal(false);
  };

  const handleDiscardConfirm = () => {
    setShowDiscardModal(false);
    onClose?.();
  };

  const handlePhoneChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 8);
    setMobile(digitsOnly);
    if (errors.mobile && digitsOnly.length === 8) {
      setErrors((prev) => ({ ...prev, mobile: "" }));
    }
  };

  const handleDobChange = (e) => {
    const raw = e.target.value.replace(/[^\d/]/g, "").slice(0, 10);
    setDob(raw);
    if (errors.dob && isValidDob(raw)) {
      setErrors((prev) => ({ ...prev, dob: "" }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!fullName.trim()) {
      nextErrors.fullName = "Please enter full name as per NRIC.";
    }
    if (!nric.trim()) {
      nextErrors.nric = "Please enter NRIC.";
    }
    if (!isValidDob(dob)) {
      nextErrors.dob = "Please enter a valid date (DD/MM/YYYY).";
    }
    if (mobile.length < 8) {
      nextErrors.mobile = "Please enter a valid number.";
    }
    if (!gender) {
      nextErrors.gender = "Please select gender.";
    }
    if (!address.trim()) {
      nextErrors.address = "Please enter address.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onCreate?.({
      fullName: fullName.trim(),
      nric: nric.trim().toUpperCase(),
      dob: dob.trim(),
      mobile: `+65 ${mobile}`,
      gender,
      address: address.trim(),
      allergies: allergies.trim(),
    });

    onClose?.();
  };

  return (
    <>
      {!showDiscardModal && (
        <div
          className="np-scrim"
          role="dialog"
          aria-modal="true"
          aria-label="Register New Patient"
          onClick={requestDiscard}
        >
          <div
            className="np-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <form className="np-form" onSubmit={handleSubmit} noValidate>
              {/* Header */}
              <div className="np-header">
                <div className="np-avatar" aria-hidden="true">
                  <UserRoundPlus size={24} strokeWidth={2.2} />
                </div>

                <div className="np-close-wrap">
                  <Button
                    type="button"
                    variant="text"
                    color="primary"
                    size="xs"
                    onClick={requestDiscard}
                    aria-label="Close register new patient modal"
                  >
                    <X size={20} strokeWidth={2.4} />
                  </Button>
                </div>
              </div>

              <div className="np-title-block">
                <h1 className="np-title">Register New Patient</h1>
                <p className="np-subtitle">
                  Create a walk-in patient record for portal access and visits
                </p>
              </div>

              {/* Form Fields using shared TextField */}
              <div className="np-fields">
                <TextField
                  id="np-fullname"
                  label="Full Name (as per NRIC)"
                  type="text"
                  value={fullName}
                  error={errors.fullName || false}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) {
                      setErrors((p) => ({ ...p, fullName: "" }));
                    }
                  }}
                />

                <TextField
                  id="np-nric"
                  label="NRIC"
                  type="text"
                  value={nric}
                  error={errors.nric || false}
                  onChange={(e) => {
                    setNric(e.target.value.toUpperCase());
                    if (errors.nric) setErrors((p) => ({ ...p, nric: "" }));
                  }}
                />

                <TextField
                  id="np-dob"
                  label="Date Of Birth"
                  type="text"
                  inputMode="numeric"
                  value={dob}
                  error={errors.dob || false}
                  supportingText="Format: DD/MM/YYYY"
                  onChange={handleDobChange}
                />

                <TextField
                  id="np-mobile"
                  label="Mobile Number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  leadingIcon={<span>+65</span>}
                  value={mobile}
                  error={errors.mobile || false}
                  onChange={handlePhoneChange}
                />

                {/* Gender Dropdown styled to match TextField */}
                <div className="np-field-group">
                  <div
                    className={`np-select-box ${errors.gender ? "is-error" : ""}`}
                  >
                    <label
                      htmlFor="np-gender"
                      className={`np-select-label ${gender ? "is-floating" : ""}`}
                    >
                      Gender
                    </label>
                    <select
                      id="np-gender"
                      className="np-select-input"
                      value={gender}
                      onChange={(e) => {
                        setGender(e.target.value);
                        if (errors.gender) {
                          setErrors((p) => ({ ...p, gender: "" }));
                        }
                      }}
                    >
                      <option value="" disabled hidden />
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown
                      size={20}
                      className="np-select-icon"
                      aria-hidden="true"
                    />
                  </div>
                  {errors.gender && (
                    <p className="np-error-text" role="alert">
                      {errors.gender}
                    </p>
                  )}
                </div>

                <TextField
                  id="np-address"
                  label="Address"
                  type="text"
                  value={address}
                  error={errors.address || false}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (errors.address) {
                      setErrors((p) => ({ ...p, address: "" }));
                    }
                  }}
                />

                <TextField
                  id="np-allergies"
                  label="Allergies / Medical Notes (Optional)"
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                />
              </div>

              {/* Footer using shared Button */}
              <div className="np-footer">
                <Button
                  type="button"
                  variant="text"
                  color="primary"
                  size="sm"
                  onClick={requestDiscard}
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
                  Create
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDiscardModal && (
        <DiscardModal
          showWipOnConfirm={false}
          onCancel={handleDiscardCancel}
          onConfirm={handleDiscardConfirm}
        />
      )}
    </>
  );
}

export default NewPatientModal;
