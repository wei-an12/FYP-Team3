import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardByRole, normalizeStaffRole } from '../lib/staffRoutes';
import { supabase } from '../lib/supabaseClient';
import Sidebar from '../components/Sidebar';
import Dialog from '../components/Dialog';
import Button from '../components/Button';
import TextField from '../components/TextField';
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

const FALLBACK_WEEKLY_COUNTS = [30, 15, 8, 13, 17, 10, 20];
const FALLBACK_WORKLOAD = [
  { id: 'doc-1', name: 'Dr. Kee', count: 5, max: 8 },
  { id: 'doc-2', name: 'Dr. Yong', count: 4, max: 8 },
  { id: 'doc-3', name: 'Dr. Choo', count: 4, max: 8 },
];

function getMondayIndex(date) {
  // Convert JS getDay() (0=Sun..6=Sat) to Mon=0..Sun=6
  return (date.getDay() + 6) % 7;
}

function formatSelectedHeader(date) {
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const day = date.getDate();
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
  return `${month} ${day}, ${weekday}`;
}

function buildMonthGrid(viewYear, viewMonth) {
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells = [];

  // Leading days from previous month
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    cells.push({
      date: new Date(viewYear, viewMonth - 1, daysInPrevMonth - i),
      isCurrentMonth: false,
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      date: new Date(viewYear, viewMonth, day),
      isCurrentMonth: true,
    });
  }

  // Trailing days to complete 5 or 6 full rows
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

  // Admin & KPI Metrics
  const [adminName, setAdminName] = useState('Admin');
  const [stats, setStats] = useState({
    totalPatients: 113,
    totalStaffs: 4,
    todayAppointments: 13,
    cancelledAppointments: 2,
  });
  const [weeklyCounts, setWeeklyCounts] = useState(FALLBACK_WEEKLY_COUNTS);
  const [docWorkload, setDocWorkload] = useState(FALLBACK_WORKLOAD);

  // Calendar State
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // New Staff Quick-Action Dialog State
  const [newStaffOpen, setNewStaffOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'physician',
  });
  const [staffFormError, setStaffFormError] = useState('');
  const [savingStaff, setSavingStaff] = useState(false);

  const selectedDayIndex = getMondayIndex(selectedDate);

  // Load admin name and live metrics from Supabase (keeps wireframe defaults if empty)
  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      const {
        data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
        if (isMounted) navigate('/staff/login', { replace: true });
        return;
        }

        const { data: profile } = await supabase
        .from('staff_profile')
        .select('full_name, email, role, is_active')
        .eq('id', user.id)
        .maybeSingle();

        if (!isMounted) return;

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

      const [patientsRes, staffsRes, appointmentsRes] = await Promise.all([
        supabase
          .from('patient_profile')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('staff_profile')
          .select('id, full_name, role, is_active')
          .eq('is_active', true),
        supabase
          .from('appointments')
          .select('id, appointment_date, status, staff_id'),
      ]);

      if (!isMounted) return;

      const todayIso = new Date().toISOString().slice(0, 10);
      const appointments = appointmentsRes.data || [];
      const activeStaffs = staffsRes.data || [];

      const todayCount = appointments.filter(
        (apt) => apt.appointment_date === todayIso && apt.status !== 'cancelled'
      ).length;

      const cancelledCount = appointments.filter(
        (apt) => apt.status === 'cancelled'
      ).length;

      setStats((prev) => ({
        totalPatients:
          typeof patientsRes.count === 'number' && patientsRes.count > 0
            ? patientsRes.count
            : prev.totalPatients,
        totalStaffs:
          activeStaffs.length > 0 ? activeStaffs.length : prev.totalStaffs,
        todayAppointments:
          appointments.length > 0 ? todayCount : prev.todayAppointments,
        cancelledAppointments:
          appointments.length > 0 ? cancelledCount : prev.cancelledAppointments,
      }));

      // Populate weekly overview if appointment records exist
      if (appointments.length > 0) {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        appointments.forEach((apt) => {
          if (!apt.appointment_date || apt.status === 'cancelled') return;
          const d = new Date(`${apt.appointment_date}T00:00:00`);
          if (!Number.isNaN(d.getTime())) {
            counts[getMondayIndex(d)] += 1;
          }
        });
        if (counts.some((n) => n > 0)) {
          setWeeklyCounts(counts);
        }
      }

      // Populate physician workload if physicians exist in staff_profile
      const physicians = activeStaffs.filter(
        (s) => !s.role || s.role.toLowerCase() === 'physician'
      );
      if (physicians.length > 0 && appointments.length > 0) {
        const workload = physicians.map((doc) => {
          const count = appointments.filter(
            (apt) =>
              apt.staff_id === doc.id &&
              apt.appointment_date === todayIso &&
              apt.status !== 'cancelled'
          ).length;
          return {
            id: doc.id,
            name: doc.full_name || 'Physician',
            count,
            max: 8,
          };
        });
        setDocWorkload(workload);
      }
    }

    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute dynamic Y-axis ticks (0, 10, 20, 30, 40...)
  const chartMax = useMemo(() => {
    const highest = Math.max(...weeklyCounts, 30);
    return Math.ceil(highest / 10) * 10;
  }, [weeklyCounts]);

  const yAxisTicks = useMemo(() => {
    const ticks = [];
    for (let v = chartMax; v >= 0; v -= 10) {
      ticks.push(v);
    }
    return ticks;
  }, [chartMax]);

  const calendarCells = useMemo(
    () =>
      buildMonthGrid(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth()
      ),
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
    const currentIdx = getMondayIndex(selectedDate);
    const diff = mondayIdx - currentIdx;
    const nextDate = new Date(selectedDate);
    nextDate.setDate(selectedDate.getDate() + diff);
    handleSelectCalendarDate(nextDate);
  };

  const handleOpenNewStaff = () => {
    setStaffForm({
      fullName: '',
      email: '',
      phone: '',
      role: 'physician',
    });
    setStaffFormError('');
    setNewStaffOpen(true);
  };

  const handleCreateStaff = async (e) => {
    e?.preventDefault?.();
    setStaffFormError('');

    const trimmedName = staffForm.fullName.trim();
    const trimmedEmail = staffForm.email.trim().toLowerCase();
    const phoneDigits = staffForm.phone.replace(/\D/g, '');

    if (!trimmedName) {
      setStaffFormError('Full name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setStaffFormError('Please enter a valid clinic email address.');
      return;
    }
    if (!/^[89]\d{7}$/.test(phoneDigits)) {
      setStaffFormError('Enter an 8-digit Singapore mobile number starting with 8 or 9.');
      return;
    }

    setSavingStaff(true);

    // Note: Creating a Supabase Auth user with password requires an Edge Function
    // using the service_role key; here we show clear validation & feedback.
    const { error } = await supabase.from('staff_invites').insert({
      full_name: trimmedName,
      email: trimmedEmail,
      phone: `+65${phoneDigits}`,
      role: staffForm.role,
    });

    setSavingStaff(false);

    if (error) {
      setStaffFormError(
        error.code === '42P01'
          ? 'Connect your Supabase staff invite Edge Function or table to save new accounts.'
          : error.message
      );
      return;
    }

    setStats((prev) => ({ ...prev, totalStaffs: prev.totalStaffs + 1 }));
    setNewStaffOpen(false);
  };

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

            {/* Top Row: 4 KPI Stat Cards */}
            <section
              className="admin-kpis"
              aria-label="Clinic summary metrics"
            >
              <article className="kpi-card">
                <div className="kpi-card__icon" aria-hidden="true">
                  <i className="fa-solid fa-user-injured" />
                </div>
                <div className="kpi-card__meta">
                  <span className="body-sm kpi-card__label">Total Patients</span>
                  <span className="headline-sm kpi-card__value">
                    {stats.totalPatients}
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
                    {stats.totalStaffs}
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
                    {stats.todayAppointments}
                  </span>
                </div>
              </article>

              <article className="kpi-card">
                <div
                  className="kpi-card__icon kpi-card__icon--error"
                  aria-hidden="true"
                >
                  <i className="fa-solid fa-xmark" />
                </div>
                <div className="kpi-card__meta">
                  <span className="body-sm kpi-card__label">
                    Cancelled Appointments
                  </span>
                  <span className="headline-sm kpi-card__value">
                    {stats.cancelledAppointments}
                  </span>
                </div>
              </article>
            </section>

            {/* Main 2-Column Content Grid */}
            <div className="admin-grid">
              {/* Left Column: Appointment Overview + Doc Workload */}
              <div className="admin-grid__left">
                {/* Appointment Overview Bar Chart */}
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
                    <span className="label-md admin-card__badge">
                      Weekly Volume
                    </span>
                  </div>

                  <div className="overview-chart">
                    {/* Y-Axis Labels */}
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

                    {/* Plot Area with Horizontal Gridlines + Bars */}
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
                            Math.round((count / chartMax) * 100)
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
                                <span className="label-md overview-bar-col__count">
                                  {count}
                                </span>
                                <div
                                  className="overview-bar-col__fill"
                                  style={{ height: `${heightPct}%` }}
                                />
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

                    <div className="workload-table__body">
                      {docWorkload.map((doc) => {
                        const fillPct = Math.min(
                          100,
                          Math.round((doc.count / (doc.max || 8)) * 100)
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
                              aria-valuemax={doc.max || 8}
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
                  </div>
                </section>
              </div>

              {/* Right Column: Quick Actions + Calendar */}
              <div className="admin-grid__right">
                {/* Quick Actions */}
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
                      onClick={handleOpenNewStaff}
                      className="quick-action-tile"
                    >
                      <span
                        className="quick-action-tile__icon"
                        aria-hidden="true"
                      >
                        <i className="fa-solid fa-user-plus" />
                      </span>
                      <span className="label-lg quick-action-tile__label">
                        New Staff
                      </span>
                    </button>
                  </div>
                </section>

                {/* Interactive Calendar */}
                <section
                  className="admin-card"
                  aria-label="Appointment calendar"
                >
                  <div className="mini-calendar__header">
                    <span className="title-md mini-calendar__selected-label">
                      {formatSelectedHeader(selectedDate)}
                    </span>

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
                  variant="outline"
                  onClick={() => setActiveTab('dashboard')}
                >
                  Back to Dashboard
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* New Staff Dialog */}
      <Dialog
        open={newStaffOpen}
        onClose={() => !savingStaff && setNewStaffOpen(false)}
        icon={<i className="fa-solid fa-user-plus" aria-hidden="true" />}
        title="Add New Staff"
        supportingText="Create a clinic staff profile for physician or receptionist access."
        cancelLabel="Cancel"
        confirmLabel={savingStaff ? 'Saving...' : 'Add Staff'}
        confirmIcon={<i className="fa-solid fa-check" aria-hidden="true" />}
        onConfirm={handleCreateStaff}
        loading={savingStaff}
      >
        <form onSubmit={handleCreateStaff} className="new-staff-form" noValidate>
          <TextField
            id="new-staff-name"
            label="Full Name"
            value={staffForm.fullName}
            onChange={(e) =>
              setStaffForm((prev) => ({ ...prev, fullName: e.target.value }))
            }
            bg="var(--color-surface-container-high)"
            disabled={savingStaff}
            required
          />

          <TextField
            id="new-staff-email"
            type="email"
            label="Clinic Email"
            value={staffForm.email}
            onChange={(e) =>
              setStaffForm((prev) => ({ ...prev, email: e.target.value }))
            }
            bg="var(--color-surface-container-high)"
            disabled={savingStaff}
            required
          />

          <TextField
            id="new-staff-phone"
            type="tel"
            label="Mobile Number"
            inputMode="numeric"
            leadingIcon="+65"
            value={staffForm.phone}
            onChange={(e) =>
              setStaffForm((prev) => ({
                ...prev,
                phone: e.target.value.replace(/\D/g, '').slice(0, 8),
              }))
            }
            bg="var(--color-surface-container-high)"
            disabled={savingStaff}
            required
          />

          <div className="new-staff-form__roles" role="group" aria-label="Staff role">
            {['physician', 'receptionist', 'admin'].map((roleOption) => (
              <button
                key={roleOption}
                type="button"
                onClick={() =>
                  setStaffForm((prev) => ({ ...prev, role: roleOption }))
                }
                className={`role-chip label-md ${
                  staffForm.role === roleOption ? 'is-active' : ''
                }`}
              >
                {roleOption.charAt(0).toUpperCase() + roleOption.slice(1)}
              </button>
            ))}
          </div>

          {staffFormError && (
            <p className="body-sm new-staff-form__error">{staffFormError}</p>
          )}
        </form>
      </Dialog>
    </div>
  );
}