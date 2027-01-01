import { useCallback, useEffect, useMemo, useState } from 'react';
import { normalizeStaffRole } from '../../lib/staffRoutes';
import {
  fetchAllStaff,
  updateStaffActiveStatus,
  updateStaffProfile,
} from '../../api/adminDashboard';
import { formatPhoneNumber } from '../../lib/formatters';
import Button from '../ui/Button';
import KpiCard from '../ui/KpiCard';
import Tag from '../ui/Tag';
import Dropdown from '../ui/Dropdown';
import './StaffTab.css';

const ROLE_LABELS = {
  admin: 'Admin',
  physician: 'Physician',
  receptionist: 'Receptionist',
};

const ROLE_OPTIONS = [
  { value: 'all', label: 'All Role' },
  { value: 'admin', label: 'Admin' },
  { value: 'physician', label: 'Physician' },
  { value: 'receptionist', label: 'Receptionist' },
];

const PROFILE_ROLE_OPTIONS = ROLE_OPTIONS.filter((opt) => opt.value !== 'all');

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'In-Active' },
];

function getRoleLabel(role) {
  const normalized = normalizeStaffRole(role);
  return ROLE_LABELS[normalized] || role || '—';
}

function compareStaffId(a, b) {
  const numA = Number.parseInt(String(a.staffId).replace(/\D+/g, ''), 10);
  const numB = Number.parseInt(String(b.staffId).replace(/\D+/g, ''), 10);
  if (Number.isNaN(numA) || Number.isNaN(numB)) {
    return String(a.staffId).localeCompare(String(b.staffId));
  }
  return numA - numB;
}

function StaffProfileModal({ staff, isSelf, onClose, onSave }) {
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('physician');
  const [phone, setPhone] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!staff) return;
    setFullName(staff.fullName || '');
    setRole(normalizeStaffRole(staff.role) || 'physician');
    setPhone(staff.phone || '');
    setIsActive(Boolean(staff.isActive));
    setError('');
  }, [staff]);

  useEffect(() => {
    if (!staff) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [staff, saving, onClose]);

  if (!staff) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    if (!phone.trim()) {
      setError('Phone number is required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await onSave(staff.id, {
        fullName,
        role: isSelf ? staff.role : role,
        phone,
        isActive: isSelf ? true : isActive,
      });
    } catch (err) {
      setError(err.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="staff-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="staff-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-modal-title"
      >
        <div className="staff-modal__header">
          <div>
            <h2 id="staff-modal-title" className="title-lg staff-modal__title">
              Staff Profile
            </h2>
            <p className="body-md staff-modal__subtitle">
              {staff.staffId} &middot; {staff.email}
            </p>
          </div>
          <button
            type="button"
            className="staff-modal__close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close staff profile modal"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <form className="staff-modal__form" onSubmit={handleSubmit}>
          {error && (
            <div className="staff-modal__error" role="alert">
              {error}
            </div>
          )}

          <div className="staff-modal__row">
            <label className="staff-field">
              <span className="label-md staff-field__label">Staff ID</span>
              <input
                type="text"
                className="staff-field__input"
                value={staff.staffId}
                disabled
              />
            </label>

            <label className="staff-field">
              <span className="label-md staff-field__label">Email</span>
              <input
                type="email"
                className="staff-field__input"
                value={staff.email || ''}
                disabled
              />
            </label>
          </div>

          <label className="staff-field">
            <span className="label-md staff-field__label">Full Name</span>
            <input
              type="text"
              className="staff-field__input"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
              disabled={saving}
            />
          </label>

          <div className="staff-modal__row">
            <Dropdown
                id="staff-profile-role"
                label="Role"
                className="staff-profile-dropdown"
                value={role}
                onChange={setRole}
                options={PROFILE_ROLE_OPTIONS}
                disabled={saving || isSelf}
            />

            <label className="staff-field">
              <span className="label-md staff-field__label">Phone</span>
              <input
                type="tel"
                className="staff-field__input"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="e.g. 9678 9736"
                required
                disabled={saving}
              />
            </label>
          </div>

          <label className="staff-field staff-field--inline">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              disabled={saving || isSelf}
            />
            <span className="body-md">
              Account active
              {isSelf && (
                <span className="staff-field__hint">
                  {' '}
                  (cannot change your own role or status)
                </span>
              )}
            </span>
          </label>

          <div className="staff-modal__footer">
            <Button
              type="button"
              size="sm"
              variant="outlined"
              onClick={onClose}
            >
              Cancel
            </Button>
            <button
              type="submit"
              className="staff-btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function StaffTab({
  isAuthorized,
  currentAdminId,
  refreshKey = 0,
  onAddStaff,
  onStaffChanged,
  onNotify,
}) {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [localRetry, setLocalRetry] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedStaff, setSelectedStaff] = useState(null);
  const [openMenu, setOpenMenu] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    if (!isAuthorized) return;
    let isMounted = true;

    async function loadStaff() {
      setLoading(true);
      setError('');

      try {
        const rows = await fetchAllStaff();
        if (isMounted) setStaffList([...rows].sort(compareStaffId));
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Could not load staff profiles.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadStaff();
    return () => {
      isMounted = false;
    };
  }, [isAuthorized, refreshKey, localRetry]);

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event) => {
      if (!event.target.closest('[data-staff-menu]')) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    const closeMenu = () => setOpenMenu(null);

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('resize', closeMenu);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('resize', closeMenu);
    };
  }, [openMenu]);

  const kpis = useMemo(() => {
    let physicians = 0;
    let receptionists = 0;
    let inactive = 0;

    for (const member of staffList) {
      if (member.role === 'physician') physicians += 1;
      if (member.role === 'receptionist') receptionists += 1;
      if (!member.isActive) inactive += 1;
    }

    return {
      total: staffList.length,
      physicians,
      receptionists,
      inactive,
    };
  }, [staffList]);

  const filteredStaff = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return staffList.filter((member) => {
      if (roleFilter !== 'all' && member.role !== roleFilter) {
        return false;
      }

      if (statusFilter === 'active' && !member.isActive) return false;
      if (statusFilter === 'inactive' && member.isActive) return false;

      if (!query) return true;

      const haystack = [
        member.staffId,
        member.fullName,
        member.email,
        member.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [staffList, searchQuery, roleFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || roleFilter !== 'all' || statusFilter !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setRoleFilter('all');
    setStatusFilter('all');
  };

  const handleOpenProfile = useCallback((member) => {
    setOpenMenu(null);
    setSelectedStaff(member);
  }, []);

  const handleToggleMenu = (event, member) => {
    event.stopPropagation();
    if (openMenu?.member.id === member.id) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const estimatedHeight = 96;
    const openUpward = rect.bottom + estimatedHeight > window.innerHeight;

    setOpenMenu({
      member,
      top: openUpward ? rect.top - estimatedHeight - 6 : rect.bottom + 6,
      right: window.innerWidth - rect.right,
    });
  };

  const handleSaveProfile = async (staffId, updates) => {
    const updated = await updateStaffProfile(staffId, updates);
    setStaffList((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSelectedStaff(null);
    onStaffChanged?.();
    onNotify?.({
      open: true,
      variant: 'success',
      title: 'Staff Profile Updated',
      message: `${updated.fullName} (${updated.staffId}) has been updated.`,
    });
  };

  const handleToggleActive = async (member) => {
    setOpenMenu(null);
    if (member.id === currentAdminId) return;

    const nextActive = !member.isActive;
    setTogglingId(member.id);

    try {
      const updated = await updateStaffActiveStatus(member.id, nextActive);
      setStaffList((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? { ...item, isActive: Boolean(updated.is_active) }
            : item
        )
      );
      onStaffChanged?.();
      onNotify?.({
        open: true,
        variant: 'success',
        title: nextActive ? 'Account Reactivated' : 'Account Deactivated',
        message: `${member.fullName} (${member.staffId}) is now ${
          nextActive ? 'Active' : 'In-Active'
        }.`,
      });
    } catch (err) {
      onNotify?.({
        open: true,
        variant: 'error',
        title: 'Status Update Failed',
        message: err.message || 'Could not update staff status.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const isInitialLoading = loading && staffList.length === 0;
  const renderKpiValue = (value) => (isInitialLoading ? '—' : value);

  return (
    <div className="staff-tab">
      {/* Header & Controls Toolbar */}
      <header className="staff-tab__header">
        <div className="admin-header">
          <h1 className="headline-lg admin-header__title">Staff Management</h1>
          <p className="body-lg admin-header__subtitle">
            Manage clinic staff and accounts
          </p>
        </div>

        <div className="staff-toolbar">
            <div className="staff-search">
                <i
                className="fa-solid fa-magnifying-glass staff-search__icon"
                aria-hidden="true"
                />
                <input
                type="search"
                className="staff-search__input body-md"
                placeholder="Search Staff by name or ID"
                aria-label="Search staff by name or ID"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

            <Dropdown
                id="staff-role-filter"
                ariaLabel="Filter by role"
                className="staff-filter-dropdown"
                value={roleFilter}
                onChange={setRoleFilter}
                options={ROLE_OPTIONS}
            />

            <Dropdown
                id="staff-status-filter"
                ariaLabel="Filter by status"
                className="staff-filter-dropdown"
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_OPTIONS}
            />

          <button
            type="button"
            className="staff-add-btn label-lg"
            onClick={onAddStaff}
          >
            <i className="fa-solid fa-user-plus" aria-hidden="true" />
            <span>Add Staff</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="admin-error-banner" role="alert">
          <span className="body-md">{error}</span>
          <Button
            type="button"
            size="sm"
            variant="outlined"
            color="error"
            onClick={() => setLocalRetry((prev) => prev + 1)}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Top Row: 4 KPI Cards */}
      <section className="admin-kpis" aria-label="Staff summary metrics">
        <KpiCard
          label="Total Staffs"
          value={renderKpiValue(kpis.total)}
          tone="secondary"
          icon={<i className="fa-solid fa-hospital-user" />}
        />

        <KpiCard
          label="Physicians"
          value={renderKpiValue(kpis.physicians)}
          tone="secondary"
          icon={<i className="fa-solid fa-user-doctor" />}
        />

        <KpiCard
          label="Receptionists"
          value={renderKpiValue(kpis.receptionists)}
          tone="secondary"
          icon={<i className="fa-solid fa-desktop" />}
        />

        <KpiCard
          label="In-Active"
          value={renderKpiValue(kpis.inactive)}
          tone="error"
          icon={<i className="fa-solid fa-user-slash" />}
        />
      </section>

      {/* Staff List Table Card */}
      <section className="admin-card staff-card" aria-labelledby="staff-list-heading">
        <div className="staff-card__head">
          <h2 id="staff-list-heading" className="title-lg admin-card__title">
            Staff List
          </h2>
          <span className="body-md staff-card__hint">
            click any row to view or edit staff profile
          </span>
        </div>

        <div className="staff-table-wrap">
          <table className="staff-table">
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Name</th>
                <th>Role</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Status</th>
                <th className="staff-table__actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isInitialLoading ? (
                <tr>
                  <td colSpan={7} className="staff-table__state body-md">
                    Loading staff accounts...
                  </td>
                </tr>
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="staff-table__state body-md">
                    {hasActiveFilters ? (
                      <div className="staff-empty">
                        <span>No staff accounts match your current filters.</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outlined"
                          onClick={handleClearFilters}
                        >
                          Clear Filters
                        </Button>
                      </div>
                    ) : (
                      'No staff accounts found.'
                    )}
                  </td>
                </tr>
              ) : (
                filteredStaff.map((member) => {
                  const isMenuOpen = openMenu?.member.id === member.id;
                  const isRowBusy = togglingId === member.id;

                  return (
                    <tr
                      key={member.id}
                      className="staff-row"
                      tabIndex={0}
                      onClick={() => handleOpenProfile(member)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          handleOpenProfile(member);
                        }
                      }}
                    >
                      <td className="staff-cell--id">{member.staffId}</td>
                      <td className="staff-cell--name">{member.fullName}</td>
                      <td>{getRoleLabel(member.role)}</td>
                      <td>{formatPhoneNumber(member.phone) || '—'}</td>
                      <td>{member.email || '—'}</td>
                      <td>
                        <Tag
                          color={member.isActive ? 'secondary' : 'error'}
                          size="sm"
                          shape="pill"
                        >
                          {member.isActive ? 'Active' : 'In-Active'}
                        </Tag>
                      </td>
                      <td className="staff-table__actions-col">
                        <button
                          type="button"
                          data-staff-menu
                          className="staff-kebab-btn"
                          aria-label={`Actions for ${member.fullName}`}
                          aria-haspopup="menu"
                          aria-expanded={isMenuOpen}
                          disabled={isRowBusy}
                          onClick={(event) => handleToggleMenu(event, member)}
                        >
                          <i
                            className="fa-solid fa-ellipsis-vertical"
                            aria-hidden="true"
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {openMenu && (
        <div
          data-staff-menu
          role="menu"
          className="staff-action-menu"
          style={{
            top: `${openMenu.top}px`,
            right: `${openMenu.right}px`,
          }}
        >
          <button
            type="button"
            role="menuitem"
            className="staff-action-menu__item"
            onClick={() => handleOpenProfile(openMenu.member)}
          >
            <i className="fa-regular fa-pen-to-square" aria-hidden="true" />
            <span>View / Edit Profile</span>
          </button>

          <button
            type="button"
            role="menuitem"
            className={`staff-action-menu__item ${
              openMenu.member.isActive ? 'is-danger' : ''
            }`}
            disabled={openMenu.member.id === currentAdminId}
            onClick={() => handleToggleActive(openMenu.member)}
          >
            <i
              className={`fa-solid ${
                openMenu.member.isActive ? 'fa-user-slash' : 'fa-user-check'
              }`}
              aria-hidden="true"
            />
            <span>
              {openMenu.member.isActive
                ? 'Deactivate Account'
                : 'Reactivate Account'}
            </span>
          </button>
        </div>
      )}

      <StaffProfileModal
        staff={selectedStaff}
        isSelf={selectedStaff?.id === currentAdminId}
        onClose={() => setSelectedStaff(null)}
        onSave={handleSaveProfile}
      />
    </div>
  );
}