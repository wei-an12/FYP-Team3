import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardByRole, normalizeStaffRole } from '../lib/staffRoutes';
import { supabase } from '../lib/supabaseClient';
import {
  WORKLOAD_BASELINE_MAX,
  fetchAdminDashboardSummary,
  fetchCurrentAdminProfile,
  fetchWeeklyAppointmentCounts,
  getMondayIndex,
  getWeekBounds,
  createStaffAccount,
} from '../api/adminDashboard';
import Sidebar from '../components/Sidebar';
import Button from '../components/Button';
import Tag from '../components/Tag';
import NewStaffModal from '../components/NewStaffModal';
import NotificationBanner from '../components/NotificationBanner';
import './AdminDashboard.css';

const ADMIN_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'fa-solid fa-table-cells-large',
  },
  {
    id: 'staff',
    label: 'Staff',
    icon: 'fa-solid fa-hospital-user',
  },
  {
    id: 'patient',
    label: 'Patient',
    icon: 'fa-solid fa-user-injured',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'fa-solid fa-gear',
  },
];

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CALENDAR_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const EMPTY_WEEKLY_COUNTS = [0, 0, 0, 0, 0, 0, 0];
const ROLE_LABELS = {
  receptionist: 'Receptionist',
  physician: 'Physician',
  admin: 'Admin',
};

function formatSelectedHeader(date) {
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const day = date.getDate();
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
  return `${month} ${day}, ${weekday}`;
}

function formatMonthYear(date) {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function buildMonthGrid(viewYear, viewMonth) {
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells = [];

  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    cells.push({
      date: new Date(viewYear, viewMonth - 1, daysInPrevMonth - i),
      isCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      date: new Date(viewYear, viewMonth, day),
      isCurrentMonth: true,
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({
      date: new Date(viewYear, viewMonth + 1, nextDay++),
      isCurrentMonth: false,
    });
  }

  return cells;
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');

  // Auth & Dashboard Data
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminName, setAdminName] = useState('Admin');
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalStaffs: 0,
    todayAppointments: 0,
    cancelledAppointments: 0,
  });
  const [docWorkload, setDocWorkload] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');

  const [weeklyCounts, setWeeklyCounts] = useState(EMPTY_WEEKLY_COUNTS);
  const [weeklyLoading, setWeeklyLoading] = useState(true);
  const [weeklyError, setWeeklyError] = useState('');

  const [retryCount, setRetryCount] = useState(0);

  // Calendar State
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const selectedDayIndex = getMondayIndex(selectedDate);
  const { weekStart, weekEnd } = useMemo(
    () => getWeekBounds(selectedDate),
    [selectedDate]
  );

  // New Staff Modal & Notification Banner State
  const [newStaffOpen, setNewStaffOpen] = useState(false);
  const [notification, setNotification] = useState({
    open: false,
    variant: 'success',
    title: '',
    message: '',
  });

  const handleCloseNotification = useCallback(() => {
    setNotification((prev) => ({ ...prev, open: false }));
  }, []);

  const handleCreateStaff = async (payload) => {
    await createStaffAccount(payload);
    setNewStaffOpen(false);
    setRetryCount((prev) => prev + 1);

    const roleLabel = ROLE_LABELS[payload.role] || 'Staff';
    setNotification({
      open: true,
      variant: 'success',
      title: 'Staff Account Created',
      message: `${payload.fullName} (${roleLabel}) has been added with email ${payload.email}.`,
    });
  };

  // 1. Verify active admin session, then load KPI metrics & physician workload
  useEffect(() => {
    let isMounted = true;

    async function loadSummary() {
      setSummaryLoading(true);
      setSummaryError('');

      try {
        const { user, profile } = await fetchCurrentAdminProfile();
        if (!isMounted) return;

        if (!user) {
          navigate('/staff/login', { replace: true });
          return;
        }

        if (!profile || !profile.is_active) {
          sessionStorage.removeItem('staff_otp_verified');
          sessionStorage.removeItem('staff_role');
          await supabase.auth.signOut();
          navigate('/staff/login', { replace: true });
          return;
        }

        const currentRole = normalizeStaffRole(profile.role);
        if (currentRole !== 'admin') {
          navigate(getDashboardByRole(currentRole) || '/staff/login', {
            replace: true,
          });
          return;
        }

        const fallbackName = profile.email?.split('@')[0] || 'Admin';
        setAdminName(profile.full_name?.trim() || fallbackName);
        setIsAuthorized(true);

        const summary = await fetchAdminDashboardSummary();
        if (!isMounted) return;

        setStats(summary.stats);
        setDocWorkload(summary.docWorkload);
      } catch (err) {
        if (isMounted) {
          setSummaryError(err.message || 'Could not load dashboard metrics.');
        }
      } finally {
        if (isMounted) setSummaryLoading(false);
      }
    }

    loadSummary();
    return () => {
      isMounted = false;
    };
  }, [navigate, retryCount]);

  // 2. Load weekly appointment counts only when the selected week changes
  useEffect(() => {
    if (!isAuthorized) return;
    let isMounted = true;

    async function loadWeek() {
      setWeeklyLoading(true);
      setWeeklyError('');

      try {
        const counts = await fetchWeeklyAppointmentCounts(weekStart, weekEnd);
        if (isMounted) setWeeklyCounts(counts);
      } catch (err) {
        if (isMounted) {
          setWeeklyError(err.message || 'Could not load weekly overview.');
        }
      } finally {
        if (isMounted) setWeeklyLoading(false);
      }
    }

    loadWeek();
    return () => {
      isMounted = false;
    };
  }, [isAuthorized, weekStart, weekEnd, retryCount]);

  const chartMax = useMemo(() => {
    const highest = Math.max(...weeklyCounts, 30);
    return Math.ceil(highest / 10) * 10;
  }, [weeklyCounts]);

  const yAxisTicks = useMemo(() => {
    const step = chartMax > 60 ? 20 : 10;
    const ticks = [];
    for (let v = chartMax; v >= 0; v -= step) {
      ticks.push(v);
    }
    return ticks;
  }, [chartMax]);

  const calendarCells = useMemo(
    () => buildMonthGrid(calendarMonth.getFullYear(), calendarMonth.getMonth()),
    [calendarMonth]
  );

  const handleLogout = async () => {
    sessionStorage.removeItem('staff_otp_verified');
    sessionStorage.removeItem('staff_role');
    await supabase.auth.signOut();
    navigate('/staff/login', { replace: true });
  };

  const handlePrevMonth = () => {
    setCalendarMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCalendarMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };

  const handleSelectCalendarDate = (dateObj) => {
    setSelectedDate(dateObj);
    setCalendarMonth(new Date(dateObj.getFullYear(), dateObj.getMonth(), 1));
  };

  const handleSelectWeekdayBar = (mondayIdx) => {
    const diff = mondayIdx - getMondayIndex(selectedDate);
    const nextDate = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate() + diff
    );
    handleSelectCalendarDate(nextDate);
  };

  const renderStatValue = (value) => (summaryLoading ? '—' : value);

  return (
    <div className="admin-layout">
      <Sidebar
        activePage={activeTab}
        onNavigate={setActiveTab}
        onLogout={handleLogout}
        items={ADMIN_NAV_ITEMS}
      />

      <main className="admin-main">
        {activeTab === 'dashboard' && (
          <div className="admin-dashboard">
            {/* Page Header */}
            <header className="admin-header">
              <h1 className="headline-lg admin-header__title">Dashboard</h1>
              <p className="body-lg admin-header__subtitle">
                Welcome back {adminName}
              </p>
            </header>

            {summaryError && (
              <div className="admin-error-banner" role="alert">
                <span className="body-md">{summaryError}</span>
                <Button
                  size="sm"
                  variant="outlined"
                  color="error"
                  onClick={() => setRetryCount((prev) => prev + 1)}
                >
                  Try Again
                </Button>
              </div>
            )}

            {/* Top Row: 4 KPI Stat Cards */}
            <section className="admin-kpis" aria-label="Clinic summary metrics">
              <article className="kpi-card">
                <div className="kpi-card__icon" aria-hidden="true">
                  <i className="fa-solid fa-user-injured" />
                </div>
                <div className="kpi-card__meta">
                  <span className="body-sm kpi-card__label">Total Patients</span>
                  <span className="headline-sm kpi-card__value">
                    {renderStatValue(stats.totalPatients)}
                  </span>
                </div>
              </article>

              <article className="kpi-card">
                <div className="kpi-card__icon" aria-hidden="true">
                  <i className="fa-solid fa-hospital-user" />
                </div>
                <div className="kpi-card__meta">
                  <span className="body-sm kpi-card__label">Total Staffs</span>
                  <span className="headline-sm kpi-card__value">
                    {renderStatValue(stats.totalStaffs)}
                  </span>
                </div>
              </article>

              <article className="kpi-card">
                <div className="kpi-card__icon" aria-hidden="true">
                  <i className="fa-solid fa-calendar-day" />
                </div>
                <div className="kpi-card__meta">
                  <span className="body-sm kpi-card__label">
                    Today&apos;s Appointments
                  </span>
                  <span className="headline-sm kpi-card__value">
                    {renderStatValue(stats.todayAppointments)}
                  </span>
                </div>
              </article>

              <article className="kpi-card">
                <div
                  className="kpi-card__icon kpi-card__icon--error"
                  aria-hidden="true"
                >
                  <span className="kpi-card__error-dot">
                    <i className="fa-solid fa-xmark" />
                  </span>
                </div>
                <div className="kpi-card__meta">
                  <span className="body-sm kpi-card__label">
                    Cancelled Appointments
                  </span>
                  <span className="headline-sm kpi-card__value">
                    {renderStatValue(stats.cancelledAppointments)}
                  </span>
                </div>
              </article>
            </section>

            {/* Main 2-Column Content Grid */}
            <div className="admin-grid">
              {/* Left Column: Appointment Overview + Doc Workload */}
              <div className="admin-grid__left">
                <section
                  className="admin-card"
                  aria-labelledby="appointment-overview-heading"
                >
                  <div className="admin-card__head">
                    <h2
                      id="appointment-overview-heading"
                      className="title-lg admin-card__title"
                    >
                      Appointment Overview
                    </h2>
                    <Tag color="secondary" size="md" shape="pill">
                      Weekly Volume
                    </Tag>
                  </div>

                  {weeklyError ? (
                    <div className="admin-state-block" role="alert">
                      <p className="body-md admin-state-text">{weeklyError}</p>
                      <Button
                        size="sm"
                        variant="outlined"
                        onClick={() => setRetryCount((prev) => prev + 1)}
                      >
                        Try Again
                      </Button>
                    </div>
                  ) : (
                    <div
                      className={`overview-chart ${
                        weeklyLoading ? 'is-loading' : ''
                      }`}
                      aria-label={`Weekly appointments from ${weekStart} to ${weekEnd}`}
                    >
                      <div className="overview-chart__yaxis" aria-hidden="true">
                        {yAxisTicks.map((tick) => (
                          <span
                            key={tick}
                            className="label-sm overview-chart__ytick"
                          >
                            {tick}
                          </span>
                        ))}
                      </div>

                      <div className="overview-chart__plot">
                        <div
                          className="overview-chart__gridlines"
                          aria-hidden="true"
                        >
                          {yAxisTicks.map((tick) => (
                            <div
                              key={tick}
                              className="overview-chart__gridline"
                            />
                          ))}
                        </div>

                        <div className="overview-chart__bars">
                          {WEEKDAY_LABELS.map((dayLabel, idx) => {
                            const count = weeklyCounts[idx] ?? 0;
                            const heightPct = Math.min(
                              100,
                              (count / chartMax) * 100
                            );
                            const isSelectedDay = idx === selectedDayIndex;

                            return (
                              <button
                                key={dayLabel}
                                type="button"
                                onClick={() => handleSelectWeekdayBar(idx)}
                                aria-pressed={isSelectedDay}
                                aria-label={`${dayLabel}: ${count} appointments`}
                                className={`overview-bar-col ${
                                  isSelectedDay ? 'is-selected' : ''
                                }`}
                              >
                                <div className="overview-bar-col__track">
                                  <div
                                    className="overview-bar-col__fill"
                                    style={{ height: `${heightPct}%` }}
                                  >
                                    <span className="label-sm overview-bar-col__count">
                                      {count}
                                    </span>
                                  </div>
                                </div>
                                <span className="label-md overview-bar-col__day">
                                  {dayLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Doc Workload Card */}
                <section
                  className="admin-card admin-card--compact"
                  aria-labelledby="doc-workload-heading"
                >
                  <h2
                    id="doc-workload-heading"
                    className="title-lg admin-card__title"
                  >
                    Doc Workload
                  </h2>

                  <div className="workload-table">
                    <div className="workload-table__header label-md">
                      <span>Name</span>
                      <span>Today&apos;s Appointment</span>
                    </div>

                    {summaryLoading ? (
                      <p className="body-md admin-state-text">
                        Loading workload...
                      </p>
                    ) : docWorkload.length === 0 ? (
                      <p className="body-md admin-state-text">
                        No active physicians found.
                      </p>
                    ) : (
                      <div className="workload-table__body">
                        {docWorkload.map((doc) => {
                          const maxVal = doc.max || WORKLOAD_BASELINE_MAX;
                          const fillPct = Math.min(
                            100,
                            Math.round((doc.count / maxVal) * 100)
                          );
                          return (
                            <div key={doc.id} className="workload-row">
                              <span className="body-md workload-row__name">
                                {doc.name}
                              </span>

                              <div
                                className="workload-row__track"
                                role="progressbar"
                                aria-valuenow={doc.count}
                                aria-valuemin={0}
                                aria-valuemax={maxVal}
                                aria-label={`${doc.name} workload: ${doc.count} appointments`}
                              >
                                <div
                                  className="workload-row__fill"
                                  style={{ width: `${fillPct}%` }}
                                />
                              </div>

                              <span className="label-lg workload-row__count">
                                {doc.count}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Right Column: Quick Actions + Calendar */}
              <div className="admin-grid__right">
                <section
                  className="admin-card"
                  aria-labelledby="quick-actions-heading"
                >
                  <h2
                    id="quick-actions-heading"
                    className="title-lg admin-card__title"
                  >
                    Quick Actions
                  </h2>

                  <div className="quick-actions">
                    <button
                      type="button"
                      onClick={() => setNewStaffOpen(true)}
                      className="quick-action-tile"
                    >
                      <span className="quick-action-tile__icon" aria-hidden="true">
                        <i className="fa-solid fa-user-plus" />
                      </span>
                      <span className="label-lg quick-action-tile__label">New Staff</span>
                    </button>

                    {/* Render at the bottom of AdminDashboard */}
                    <NewStaffModal
                      open={newStaffOpen}
                      onClose={() => setNewStaffOpen(false)}
                      onSubmit={handleCreateStaff}
                    />

                    <NotificationBanner
                      open={notification.open}
                      variant={notification.variant}
                      title={notification.title}
                      message={notification.message}
                      onClose={handleCloseNotification}
                    />
                  </div>
                </section>

                {/* Interactive Calendar */}
                <section
                  className="admin-card"
                  aria-label="Appointment calendar"
                >
                  <div className="mini-calendar__header">
                    <div className="mini-calendar__headings">
                      <span className="label-md mini-calendar__selected-label">
                        {formatSelectedHeader(selectedDate)}
                      </span>
                      <span className="title-md mini-calendar__month-label">
                        {formatMonthYear(calendarMonth)}
                      </span>
                    </div>

                    <div className="mini-calendar__nav">
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        aria-label="Previous month"
                        className="mini-calendar__nav-btn"
                      >
                        <i
                          className="fa-solid fa-chevron-left"
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextMonth}
                        aria-label="Next month"
                        className="mini-calendar__nav-btn"
                      >
                        <i
                          className="fa-solid fa-chevron-right"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  <div className="mini-calendar__grid">
                    {CALENDAR_HEADERS.map((hdr, idx) => (
                      <span
                        key={idx}
                        className="label-md mini-calendar__weekday"
                      >
                        {hdr}
                      </span>
                    ))}

                    {calendarCells.map((cell, idx) => {
                      const active = isSameDay(cell.date, selectedDate);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectCalendarDate(cell.date)}
                          aria-pressed={active}
                          aria-label={cell.date.toDateString()}
                          className={[
                            'mini-calendar__day',
                            'body-md',
                            !cell.isCurrentMonth && 'is-outside',
                            active && 'is-selected',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {cell.date.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {activeTab !== 'dashboard' && (
          <div className="admin-placeholder">
            <header className="admin-header">
              <h1 className="headline-lg admin-header__title">
                {ADMIN_NAV_ITEMS.find((i) => i.id === activeTab)?.label}
              </h1>
              <p className="body-lg admin-header__subtitle">
                Manage clinic {activeTab} records and configurations.
              </p>
            </header>
            <div className="admin-card">
              <p className="body-md">
                This section is ready for your {activeTab} management view.
              </p>
              <div style={{ marginTop: '16px' }}>
                <Button
                  size="sm"
                  variant="outlined"
                  onClick={() => setActiveTab('dashboard')}
                >
                  Back to Dashboard
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}