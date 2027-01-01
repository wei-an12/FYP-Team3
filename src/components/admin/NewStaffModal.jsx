import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import DiscardModal from '../modals/DiscardModal';
import './NewStaffModal.css';

const COUNTRY_CODE = '+65';
const EMAIL_DOMAIN = '@tcmclinic.com';
const EMAIL_PREFIX_REGEX = /^[a-zA-Z0-9._%+-]+$/;

const ROLE_OPTIONS = [
  {
    value: 'receptionist',
    label: 'Receptionist',
    icon: 'fa-solid fa-desktop',
  },
  {
    value: 'physician',
    label: 'Physician',
    icon: 'fa-solid fa-user-doctor',
  },
  {
    value: 'admin',
    label: 'Admin',
    icon: 'fa-solid fa-user-shield',
  },
];

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  role: 'physician',
};

const INITIAL_TOUCHED = {
  fullName: false,
  email: false,
  phone: false,
};

function getFullNameError(value, touched) {
  if (!touched) return '';
  const trimmed = value.trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 2) return 'Please enter a valid full name.';
  return '';
}

function getEmailPrefixError(value, touched) {
  if (!touched) return '';
  const trimmed = value.trim();
  if (!trimmed) return 'Clinic email username is required.';
  if (trimmed.includes('@')) {
    return `Enter only the part before ${EMAIL_DOMAIN}.`;
  }
  if (
    trimmed.startsWith('.') ||
    trimmed.endsWith('.') ||
    trimmed.includes('..') ||
    !EMAIL_PREFIX_REGEX.test(trimmed)
  ) {
    return 'Please enter a valid email username.';
  }
  return '';
}

function getPhoneError(digits, touched) {
  if (digits.length === 0) return touched ? 'Mobile number is required.' : '';
  if (!/^[89]/.test(digits)) {
    return 'Enter an 8-digit Singapore mobile number starting with 8 or 9.';
  }
  if (digits.length < 8) {
    return touched ? 'Mobile number must be 8 digits.' : '';
  }
  return '';
}

export default function NewStaffModal({
  open = false,
  onClose,
  onSubmit,
  closeOnBackdropClick = false,
  loading = false,
}) {
  const titleId = useId();
  const subtitleId = useId();
  const roleLabelId = useId();

  const [form, setForm] = useState(INITIAL_FORM);
  const [touched, setTouched] = useState(INITIAL_TOUCHED);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const isBusy = loading || submitting;
  const hasFilledFields =
    form.fullName.trim().length > 0 ||
    form.email.trim().length > 0 ||
    form.phone.length > 0;

  // Reset form and confirmation state every time the modal opens
  useEffect(() => {
    if (!open) return;
    setForm(INITIAL_FORM);
    setTouched(INITIAL_TOUCHED);
    setSubmitError('');
    setConfirmDiscardOpen(false);
  }, [open]);

  // Lock background scroll while open
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Pause this Escape listener while DiscardModal is open so Escape only dismisses the inner dialog
  useEffect(() => {
    if (!open || confirmDiscardOpen) return;
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !isBusy) {
        if (hasFilledFields) {
          setConfirmDiscardOpen(true);
        } else {
          onClose?.();
        }
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [open, confirmDiscardOpen, isBusy, hasFilledFields, onClose]);

  if (!open) return null;

  const fullNameError = getFullNameError(form.fullName, touched.fullName);
  const emailError = getEmailPrefixError(form.email, touched.email);
  const phoneError = getPhoneError(form.phone, touched.phone);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (submitError) setSubmitError('');
  };

  const handleEmailChange = (e) => {
    const cleaned = e.target.value
      .replace(/\s+/g, '')
      .replace(/@tcmclinic\.com$/i, '');
    handleFieldChange('email', cleaned);
  };

  const handlePhoneChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 8);
    handleFieldChange('phone', digitsOnly);
  };

  const requestClose = () => {
    if (isBusy) return;
    if (hasFilledFields) {
      setConfirmDiscardOpen(true);
      return;
    }
    onClose?.();
  };

  const handleBackdropClick = (e) => {
    if (closeOnBackdropClick && e.target === e.currentTarget) {
      requestClose();
    }
  };

  const handleConfirmDiscard = () => {
    setConfirmDiscardOpen(false);
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isBusy) return;

    setTouched({ fullName: true, email: true, phone: true });
    setSubmitError('');

    const nextNameError = getFullNameError(form.fullName, true);
    const nextEmailError = getEmailPrefixError(form.email, true);
    const nextPhoneError = getPhoneError(form.phone, true);

    if (nextNameError || nextEmailError || nextPhoneError) {
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      email: `${form.email.trim().toLowerCase()}${EMAIL_DOMAIN}`,
      phone: `${COUNTRY_CODE}${form.phone}`,
      role: form.role,
    };

    try {
      setSubmitting(true);
      await onSubmit?.(payload);
    } catch (err) {
      setSubmitError(err?.message || 'Could not create staff account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {createPortal(
        <div className="staff-modal__overlay" onClick={handleBackdropClick}>
          <div
            className="staff-modal__card"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={subtitleId}
          >
            <div className="staff-modal__top">
              <div className="staff-modal__icon" aria-hidden="true">
                <i className="fa-solid fa-user-plus" />
              </div>

              <button
                type="button"
                className="staff-modal__close"
                onClick={requestClose}
                disabled={isBusy}
                aria-label="Close modal"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>

            <h2 id={titleId} className="headline-sm staff-modal__title">
              Add New Staff
            </h2>
            <p id={subtitleId} className="body-md staff-modal__subtitle">
              Create a clinic staff profile for physician or receptionist access.
            </p>

            <form
              onSubmit={handleSubmit}
              className="staff-modal__form"
              noValidate
            >
              <TextField
                id="new-staff-name"
                label="Full Name"
                placeholder="Dr. Tan Wei Ming"
                value={form.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
                error={fullNameError}
                disabled={isBusy}
                autoFocus
                required
              />

              <TextField
                id="new-staff-email"
                type="text"
                inputMode="email"
                label="Clinic Email"
                placeholder="tan_wei_ming"
                autoComplete="off"
                className="staff-modal__email-field"
                trailingIcon={
                  <span className="staff-modal__email-suffix">
                    {EMAIL_DOMAIN}
                  </span>
                }
                value={form.email}
                onChange={handleEmailChange}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                error={emailError}
                disabled={isBusy}
                required
              />

              <TextField
                id="new-staff-phone"
                type="tel"
                inputMode="numeric"
                label="Mobile Number"
                leadingIcon={COUNTRY_CODE}
                placeholder="99999999"
                autoComplete="off"
                value={form.phone}
                onChange={handlePhoneChange}
                onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                error={phoneError}
                supportingText="Initial password defaults to this 8-digit number (without +65)."
                disabled={isBusy}
                required
                />

              <div className="staff-modal__role-group">
                <span
                  id={roleLabelId}
                  className="label-md staff-modal__role-label"
                >
                  Role
                </span>

                <div
                  className="staff-modal__roles"
                  role="radiogroup"
                  aria-labelledby={roleLabelId}
                >
                  {ROLE_OPTIONS.map((option) => {
                    const isActive = form.role === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        disabled={isBusy}
                        onClick={() => handleFieldChange('role', option.value)}
                        className={`role-chip label-lg ${
                          isActive ? 'is-active' : ''
                        }`}
                      >
                        <i className={option.icon} aria-hidden="true" />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {submitError && (
                <div className="staff-modal__error body-sm" role="alert">
                  {submitError}
                </div>
              )}

              <div className="staff-modal__actions">
                <Button
                  variant="text"
                  color="primary"
                  size="sm"
                  onClick={requestClose}
                  disabled={isBusy}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  variant="filled"
                  color="primary"
                  size="sm"
                  icon={<i className="fa-solid fa-check" aria-hidden="true" />}
                  disabled={isBusy}
                >
                  {isBusy ? 'Creating...' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      <DiscardModal
        open={confirmDiscardOpen}
        onKeep={() => setConfirmDiscardOpen(false)}
        onDiscard={handleConfirmDiscard}
        message="Any unsaved staff details you entered will be lost. Are you sure to close this form?"
        lockScroll={false}
      />
    </>
  );
}