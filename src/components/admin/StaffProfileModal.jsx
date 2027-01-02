import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { normalizeStaffRole } from '../../lib/staffRoutes';
import { formatPhoneNumber } from '../../lib/formatters';
import Button from '../ui/Button';
import Dropdown from '../ui/Dropdown';
import Tag from '../ui/Tag';
import TextField from '../ui/TextField';
import './StaffProfileModal.css';

const ROLE_LABELS = {
  admin: 'Admin',
  physician: 'Physician',
  receptionist: 'Receptionist',
};

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'physician', label: 'Physician' },
  { value: 'receptionist', label: 'Receptionist' },
];

function getRoleLabel(role) {
  const normalized = normalizeStaffRole(role);
  return ROLE_LABELS[normalized] || role || '—';
}

function formatJoinedDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export default function StaffProfileModal({
  staff,
  isSelf = false,
  initialMode = 'view',
  onClose,
  onSave,
}) {
  const titleId = useId();
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('physician');
  const [phone, setPhone] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isOpen = Boolean(staff);
  const isEditing = mode === 'edit';

  useEffect(() => {
    if (!staff) return;
    setMode(initialMode);
    setFullName(staff.fullName || '');
    setRole(normalizeStaffRole(staff.role) || 'physician');
    setPhone(staff.phone || '');
    setIsActive(Boolean(staff.isActive));
    setError('');
  }, [staff, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!staff) return null;

  const resetForm = () => {
    setFullName(staff.fullName || '');
    setRole(normalizeStaffRole(staff.role) || 'physician');
    setPhone(staff.phone || '');
    setIsActive(Boolean(staff.isActive));
    setError('');
  };

  const handleCancelEdit = () => {
    if (saving) return;
    resetForm();
    setMode('view');
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isEditing && !saving) {
      onClose?.();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    if (!phone.trim()) {
      setError('Mobile number is required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await onSave?.(staff.id, {
        fullName: fullName.trim(),
        role: isSelf ? staff.role : role,
        phone: phone.trim(),
        isActive: isSelf ? true : isActive,
      });
      setMode('view');
    } catch (err) {
      setError(err?.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const joinedDate = formatJoinedDate(
    staff.joinedDate || staff.createdAt || staff.created_at
  );

  return createPortal(
    <div
      className="staff-profile-modal__overlay"
      role="presentation"
      onClick={handleBackdropClick}
    >
      <div
        className="staff-profile-modal__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="staff-profile-modal__header">
          <div className="staff-profile-modal__identity">
            <div className="staff-profile-modal__icon" aria-hidden="true">
              <i className="fa-solid fa-id-card" />
            </div>

            <div className="staff-profile-modal__heading">
              <div className="staff-profile-modal__badges">
                <Tag color="secondary" size="sm" shape="pill">
                  {staff.staffId}
                </Tag>
                <Tag
                  color={staff.isActive ? 'secondary' : 'error'}
                  size="sm"
                  shape="pill"
                >
                  {staff.isActive ? 'Active' : 'In-Active'}
                </Tag>
              </div>

              <h2
                id={titleId}
                className="headline-sm staff-profile-modal__title"
              >
                Staff Profile
              </h2>
            </div>
          </div>

          <button
            type="button"
            className="staff-profile-modal__close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close staff profile"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        {!isEditing ? (
          <>
            <dl className="staff-profile-modal__details">
              <div className="staff-profile-modal__item">
                <dt className="label-sm staff-profile-modal__label">
                  Full Name
                </dt>
                <dd className="body-md staff-profile-modal__value">
                  {staff.fullName || '—'}
                </dd>
              </div>

              <div className="staff-profile-modal__item">
                <dt className="label-sm staff-profile-modal__label">Role</dt>
                <dd className="body-md staff-profile-modal__value">
                  {getRoleLabel(staff.role)}
                </dd>
              </div>

              <div className="staff-profile-modal__item">
                <dt className="label-sm staff-profile-modal__label">
                  Clinic Email
                </dt>
                <dd className="body-md staff-profile-modal__value">
                  {staff.email || '—'}
                </dd>
              </div>

              <div className="staff-profile-modal__item">
                <dt className="label-sm staff-profile-modal__label">
                  Mobile Number (2FA)
                </dt>
                <dd className="body-md staff-profile-modal__value">
                  {formatPhoneNumber(staff.phone) || '—'}
                </dd>
              </div>

              <div className="staff-profile-modal__item">
                <dt className="label-sm staff-profile-modal__label">
                  Joined Date
                </dt>
                <dd className="body-md staff-profile-modal__value">
                  {joinedDate}
                </dd>
              </div>
            </dl>

            <div className="staff-profile-modal__actions">
              <Button
                type="button"
                variant="text"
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
                icon={<i className="fa-solid fa-pen" aria-hidden="true" />}
                onClick={() => setMode('edit')}
              >
                Edit
              </Button>
            </div>
          </>
        ) : (
          <form
            className="staff-profile-modal__form"
            onSubmit={handleSubmit}
            noValidate
          >
            {error && (
              <div className="staff-profile-modal__error body-sm" role="alert">
                {error}
              </div>
            )}

            <TextField
              id="staff-profile-name"
              label="Full Name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                if (error) setError('');
              }}
              disabled={saving}
              autoFocus
              required
            />

            <div className="staff-profile-modal__row">
              <Dropdown
                id="staff-profile-role"
                label="Role"
                value={role}
                onChange={setRole}
                options={ROLE_OPTIONS}
                disabled={saving || isSelf}
              />

              <TextField
                id="staff-profile-phone"
                type="tel"
                label="Mobile Number (2FA)"
                placeholder="e.g. 9678 9736"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  if (error) setError('');
                }}
                disabled={saving}
                required
              />
            </div>

            <label className="staff-profile-modal__checkbox">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                disabled={saving || isSelf}
              />
              <span className="body-md">
                Account active
                {isSelf && (
                  <span className="staff-profile-modal__hint">
                    {' '}
                    (cannot change your own role or status)
                  </span>
                )}
              </span>
            </label>

            <div className="staff-profile-modal__actions">
              <Button
                type="button"
                variant="text"
                color="primary"
                size="sm"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="filled"
                color="primary"
                size="sm"
                icon={<i className="fa-solid fa-check" aria-hidden="true" />}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}