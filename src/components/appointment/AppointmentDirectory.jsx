import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import Button from './Button';
import PatientSearchBox from '../PatientSearchBox';
import PatientAppointmentModal from '../PatientAppointmentModal';
import './AppointmentDirectory.css';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'checked_in', label: 'Checked In' },
  { id: 'in_consultation', label: 'In Consultation' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

function parseIsoParts(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function formatDisplayDate(dateStr) {
  const parts = parseIsoParts(dateStr);
  if (!parts) return dateStr;
  const utcDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return utcDate.toLocaleDateString('en-SG', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function shiftIsoDate(dateStr, deltaDays) {
  const parts = parseIsoParts(dateStr);
  if (!parts) return dateStr;

  const shifted = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays)
  );
  const yyyy = shifted.getUTCFullYear();
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function AppointmentDirectory({
  appointments = [],
  selectedDate = '2026-11-12',
  todayDate = '2026-11-12',
  onDateChange,
  onUpdateAppointment,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatus, setActiveStatus] = useState('all');
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const handleSearchChange = (eventOrValue) => {
    if (typeof eventOrValue === 'string') {
      setSearchQuery(eventOrValue);
      return;
    }
    setSearchQuery(eventOrValue?.target?.value ?? '');
  };

  const dateAppointments = useMemo(() => {
    if (!selectedDate) return appointments;
    return appointments.filter((appt) => !appt.date || appt.date === selectedDate);
  }, [appointments, selectedDate]);

  const statusCounts = useMemo(() => {
    const counts = {
      all: dateAppointments.length,
      scheduled: 0,
      checked_in: 0,
      in_consultation: 0,
      completed: 0,
      cancelled: 0,
    };

    dateAppointments.forEach((appt) => {
      if (counts[appt.status] !== undefined) {
        counts[appt.status] += 1;
      }
    });

    return counts;
  }, [dateAppointments]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return dateAppointments.filter((appt) => {
      if (activeStatus !== 'all' && appt.status !== activeStatus) return false;
      if (!q) return true;

      return (
        String(appt.bookingId || '').toLowerCase().includes(q) ||
        String(appt.patientName || '').toLowerCase().includes(q) ||
        String(appt.phone || '').toLowerCase().includes(q)
      );
    });
  }, [dateAppointments, activeStatus, searchQuery]);

  const handleStepDate = (delta) => {
    onDateChange?.(shiftIsoDate(selectedDate, delta));
  };

  const handleJumpToday = () => {
    onDateChange?.(todayDate);
  };

  const handleRowClick = (appt) => {
    setSelectedAppointment(appt);
  };

  const handleCloseModal = () => {
    setSelectedAppointment(null);
  };

  const renderStatusBadge = (status) => {
    const map = {
      completed: { label: 'Completed', cls: 'is-completed' },
      in_consultation: { label: 'In Consultation', cls: 'is-consultation' },
      checked_in: { label: 'Checked In', cls: 'is-checked-in' },
      scheduled: { label: 'Scheduled', cls: 'is-scheduled' },
      cancelled: { label: 'Cancelled', cls: 'is-cancelled' },
    };
    const item = map[status] || { label: status, cls: 'is-scheduled' };
    return <span className={`ad-status-pill ${item.cls}`}>{item.label}</span>;
  };

  const renderActions = (appt) => {
    if (appt.actionType === 'follow_up') {
      return (
        <span className="ad-followup-btn">
          <Phone size={14} aria-hidden="true" />
          Follow Up
        </span>
      );
    }

    if (appt.status === 'scheduled' || appt.actionType === 'manage') {
      return (
        <div className="ad-actions">
          <span className="ad-cancel-btn">Cancel Visit</span>
          <span className="ad-reschedule-wrap">
            <Button variant="outline" size="sm">
              Reschedule
            </Button>
          </span>
        </div>
      );
    }

    return <span className="ad-dash">-</span>;
  };

  const isToday = selectedDate === todayDate;

  return (
    <div className="ad-card">
      {/* Date Switcher Row */}
      <div className="ad-date-bar">
        <div className="ad-date-nav">
          <button
            type="button"
            className="ad-icon-btn"
            aria-label="Previous day"
            onClick={() => handleStepDate(-1)}
          >
            <ChevronLeft size={16} />
          </button>

          <div className="ad-date-pill">
            <Calendar size={15} aria-hidden="true" />
            <span>{formatDisplayDate(selectedDate)}</span>
            {isToday && <span className="ad-today-chip">Today</span>}
          </div>

          <button
            type="button"
            className="ad-icon-btn"
            aria-label="Next day"
            onClick={() => handleStepDate(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          type="button"
          className="ad-today-btn"
          onClick={handleJumpToday}
          disabled={isToday}
        >
          Today
        </button>
      </div>

      {/* Search */}
      <div className="ad-search-row">
        <PatientSearchBox
          value={searchQuery}
          onChange={handleSearchChange}
          onClear={() => setSearchQuery('')}
          placeholder="Search patient name, number, booking ID"
        />
      </div>

      {/* Status Filter Tabs */}
      <div className="ad-tabs" role="tablist" aria-label="Filter appointments">
        {STATUS_TABS.map((tab) => {
          const count = statusCounts[tab.id];
          const label =
            tab.id === 'cancelled' ? tab.label : `${tab.label} (${count})`;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeStatus === tab.id}
              className={`ad-tab ${activeStatus === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveStatus(tab.id)}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Appointments Table */}
      <div className="ad-table-wrap">
        <table className="ad-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Time</th>
              <th>Patient</th>
              <th>Physician</th>
              <th>Treatment</th>
              <th>Source</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredAppointments.length === 0 ? (
              <tr>
                <td colSpan={8} className="ad-empty">
                  No appointments found for this filter.
                </td>
              </tr>
            ) : (
              filteredAppointments.map((appt) => (
                <tr
                  key={appt.id || appt.bookingId}
                  className="ad-row"
                  onClick={() => handleRowClick(appt)}
                >
                  <td className="ad-booking-id">{appt.bookingId}</td>
                  <td>{appt.time}</td>
                  <td>
                    <div className="ad-patient-top">
                      <span className="ad-patient-name">{appt.patientName}</span>
                      {appt.badge === 'first_visit' && (
                        <span className="ad-flag is-warning">First-Visit</span>
                      )}
                      {appt.badge === 'cancel_req' && (
                        <span className="ad-flag is-danger">CANCEL REQ</span>
                      )}
                    </div>
                    <div className="ad-patient-phone">{appt.phone}</div>
                  </td>
                  <td className="ad-physician">{appt.physician}</td>
                  <td>{appt.treatment}</td>
                  <td>
                    <span className="ad-source-pill">{appt.source}</span>
                  </td>
                  <td>{renderStatusBadge(appt.status)}</td>
                  <td>{renderActions(appt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedAppointment && (
        <PatientAppointmentModal
          key={selectedAppointment.id || selectedAppointment.bookingId}
          open={Boolean(selectedAppointment)}
          appointmentData={selectedAppointment}
          onClose={handleCloseModal}
          onStatusUpdate={(nextStatus) => {
            onUpdateAppointment?.({
              ...selectedAppointment,
              status: nextStatus.toLowerCase(),
            });
          }}
          onReschedule={(payload) => {
            onUpdateAppointment?.({
              ...selectedAppointment,
              date: payload.newDate,
              time: payload.timeSlot,
              status: 'scheduled',
            });
          }}
        />
      )}
    </div>
  );
}
