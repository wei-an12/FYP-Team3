import React, { useRef, useState } from "react";
import { IdCard, Pencil, X } from "lucide-react";
import WipModal from "./WipModal";
import "./PatientProfileModal.css";

const INITIAL_PATIENT = {
  code: "123A",
  age: "31 y.o",
  name: "Lim Mei Ling",
  mobile: "+65 9999 9999",
  gender: "Female",
  dob: "13-12-1995",
  completedVisits: "5",
  address: "Blk 123 #01-01, Jurong West St 1, 640123",
  allergies: "-",
};

function PatientProfileModal({ onClose, patientData = INITIAL_PATIENT }) {
  const modalRef = useRef(null);
  const [patient] = useState(patientData);
  const [showWipModal, setShowWipModal] = useState(false);

  const closeModal = (e) => {
    if (modalRef.current === e.target && !showWipModal) {
      onClose();
    }
  };

  return (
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

          <button
            type="button"
            onClick={onClose}
            className="pp-icon-close"
            aria-label="Close patient profile"
          >
            <X size={28} strokeWidth={2.4} />
          </button>
        </div>

        {/* Info Box */}
        <div className="pp-info-panel">
          <div className="pp-grid">
            <div className="pp-field">
              <span className="pp-label">Mobile Number</span>
              <span className="pp-value">{patient.mobile}</span>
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
              <span className="pp-value">{patient.allergies}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pp-footer">
          <button
            type="button"
            onClick={onClose}
            className="pp-btn pp-btn-outline"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => setShowWipModal(true)}
            className="pp-btn pp-btn-primary"
          >
            <Pencil size={18} />
            Edit Profile
          </button>
        </div>
      </div>

      {/* Skip confirmation and close both modals to return straight to the main page */}
      {showWipModal && (
        <WipModal
          requireConfirm={false}
          onClose={() => {
            setShowWipModal(false);
            onClose();
          }}
        />
      )}
    </div>
  );
}

export default PatientProfileModal;
