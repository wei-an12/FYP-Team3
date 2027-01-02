import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAllPatients,
  updatePatientActiveStatus,
} from '../../api/patient';
import { formatPhoneNumber } from '../../lib/formatters';
import Button from '../ui/Button';
import Dropdown from '../ui/Dropdown';
import KpiCard from '../ui/KpiCard';
import Table from '../ui/Table';
import Tag from '../ui/Tag';
import TextField from '../ui/TextField';
import PatientActionModal from './PatientActionModal';
import './PatientTab.css';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'blacklisted', label: 'Blacklisted' },
];

function maskNric(nric) {
  if (!nric) return '—';
  const trimmed = String(nric).trim();
  if (trimmed.length <= 4) return trimmed;
  if (trimmed.length <= 7) {
    return `${trimmed.slice(0, 1)}${'*'.repeat(trimmed.length - 4)}${trimmed.slice(-3)}`;
  }
  return `${trimmed.slice(0, 3)}${'*'.repeat(trimmed.length - 7)}${trimmed.slice(-4)}`;
}

function formatGender(gender) {
  if (!gender) return '—';
  const trimmed = String(gender).trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

export default function PatientTab({
  isAuthorized,
  refreshKey = 0,
  onPatientChanged,
  onNotify,
}) {
  const [patientList, setPatientList] = useState([]);
  const [weekCutoff, setWeekCutoff] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [localRetry, setLocalRetry] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [pendingAction, setPendingAction] = useState(null); // { patient, action }
  const [actionError, setActionError] = useState('');
  const [submittingId, setSubmittingId] = useState(null);

  useEffect(() => {
    if (!isAuthorized) return;
    let isMounted = true;

    async function loadPatients() {
      setLoading(true);
      setError('');

      try {
        const rows = await fetchAllPatients();
        if (isMounted) {
          setPatientList(rows);
          setWeekCutoff(Date.now() - WEEK_MS);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Could not load patient profiles.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadPatients();
    return () => {
      isMounted = false;
    };
  }, [isAuthorized, refreshKey, localRetry]);

  const kpis = useMemo(() => {
    let active = 0;
    let newThisWeek = 0;
    let blacklisted = 0;

    for (const patient of patientList) {
      if (patient.isActive) {
        active += 1;
      } else {
        blacklisted += 1;
      }

      if (patient.createdAt && weekCutoff > 0) {
        const createdTime = Date.parse(patient.createdAt);
        if (!Number.isNaN(createdTime) && createdTime >= weekCutoff) {
          newThisWeek += 1;
        }
      }
    }

    return {
      total: patientList.length,
      active,
      newThisWeek,
      blacklisted,
    };
  }, [patientList, weekCutoff]);

  const filteredPatients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const queryDigits = query.replace(/\D+/g, '');

    return patientList.filter((patient) => {
      if (statusFilter === 'active' && !patient.isActive) return false;
      if (statusFilter === 'blacklisted' && patient.isActive) return false;

      if (!query) return true;

      const nameMatch = patient.fullName.toLowerCase().includes(query);
      const rawPhone = patient.phone.toLowerCase();
      const formattedPhone = (formatPhoneNumber(patient.phone) || '').toLowerCase();
      const phoneDigits = patient.phone.replace(/\D+/g, '');

      const phoneMatch =
        rawPhone.includes(query) ||
        formattedPhone.includes(query) ||
        (queryDigits.length > 0 && phoneDigits.includes(queryDigits));

      return nameMatch || phoneMatch;
    });
  }, [patientList, searchQuery, statusFilter]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || statusFilter !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
  };

  const handleOpenAction = useCallback((patient, action) => {
    setActionError('');
    setPendingAction({ patient, action });
  }, []);

  const handleCloseModal = useCallback(() => {
    if (submittingId) return;
    setActionError('');
    setPendingAction(null);
  }, [submittingId]);

  const handleConfirmAction = async () => {
    if (!pendingAction) return;

    const { patient, action } = pendingAction;
    const nextActive = action === 'unblock';
    setSubmittingId(patient.id);
    setActionError('');

    try {
      const updated = await updatePatientActiveStatus(patient.id, nextActive);
      setPatientList((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setPendingAction(null);
      onPatientChanged?.();
      onNotify?.({
        open: true,
        variant: 'success',
        title: nextActive ? 'Patient Unblocked' : 'Patient Blocked',
        message: nextActive
          ? `Portal access restored for ${updated.fullName || 'patient'}.`
          : `${updated.fullName || 'Patient'} has been blacklisted and blocked from the patient portal.`,
      });
    } catch (err) {
      setActionError(
        err.message ||
          `Could not ${nextActive ? 'unblock' : 'block'} patient account.`
      );
    } finally {
      setSubmittingId(null);
    }
  };

  const isInitialLoading = loading && patientList.length === 0;
  const renderKpiValue = (value) => (isInitialLoading ? '—' : value);

  const columns = [
    {
      key: 'nric',
      header: 'Nric',
      className: 'patient-cell--nric',
      render: (patient) => maskNric(patient.nric),
    },
    {
      key: 'fullName',
      header: 'Name',
      className: 'patient-cell--name',
      render: (patient) => patient.fullName || '—',
    },
    {
      key: 'phone',
      header: 'Phone',
      className: 'patient-cell--phone',
      render: (patient) => formatPhoneNumber(patient.phone) || '—',
    },
    {
      key: 'gender',
      header: 'Gender',
      render: (patient) => formatGender(patient.gender),
    },
    {
      key: 'address',
      header: 'Address',
      className: 'patient-cell--address',
      render: (patient) => patient.address || '—',
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (patient) => (
        <Tag
          color={patient.isActive ? 'secondary' : 'error'}
          size="sm"
          shape="pill"
        >
          {patient.isActive ? 'Active' : 'Blacklisted'}
        </Tag>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      width: 140,
      render: (patient) => {
        const isRowBusy = submittingId === patient.id;
        return patient.isActive ? (
          <Button
            type="button"
            variant="filled"
            color="error"
            size="sm"
            className="patient-action-btn"
            icon={<i className="fa-solid fa-lock" aria-hidden="true" />}
            disabled={isRowBusy}
            onClick={() => handleOpenAction(patient, 'block')}
          >
            Block
          </Button>
        ) : (
          <Button
            type="button"
            variant="filled"
            color="primary"
            size="sm"
            className="patient-action-btn"
            icon={<i className="fa-solid fa-lock-open" aria-hidden="true" />}
            disabled={isRowBusy}
            onClick={() => handleOpenAction(patient, 'unblock')}
          >
            Unblock
          </Button>
        );
      },
    },
  ];

  const emptyState = hasActiveFilters ? (
    <div className="patient-empty">
      <span>No patient accounts match your current filters.</span>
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
    'No patient accounts found.'
  );

  return (
    <div className="patient-tab">
      {/* Header & Controls Toolbar */}
      <header className="patient-tab__header">
        <div className="admin-header">
          <h1 className="headline-lg admin-header__title">
            Patient Management
          </h1>
          <p className="body-lg admin-header__subtitle">
            Manage all registered patients
          </p>
        </div>

        <div className="patient-toolbar">
          <div className="patient-search">
            <TextField
              id="patient-search"
              type="search"
              className="patient-search-field"
              leadingIcon={
                <i
                  className="fa-solid fa-magnifying-glass"
                  aria-hidden="true"
                />
              }
              placeholder="Search by name or phone"
              aria-label="Search by name or phone"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <Dropdown
            id="patient-status-filter"
            ariaLabel="Filter by status"
            className="patient-filter-dropdown"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
          />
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
      <section className="admin-kpis" aria-label="Patient summary metrics">
        <KpiCard
          label="Total Patients"
          value={renderKpiValue(kpis.total)}
          tone="secondary"
          icon={<i className="fa-solid fa-hospital-user" aria-hidden="true" />}
        />

        <KpiCard
          label="Active Patients"
          value={renderKpiValue(kpis.active)}
          tone="secondary"
          icon={<i className="fa-solid fa-person-walking" aria-hidden="true" />}
        />

        <KpiCard
          label="New This Week"
          value={renderKpiValue(kpis.newThisWeek)}
          tone="secondary"
          icon={<i className="fa-solid fa-heart-pulse" aria-hidden="true" />}
        />

        <KpiCard
          label="Blacklisted"
          value={renderKpiValue(kpis.blacklisted)}
          tone="error"
          icon={<i className="fa-solid fa-user-slash" aria-hidden="true" />}
        />
      </section>

      {/* Patient List Table Card */}
      <section
        className="admin-card patient-card"
        aria-labelledby="patient-list-heading"
      >
        <div className="patient-card__head">
          <h2 id="patient-list-heading" className="title-lg admin-card__title">
            Patient List
          </h2>
        </div>

        <Table
          columns={columns}
          data={filteredPatients}
          rowKey="id"
          minWidth={820}
          loading={isInitialLoading}
          loadingMessage="Loading patient accounts..."
          emptyState={emptyState}
          ariaLabelledBy="patient-list-heading"
        />
      </section>

      <PatientActionModal
        patient={pendingAction?.patient ?? null}
        action={pendingAction?.action ?? null}
        isSubmitting={Boolean(submittingId)}
        error={actionError}
        onClose={handleCloseModal}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}