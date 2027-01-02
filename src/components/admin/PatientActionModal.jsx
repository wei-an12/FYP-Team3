import { useEffect, useRef } from 'react';
import Button from '../ui/Button';

export default function PatientActionModal({
  patient,
  action, // 'block' | 'unblock' | null
  isSubmitting = false,
  error = '',
  onClose,
  onConfirm,
}) {
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!patient || !action) return;

    cancelBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [patient, action, isSubmitting, onClose]);

  if (!patient || !action) return null;

  const isBlock = action === 'block';
  const displayName = patient.fullName || 'This patient';

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  return (
    <div
      className="patient-modal-backdrop"
      role="presentation"
      onClick={handleBackdropClick}
    >
      <div
        className="patient-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="patient-modal-title"
        aria-describedby="patient-modal-description"
      >
        <div className="patient-modal__top">
          <div
            className={`patient-modal__icon ${
              isBlock
                ? 'patient-modal__icon--block'
                : 'patient-modal__icon--unblock'
            }`}
            aria-hidden="true"
          >
            <i
              className={`fa-solid ${
                isBlock ? 'fa-triangle-exclamation' : 'fa-lock-open'
              }`}
            />
          </div>

          <button
            type="button"
            className="patient-modal__close"
            aria-label="Close dialog"
            disabled={isSubmitting}
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <h2 id="patient-modal-title" className="patient-modal__title">
          {isBlock ? 'Block Patient Account?' : 'Unblock Patient Account?'}
        </h2>

        <p id="patient-modal-description" className="patient-modal__message">
          {isBlock
            ? `${displayName} will immediately lose access to the patient portal until re-enabled.`
            : `Restore patient portal access for ${displayName}?`}
        </p>

        {error && (
          <div className="patient-modal__error" role="alert">
            {error}
          </div>
        )}

        <div className="patient-modal__actions">
          <button
            ref={cancelBtnRef}
            type="button"
            className="patient-modal__cancel"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </button>

          <Button
            type="button"
            size="md"
            variant="filled"
            color={isBlock ? 'error' : 'primary'}
            className="patient-modal__confirm"
            disabled={isSubmitting}
            onClick={onConfirm}
          >
            {isBlock
              ? isSubmitting
                ? 'Blocking...'
                : 'Block Account'
              : isSubmitting
              ? 'Unblocking...'
              : 'Unblock Account'}
          </Button>
        </div>
      </div>
    </div>
  );
}