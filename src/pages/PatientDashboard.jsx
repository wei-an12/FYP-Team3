import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import Sidebar from '../components/Sidebar';
import Button from '../components/Button';
import Dialog from '../components/Dialog';
import TextField from '../components/TextField';
import {
  getLocalToday,
  formatTimeLabel,
  fetchLoggedInPatient,
  fetchPatientAppointments,
  fetchAvailableTimings,
  submitNewBooking,
  submitRescheduleBooking,
  cancelAppointmentInSupabase,
} from '../lib/Booking.js';
import './PatientDashboard.css';

const CLINIC_PHONE = '+65 6123 4567';
const CLINIC_ADDRESS = '123 Wellness Way, #02-14 Harmony Medical Hub';
const ACTIVE_BOOKING_LIMIT = 1;

const SERVICES = [
  'TCM Pulse & Body Consultation',
  'Acupuncture Therapy',
  'Fire & Vacuum Cupping',
  'Customized Herbal Prescriptions',
];

const INITIAL_PRESCRIPTION = {
  formula: 'An Shen Bu Xin Tang',
  chineseName: '安神补心汤',
  remainingPacks: 4,
  totalPacks: 14,
  dosage: '1 sachet twice daily (30 mins after breakfast & dinner, dissolved in warm water)',
  careTip: 'Avoid iced drinks, late-night screen exposure, and heavy fried meals.',
};

const CONSTITUTION_PROFILE = {
  type: 'Yin Deficiency & Heart–Spleen Disharmony',
  summary:
    'Tends toward light sleep, evening restlessness, dry throat, and afternoon fatigue when overworked.',
  favoured: ['Black sesame', 'Lily bulb', 'Longan', 'Steamed pear'],
  avoid: ['Iced beverages', 'Deep-fried snacks', 'Excessive caffeine'],
};

const MEDICAL_RECORD = {
  conditions: [
    {
      name: 'Chronic Insomnia & Light Sleep',
      diagnosedDate: '2026-11-10',
      status: 'Active Care',
      notes: 'Heart Yin deficiency pattern; improving with evening herbal granules.',
    },
    {
      name: 'Cervical & Upper Trapezius Tension',
      diagnosedDate: '2026-10-18',
      status: 'Managed',
      notes: 'Triggered by prolonged desk posture; responds well to acupuncture.',
    },
  ],
  allergies: [
    { allergen: 'Penicillin', reaction: 'Skin rash', severity: 'Moderate' },
    { allergen: 'Shellfish', reaction: 'Mild throat itch', severity: 'Mild' },
  ],
  procedures: [
    {
      id: 'REC-308',
      date: '2026-11-28',
      procedure: 'TCM Pulse & Tongue Diagnosis + Herbal Granule Dispensing',
      physician: 'Dr. Lim Wei Jie',
      outcome: 'Prescribed 14-day course of An Shen Bu Xin Tang.',
    },
    {
      id: 'REC-291',
      date: '2026-11-10',
      procedure: 'Acupuncture (GV20, HT7, SP6) & Fire Cupping',
      physician: 'Dr. Tan Mei Ling',
      outcome: 'Reduced shoulder tightness; patient reported deeper sleep for 4 nights.',
    },
  ],
};

function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-SG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function maskNric(nric) {
  if (!nric || nric.length < 5) return 'S••••567A';
  return `${nric[0]}••••${nric.slice(-4)}`;
}

export default function PatientDashboard() {
  const navigate = useNavigate();

  const [activePage, setActivePage] = useState('dashboard');
  const [patientId, setPatientId] = useState(null);
  const [isBlacklisted, setIsBlacklisted] = useState(false);
  const [dashboardBanner, setDashboardBanner] = useState('');

  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [appointmentFilter, setAppointmentFilter] = useState('all');
  const [prescription, setPrescription] = useState(INITIAL_PRESCRIPTION);

  const [profile, setProfile] = useState({
    fullName: 'Patient',
    nricMasked: 'S••••567A',
    phone: '+65 9123 4567',
    email: 'patient@example.com',
    emergencyContact: 'David Tan (+65 9876 5432)',
    preferences: 'Prefer concentrated herbal granules over raw decoction packs',
  });
  const [profileSaved, setProfileSaved] = useState(false);

  // Booking / Reschedule Dialog State
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [editingAppointmentDbId, setEditingAppointmentDbId] = useState(null);
  const [selectedService, setSelectedService] = useState(SERVICES[0]);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [savingBooking, setSavingBooking] = useState(false);

  // Cancel & Refill Dialog State
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [refillDialogOpen, setRefillDialogOpen] = useState(false);
  const [refillRequested, setRefillRequested] = useState(false);

  // Load logged-in patient account, blacklist status, and appointments from Supabase
  const loadDashboardData = useCallback(async () => {
    setLoadingAppointments(true);
    try {
      const { account, patientProfile, isBlacklisted: blocked } =
        await fetchLoggedInPatient();

      setPatientId(account.id);
      setIsBlacklisted(blocked);

      setProfile((prev) => ({
        ...prev,
        fullName: patientProfile?.full_name || prev.fullName,
        nricMasked: maskNric(patientProfile?.nric),
        phone: account.phone_no ? `+${account.phone_no}` : prev.phone,
      }));

      const rows = await fetchPatientAppointments(account.id);
      setAppointments(rows);
    } catch (err) {
      setDashboardBanner(err.message);
    } finally {
      setLoadingAppointments(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Rule 1: Check whether patient already has 1 active appointment
  const confirmedAppointments = appointments.filter((apt) => apt.status === 'Confirmed');
  const hasActiveAppointment = confirmedAppointments.length >= ACTIVE_BOOKING_LIMIT;

  const filteredAppointments = appointments.filter((apt) => {
    if (appointmentFilter === 'upcoming') return apt.status === 'Confirmed';
    if (appointmentFilter === 'past') return apt.status !== 'Confirmed';
    return true;
  });

  const packPercent = Math.round(
    (prescription.remainingPacks / prescription.totalPacks) * 100
  );

  const handleLogout = async () => {
    localStorage.removeItem('user');
    localStorage.removeItem('patient_id');
    localStorage.removeItem('user_id');
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  };

  // Rule 2: Fetch ONLY available timings whenever a date is chosen
  const handleDateChange = async (newDate) => {
    setSelectedDate(newDate);
    setSelectedSlot(null);
    setBookingError('');

    if (!newDate) {
      setAvailableSlots([]);
      return;
    }

    setLoadingSlots(true);
    try {
      const slots = await fetchAvailableTimings(newDate);
      setAvailableSlots(slots);
    } catch (err) {
      setBookingError(err.message);
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  // Step 1 Gate before opening New Booking Dialog (Rules 1 & 3)
  const openNewBookingDialog = () => {
    setDashboardBanner('');

    if (isBlacklisted) {
      setDashboardBanner(
        'Your account status is BLACKLISTED. You are prevented from booking appointments.'
      );
      return;
    }

    if (hasActiveAppointment) {
      setDashboardBanner(
        'You already have 1 active appointment. Please complete or cancel it before booking another.'
      );
      return;
    }

    const defaultDate = getLocalToday();
    setEditingAppointmentDbId(null);
    setSelectedService(SERVICES[0]);
    setBookingNotes('');
    setBookingError('');
    setBookingDialogOpen(true);
    handleDateChange(defaultDate);
  };

  const openRescheduleDialog = (apt) => {
    setDashboardBanner('');

    if (isBlacklisted) {
      setDashboardBanner(
        'Your account status is BLACKLISTED. You cannot reschedule appointments.'
      );
      return;
    }

    setEditingAppointmentDbId(apt.dbId);
    setSelectedService(apt.service);
    setBookingNotes(apt.notes || '');
    setBookingError('');
    setBookingDialogOpen(true);
    handleDateChange(apt.date);
  };

  // Step 3: Submit booking / reschedule to Supabase (enforces BLACKLISTED & 1-booking limit)
  const handleConfirmBooking = async () => {
    setBookingError('');

    if (isBlacklisted) {
      setBookingError('Your account is BLACKLISTED. Booking submission is blocked.');
      return;
    }

    if (!selectedDate || !selectedSlot) {
      setBookingError('Please select a date and an available timing.');
      return;
    }

    if (!editingAppointmentDbId && hasActiveAppointment) {
      setBookingError('You already have 1 active appointment.');
      return;
    }

    setSavingBooking(true);
    try {
      if (editingAppointmentDbId) {
        await submitRescheduleBooking({
          appointmentDbId: editingAppointmentDbId,
          patientId,
          date: selectedDate,
          slot: selectedSlot,
          service: selectedService,
          notes: bookingNotes,
        });
      } else {
        await submitNewBooking({
          patientId,
          date: selectedDate,
          slot: selectedSlot,
          service: selectedService,
          notes: bookingNotes,
        });
      }

      setBookingDialogOpen(false);
      await loadDashboardData();
    } catch (err) {
      setBookingError(err.message);
      // Refresh available slots in case the chosen slot was just taken
      await handleDateChange(selectedDate);
    } finally {
      setSavingBooking(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!appointmentToCancel) return;
    setCancelling(true);
    try {
      await cancelAppointmentInSupabase(appointmentToCancel.dbId, patientId);
      setAppointmentToCancel(null);
      setDashboardBanner('');
      await loadDashboardData();
    } catch (err) {
      setDashboardBanner(err.message);
      setAppointmentToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  const handleLogDose = () => {
    setPrescription((prev) => ({
      ...prev,
      remainingPacks: Math.max(0, prev.remainingPacks - 1),
    }));
  };

  const handleConfirmRefill = () => {
    setRefillRequested(true);
    setRefillDialogOpen(false);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  return (
    <div className="dashboard-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={handleLogout}
      />

      <main className="dashboard-main">
        <div className="dashboard-container">
          {/* =========================================================
              VIEW 1: PATIENT DASHBOARD
              ========================================================= */}
          {activePage === 'dashboard' && (
            <>
              <header className="dashboard-header">
                <div>
                  <span className="dashboard-header__badge label-md">Patient Portal</span>
                  <h1 className="headline-sm dashboard-header__title">
                    Welcome Back, {profile.fullName}
                  </h1>
                  <p className="body-md dashboard-header__subtitle">
                    {profile.phone} · {CLINIC_ADDRESS}
                  </p>
                </div>

                <div className="dashboard-header__actions">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActivePage('medical-history')}
                    icon={<i className="fa-solid fa-file-medical" aria-hidden="true" />}
                  >
                    Medical History
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={openNewBookingDialog}
                    disabled={isBlacklisted || hasActiveAppointment}
                    icon={<i className="fa-solid fa-calendar-plus" aria-hidden="true" />}
                  >
                    Book Appointment
                  </Button>
                </div>
              </header>

              {/* Rule 1 & Rule 3 Notice Banners */}
              {isBlacklisted && (
                <p className="body-sm booking-form__error" role="alert">
                  Your account status is currently <strong>BLACKLISTED</strong>. Online
                  appointment booking is disabled. Please contact {CLINIC_PHONE}.
                </p>
              )}

              {!isBlacklisted && hasActiveAppointment && (
                <p className="label-md dash-card__notice" role="status">
                  You currently have 1 active appointment. Complete or cancel your existing
                  appointment before booking another.
                </p>
              )}

              {dashboardBanner && (
                <p className="body-sm booking-form__error" role="alert">
                  {dashboardBanner}
                </p>
              )}

              {/* Summary Strip */}
              <section className="dashboard-stats" aria-label="Account summary">
                <article className="stat-card">
                  <div className="stat-card__top">
                    <span className="label-lg">Upcoming Visits</span>
                    <span className="stat-card__icon" aria-hidden="true">
                      <i className="fa-regular fa-calendar-check" />
                    </span>
                  </div>
                  <p className="headline-sm stat-card__value">
                    {confirmedAppointments.length}
                  </p>
                  <p className="body-sm stat-card__meta">
                    Limit: {ACTIVE_BOOKING_LIMIT} active appointment at a time
                  </p>
                </article>

                <article className="stat-card">
                  <div className="stat-card__top">
                    <span className="label-lg">Active Herbal Formula</span>
                    <span className="stat-card__icon" aria-hidden="true">
                      <i className="fa-solid fa-mortar-pestle" />
                    </span>
                  </div>
                  <p className="title-lg stat-card__value">{prescription.formula}</p>
                  <p className="body-sm stat-card__meta">
                    {prescription.remainingPacks} of {prescription.totalPacks} sachets left
                  </p>
                </article>

                <article className="stat-card">
                  <div className="stat-card__top">
                    <span className="label-lg">Body Constitution</span>
                    <span className="stat-card__icon" aria-hidden="true">
                      <i className="fa-solid fa-yin-yang" />
                    </span>
                  </div>
                  <p className="title-lg stat-card__value">Yin Deficiency</p>
                  <p className="body-sm stat-card__meta">Heart–Spleen disharmony</p>
                </article>
              </section>

              {/* Main Two-Column Grid */}
              <div className="dashboard-grid">
                {/* Left Column: Appointments */}
                <section className="dash-card">
                  <div className="dash-card__header">
                    <div>
                      <h2 className="title-lg dash-card__title">My Appointments</h2>
                      <p className="body-sm dash-card__subtitle">
                        View, reschedule, or cancel your scheduled TCM sessions
                      </p>
                    </div>

                    <div className="button-group" role="group" aria-label="Filter appointments">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'upcoming', label: 'Upcoming' },
                        { id: 'past', label: 'Past' },
                      ].map((tab) => (
                        <Button
                          key={tab.id}
                          size="xs"
                          variant={appointmentFilter === tab.id ? 'secondary' : 'text'}
                          onClick={() => setAppointmentFilter(tab.id)}
                        >
                          {tab.label}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="appointment-list">
                    {loadingAppointments ? (
                      <div className="empty-state">
                        <p className="body-md empty-state__text">Loading appointments...</p>
                      </div>
                    ) : filteredAppointments.length === 0 ? (
                      <div className="empty-state">
                        <p className="body-md empty-state__text">
                          No appointments found under this filter.
                        </p>
                        {!isBlacklisted && !hasActiveAppointment && (
                          <Button variant="secondary" size="sm" onClick={openNewBookingDialog}>
                            Book a Session
                          </Button>
                        )}
                      </div>
                    ) : (
                      filteredAppointments.map((apt) => (
                        <article key={apt.dbId} className="appointment-item">
                          <div className="appointment-item__info">
                            <div className="appointment-item__top">
                              <span className="label-lg appointment-item__date">
                                {formatDisplayDate(apt.date)} · {apt.time}
                              </span>
                              <span
                                className={`appointment-item__status label-sm appointment-item__status--${apt.status.toLowerCase()}`}
                              >
                                {apt.status}
                              </span>
                            </div>
                            <h3 className="title-md appointment-item__service">{apt.service}</h3>
                            <p className="body-sm appointment-item__meta">
                              {apt.physician} · Ref {apt.id}
                            </p>
                            {apt.notes && (
                              <p className="body-sm appointment-item__notes">
                                Note: {apt.notes}
                              </p>
                            )}
                          </div>

                          {apt.status === 'Confirmed' && (
                            <div className="appointment-item__actions">
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => openRescheduleDialog(apt)}
                                disabled={isBlacklisted}
                              >
                                Reschedule
                              </Button>
                              <Button
                                variant="text"
                                size="xs"
                                onClick={() => setAppointmentToCancel(apt)}
                              >
                                Cancel
                              </Button>
                            </div>
                          )}
                        </article>
                      ))
                    )}
                  </div>
                </section>

                {/* Right Column: Herbal Prescription & Constitution */}
                <div className="dashboard-stack">
                  <section className="dash-card">
                    <div className="dash-card__header">
                      <div>
                        <h2 className="title-lg dash-card__title">Herbal Prescription</h2>
                        <p className="body-sm dash-card__subtitle">
                          {prescription.formula} ({prescription.chineseName})
                        </p>
                      </div>
                      <span className="dash-card__badge label-md">
                        {prescription.remainingPacks} left
                      </span>
                    </div>

                    <div className="herbal-progress" aria-hidden="true">
                      <div
                        className="herbal-progress__fill"
                        style={{ width: `${packPercent}%` }}
                      />
                    </div>

                    <p className="body-md dash-card__copy">
                      <strong>Dosage:</strong> {prescription.dosage}
                    </p>
                    <p className="body-sm dash-card__copy dash-card__copy--muted">
                      <strong>Physician Note:</strong> {prescription.careTip}
                    </p>

                    {refillRequested && (
                      <p className="label-md dash-card__notice">
                        Refill request received. Our dispensary will SMS you once ready.
                      </p>
                    )}

                    <div className="dash-card__actions">
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={handleLogDose}
                        disabled={prescription.remainingPacks === 0}
                        icon={<i className="fa-solid fa-check" aria-hidden="true" />}
                      >
                        Log Sachet Taken
                      </Button>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setRefillDialogOpen(true)}
                      >
                        Request Refill
                      </Button>
                    </div>
                  </section>

                  <section className="dash-card">
                    <div className="dash-card__header">
                      <div>
                        <h2 className="title-lg dash-card__title">Body Constitution</h2>
                        <p className="body-sm dash-card__subtitle">
                          {CONSTITUTION_PROFILE.type}
                        </p>
                      </div>
                    </div>

                    <p className="body-md dash-card__copy">{CONSTITUTION_PROFILE.summary}</p>

                    <div className="constitution-grid">
                      <div>
                        <p className="label-lg constitution-col__heading constitution-col__heading--good">
                          Recommended Foods
                        </p>
                        <ul className="body-sm constitution-col__list">
                          {CONSTITUTION_PROFILE.favoured.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="label-lg constitution-col__heading constitution-col__heading--avoid">
                          Limit / Avoid
                        </p>
                        <ul className="body-sm constitution-col__list">
                          {CONSTITUTION_PROFILE.avoid.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}

          {/* =========================================================
              VIEW 2: MEDICAL HISTORY
              ========================================================= */}
          {activePage === 'medical-history' && (
            <>
              <header className="dashboard-header">
                <div>
                  <span className="dashboard-header__badge label-md">Clinical Records</span>
                  <h1 className="headline-sm dashboard-header__title">Medical History</h1>
                  <p className="body-md dashboard-header__subtitle">
                    Recorded conditions, known allergies, and past TCM treatments for{' '}
                    {profile.fullName}
                  </p>
                </div>

                <div className="dashboard-header__actions">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActivePage('dashboard')}
                    icon={<i className="fa-solid fa-arrow-left" aria-hidden="true" />}
                  >
                    Back to Dashboard
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={openNewBookingDialog}
                    disabled={isBlacklisted || hasActiveAppointment}
                    icon={<i className="fa-solid fa-calendar-plus" aria-hidden="true" />}
                  >
                    Book Follow-Up
                  </Button>
                </div>
              </header>

              <div className="history-top-grid">
                <section className="dash-card">
                  <div className="dash-card__header">
                    <div>
                      <h2 className="title-lg dash-card__title">Medical Conditions</h2>
                      <p className="body-sm dash-card__subtitle">
                        Diagnosed patterns and ongoing care focus
                      </p>
                    </div>
                  </div>

                  <div className="record-list">
                    {MEDICAL_RECORD.conditions.map((cond) => (
                      <article key={cond.name} className="record-item">
                        <div className="record-item__top">
                          <h3 className="title-md record-item__title">{cond.name}</h3>
                          <span className="dash-card__badge label-sm">{cond.status}</span>
                        </div>
                        <p className="body-sm record-item__meta">
                          Recorded on {formatDisplayDate(cond.diagnosedDate)}
                        </p>
                        <p className="body-md record-item__body">{cond.notes}</p>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="dash-card">
                  <div className="dash-card__header">
                    <div>
                      <h2 className="title-lg dash-card__title">Allergies & Sensitivities</h2>
                      <p className="body-sm dash-card__subtitle">
                        Flagged prior to herbal dispensing or treatment
                      </p>
                    </div>
                  </div>

                  <div className="record-list">
                    {MEDICAL_RECORD.allergies.map((item) => (
                      <article key={item.allergen} className="record-item">
                        <div className="record-item__top">
                          <h3 className="title-md record-item__title">{item.allergen}</h3>
                          <span className="allergy-badge label-sm">{item.severity}</span>
                        </div>
                        <p className="body-md record-item__body">
                          Reaction: {item.reaction}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              </div>

              <section className="dash-card">
                <div className="dash-card__header">
                  <div>
                    <h2 className="title-lg dash-card__title">
                      Past Procedures & Consultations
                    </h2>
                    <p className="body-sm dash-card__subtitle">
                      Session summaries from your clinic visits
                    </p>
                  </div>
                </div>

                <div className="record-list">
                  {MEDICAL_RECORD.procedures.map((proc) => (
                    <article key={proc.id} className="record-item">
                      <div className="record-item__top">
                        <span className="label-lg appointment-item__date">
                          {formatDisplayDate(proc.date)} · {proc.id}
                        </span>
                        <span className="body-sm record-item__meta">{proc.physician}</span>
                      </div>
                      <h3 className="title-md record-item__title">{proc.procedure}</h3>
                      <p className="body-md record-item__body">{proc.outcome}</p>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* =========================================================
              VIEW 3: MY PROFILE
              ========================================================= */}
          {activePage === 'profile' && (
            <>
              <header className="dashboard-header">
                <div>
                  <span className="dashboard-header__badge label-md">Account Settings</span>
                  <h1 className="headline-sm dashboard-header__title">My Profile</h1>
                  <p className="body-md dashboard-header__subtitle">
                    Manage your contact details and herbal dispensing preferences
                  </p>
                </div>

                <div className="dashboard-header__actions">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActivePage('dashboard')}
                    icon={<i className="fa-solid fa-arrow-left" aria-hidden="true" />}
                  >
                    Back to Dashboard
                  </Button>
                </div>
              </header>

              <section className="dash-card profile-card">
                <form onSubmit={handleSaveProfile} className="profile-form" noValidate>
                  <div className="profile-form__grid">
                    <TextField
                      id="profile-name"
                      label="Full Name"
                      value={profile.fullName}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                    />

                    <TextField
                      id="profile-nric"
                      label="NRIC / FIN"
                      value={profile.nricMasked}
                      disabled
                      supportingText="Verified at clinic registration"
                    />

                    <TextField
                      id="profile-phone"
                      label="Registered Mobile Number"
                      value={profile.phone}
                      disabled
                      supportingText="Used for SMS OTP login and appointment reminders"
                    />

                    <TextField
                      id="profile-email"
                      type="email"
                      label="Email Address"
                      value={profile.email}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, email: e.target.value }))
                      }
                    />
                  </div>

                  <TextField
                    id="profile-emergency"
                    label="Emergency Contact"
                    value={profile.emergencyContact}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        emergencyContact: e.target.value,
                      }))
                    }
                  />

                  <TextField
                    id="profile-preferences"
                    label="Treatment & Herbal Preferences"
                    value={profile.preferences}
                    onChange={(e) =>
                      setProfile((prev) => ({ ...prev, preferences: e.target.value }))
                    }
                  />

                  {profileSaved && (
                    <p className="label-md dash-card__notice" role="status">
                      Your profile preferences have been updated.
                    </p>
                  )}

                  <div className="profile-form__footer">
                    <p className="body-sm dash-card__copy--muted">
                      Changed your mobile number? Contact clinic reception at{' '}
                      <strong>{CLINIC_PHONE}</strong>.
                    </p>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      icon={<i className="fa-solid fa-check" aria-hidden="true" />}
                    >
                      Save Changes
                    </Button>
                  </div>
                </form>
              </section>
            </>
          )}
        </div>
      </main>

      {/* Book / Reschedule Appointment Dialog */}
      <Dialog
        open={bookingDialogOpen}
        onClose={() => !savingBooking && setBookingDialogOpen(false)}
        closeOnBackdropClick={false}
        icon={<i className="fa-solid fa-calendar-check" aria-hidden="true" />}
        title={editingAppointmentDbId ? 'Reschedule Appointment' : 'Book TCM Appointment'}
        supportingText="Choose a treatment, date, and available timing. An available TCM physician will be assigned automatically."
        cancelLabel="Cancel"
        confirmLabel={
          savingBooking
            ? 'Saving...'
            : editingAppointmentDbId
              ? 'Save Changes'
              : 'Confirm Booking'
        }
        confirmIcon={<i className="fa-solid fa-check" aria-hidden="true" />}
        onConfirm={handleConfirmBooking}
        loading={savingBooking}
      >
        <div className="booking-form">
          <div className="booking-group">
            <span className="booking-group__label label-md">TCM Service</span>
            <div className="option-pills">
              {SERVICES.map((srv) => (
                <Button
                  key={srv}
                  size="xs"
                  variant={selectedService === srv ? 'primary' : 'outline'}
                  onClick={() => setSelectedService(srv)}
                >
                  {srv}
                </Button>
              ))}
            </div>
          </div>

          <TextField
            id="booking-date"
            type="date"
            label="Appointment Date"
            min={getLocalToday()}
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
          />

          {/* Rule 2: Show ONLY available timings from Supabase */}
          <div className="booking-group">
            <span className="booking-group__label label-md">Available Timings</span>
            {loadingSlots ? (
              <p className="body-sm">Checking available timings...</p>
            ) : availableSlots.length === 0 ? (
              <p className="body-sm booking-form__error">
                No available timings on this date. Please choose another date.
              </p>
            ) : (
              <div className="option-pills">
                {availableSlots.map((slot) => {
                  const isSelected = selectedSlot?.start_time === slot.start_time;
                  return (
                    <Button
                      key={slot.start_time}
                      size="xs"
                      variant={isSelected ? 'primary' : 'outline'}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {formatTimeLabel(slot.start_time)}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <TextField
            id="booking-notes"
            label="Symptoms or Notes (Optional)"
            value={bookingNotes}
            onChange={(e) => setBookingNotes(e.target.value)}
            supportingText="e.g., neck stiffness, insomnia, or granule preference"
          />

          {bookingError && (
            <p className="body-sm booking-form__error" role="alert">
              {bookingError}
            </p>
          )}
        </div>
      </Dialog>

      {/* Cancel Appointment Dialog */}
      <Dialog
        open={Boolean(appointmentToCancel)}
        onClose={() => !cancelling && setAppointmentToCancel(null)}
        icon={<i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />}
        title="Cancel Appointment?"
        supportingText={
          appointmentToCancel
            ? `Cancel ${appointmentToCancel.service} on ${formatDisplayDate(
                appointmentToCancel.date
              )} at ${appointmentToCancel.time}?`
            : ''
        }
        cancelLabel="Keep Appointment"
        confirmLabel={cancelling ? 'Cancelling...' : 'Yes, Cancel'}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
      />

      {/* Herbal Refill Dialog */}
      <Dialog
        open={refillDialogOpen}
        onClose={() => setRefillDialogOpen(false)}
        icon={<i className="fa-solid fa-mortar-pestle" aria-hidden="true" />}
        title="Request Herbal Refill"
        supportingText={`Request a 14-sachet refill of ${prescription.formula} (${prescription.chineseName}) for clinic pickup?`}
        cancelLabel="Cancel"
        confirmLabel="Send Request"
        confirmIcon={<i className="fa-solid fa-check" aria-hidden="true" />}
        onConfirm={handleConfirmRefill}
      />
    </div>
  );
}