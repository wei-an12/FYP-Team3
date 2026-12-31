import React, { useEffect, useRef, useState } from "react";
import { IdCard, Pencil, X } from "lucide-react";
import Button from "./Button";
import UpdatePatientProfileModal from "./UpdatePatientProfileModal";
import WipModal from "./WipModal";
import "./PatientProfileModal.css";

const INITIAL_PATIENT = {
  code: "123A",
  age: "31 y.o",
  name: "Lim Mei Ling",
  mobile: "99999999",
  gender: "Female",
  dob: "13-12-1995",
  completedVisits: "5",
  address: "Blk 123 #01-01, Jurong West St 1, 640123",
  allergies: "Mango",
};

function PatientProfileModal({
  onClose,
  onSave,
  patientData = INITIAL_PATIENT,
}) {
  console.log("[PatientProfileModal] Received patientData:", patientData);

  const modalRef = useRef(null);
  const [patient, setPatient] = useState(patientData);
  const [isEditing, setIsEditing] = useState(false);
  const [showWipModal, setShowWipModal] = useState(false);

  useEffect(() => {
    console.log("[PatientProfileModal] Syncing patient state:", patientData);
    setPatient(patientData);
    setIsEditing(false);
    setShowWipModal(false);
  }, [patientData]);

  const hasSubModal = isEditing || showWipModal;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !hasSubModal) {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, hasSubModal]);

  const closeModal = (e) => {
    if (modalRef.current === e.target && !hasSubModal) {
      onClose?.();
    }
  };

  const formattedMobile = `+65 ${String(patient.mobile || "").replace(/^\+65\s*/, "")}`;

  const handleSaveProfile = (updated) => {
    const nextPatient = {
      ...patient,
      mobile: String(updated.mobile || "").replace(/^\+65\s*/, ""),
      address: updated.address,
      allergies: updated.allergies,
    };
    console.log("[PatientProfileModal] Saving nextPatient:", nextPatient);
    setPatient(nextPatient);
    onSave?.(nextPatient);
    setIsEditing(false);
    setShowWipModal(true);
  };

  const handleCloseAllFromWip = () => {
    setShowWipModal(false);
    setIsEditing(false);
    onClose?.();
  };

  return (
    <>
      {!showWipModal && (
        <div ref={modalRef} onClick={closeModal} className="pp-backdrop">
          <div
            className="pp-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Patient Profile"
          >
            {/* Top Header */}
            <div className="pp-header">
              <div className="pp-identity">
                <div className="pp-avatar" aria-hidden="true">
                  <IdCard size={28} strokeWidth={2.2} />
                </div>

                <div className="pp-identity-text">
                  <div className="pp-badges">
                    <span className="pp-badge">{patient.code}</span>
                    <span className="pp-badge">{patient.age}</span>
                  </div>
                  <h1 className="pp-name">{patient.name}</h1>
                </div>
              </div>

              <div className="pp-icon-close">
                <Button
                  type="button"
                  variant="text"
                  color="primary"
                  size="xs"
                  onClick={onClose}
                  aria-label="Close patient profile"
                >
                  <X size={20} strokeWidth={2.4} />
                </Button>
              </div>
            </div>

            {/* Info Box */}
            <div className="pp-info-panel">
              <div className="pp-grid">
                <div className="pp-field">
                  <span className="pp-label">Mobile Number</span>
                  <span className="pp-value">{formattedMobile}</span>
                </div>

                <div className="pp-field">
                  <span className="pp-label">Gender</span>
                  <span className="pp-value">{patient.gender}</span>
                </div>

                <div className="pp-field">
                  <span className="pp-label">Date Of Birth</span>
                  <span className="pp-value">{patient.dob}</span>
                </div>

                <div className="pp-field">
                  <span className="pp-label">Total Completed Visits</span>
                  <span className="pp-value">{patient.completedVisits}</span>
                </div>

                <div className="pp-field">
                  <span className="pp-label">Address</span>
                  <span className="pp-value">{patient.address}</span>
                </div>

                <div className="pp-field">
                  <span className="pp-label">Allergies</span>
                  <span className="pp-value">{patient.allergies || "-"}</span>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pp-footer">
              <Button
                type="button"
                variant="outlined"
                color="primary"
                size="sm"
                onClick={onClose}
              >
                Close
              </Button>
              <Button
                type="button"
                variant="filled"
                color="primary"
                size="sm"
                icon={<Pencil size={16} />}
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </Button>
            </div>
          </div>
        </div>
      )}

      {isEditing && !showWipModal && (
        <UpdatePatientProfileModal
          patient={{
            name: patient.name,
            queueNumber: patient.code,
            age: parseInt(patient.age, 10) || patient.age,
            mobile: formattedMobile,
            address: patient.address,
            allergies: patient.allergies,
          }}
          onClose={() => setIsEditing(false)}
          onSave={handleSaveProfile}
        />
      )}

      {showWipModal && (
        <WipModal requireConfirm={false} onClose={handleCloseAllFromWip} />
      )}
    </>
  );
}

export default PatientProfileModal;
