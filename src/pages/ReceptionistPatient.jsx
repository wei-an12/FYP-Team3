import { useState } from 'react';
import Sidebar from '../components/Sidebar';
import Button from '../components/Button';
import KpiCard from '../components/KpiCard';
import PatientDirectory from '../components/PatientDirectory';
import NewPatientModal from '../components/NewPatientModal';
import './ReceptionistPatient.css';

const RECEPTIONIST_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'fa-solid fa-table-cells-large',
  },
  {
    id: 'appointments',
    label: 'Appointments',
    icon: 'fa-solid fa-calendar-check',
  },
  {
    id: 'patients',
    label: 'Patients',
    icon: 'fa-solid fa-user-injured',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'fa-solid fa-gear',
  },
];

const INITIAL_PATIENTS = [
  {
    id: 'p-1',
    nric: 'T02**111A',
    name: 'TAN WEI MING',
    gender: 'Male',
    birthYear: 2002,
    phone: '+65 9999 9999',
    allergies: '-',
    lastVisitDate: 'Nov 11, 2026',
    lastVisitDoctor: 'Dr. Yong',
    visits: 6,
    visitedThisWeek: true,
  },
  {
    id: 'p-2',
    nric: 'T02**111A',
    name: 'TAN WEI MING',
    gender: 'Male',
    birthYear: 2002,
    phone: '+65 9999 9999',
    allergies: '-',
    lastVisitDate: 'Nov 11, 2026',
    lastVisitDoctor: 'Dr. Yong',
    visits: 6,
    visitedThisWeek: true,
  },
  {
    id: 'p-3',
    nric: 'T02**111A',
    name: 'TAN WEI MING',
    gender: 'Male',
    birthYear: 2002,
    phone: '+65 9999 9999',
    allergies: '-',
    lastVisitDate: 'Nov 11, 2026',
    lastVisitDoctor: 'Dr. Yong',
    visits: 6,
    visitedThisWeek: true,
  },
];

export default function ReceptionistPatient({
  activePage = 'patients',
  onNavigate,
  onLogout,
}) {
  const [patients, setPatients] = useState(INITIAL_PATIENTS);
  const [isNewPatientOpen, setIsNewPatientOpen] = useState(false);

  const handleOpenNewPatient = () => {
    setIsNewPatientOpen(true);
  };

  const handleCloseNewPatient = () => {
    setIsNewPatientOpen(false);
  };

  const handleCreatePatient = (newPatientData) => {
    const parts = String(newPatientData.dob || '').split('/');
    const birthYear = parts.length === 3 ? Number(parts[2]) || '' : '';

    const created = {
      id: `p-${Date.now()}`,
      nric: newPatientData.nric,
      name: String(newPatientData.fullName || '').toUpperCase(),
      gender: newPatientData.gender,
      birthYear,
      phone: newPatientData.mobile,
      allergies: newPatientData.allergies || '-',
      lastVisitDate: 'New',
      lastVisitDoctor: '-',
      visits: 0,
      visitedThisWeek: true,
    };

    setPatients((prev) => [created, ...prev]);
  };

  const registeredCount = 20 + (patients.length - INITIAL_PATIENTS.length);
  const visitedThisWeekCount = patients.filter((p) => p.visitedThisWeek).length;

  return (
    <div className="receptionist-layout">
      <Sidebar
        activePage={activePage}
        items={RECEPTIONIST_NAV_ITEMS}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="receptionist-main">
        <header className="receptionist-header receptionist-patients-header">
          <div>
            <h1 className="headline-lg receptionist-header__title">Patients</h1>
            <p className="body-md receptionist-header__subtitle">
              Search registered patient profiles, update contact details, and review allergies notes
            </p>
          </div>

          <div className="receptionist-new-patient">
            <Button
              variant="primary"
              size="sm"
              icon={<i className="fa-solid fa-user-plus" aria-hidden="true" />}
              onClick={handleOpenNewPatient}
            >
              New Patient
            </Button>
          </div>
        </header>

        <section className="receptionist-patients-kpis" aria-label="Patient Summary">
          <KpiCard
            label="Registered Patients"
            value={registeredCount}
            tone="primary"
            icon={<i className="fa-solid fa-user-injured" aria-hidden="true" />}
          />
          <KpiCard
            label="Visited This Week"
            value={visitedThisWeekCount}
            tone="primary"
            icon={<i className="fa-solid fa-user-clock" aria-hidden="true" />}
          />
          <KpiCard
            label="Profile In-Complete"
            value={1}
            tone="warning"
            icon={<i className="fa-solid fa-id-card" aria-hidden="true" />}
          />
        </section>

        <section className="receptionist-directory-section">
          <PatientDirectory patients={patients} />
        </section>
      </main>

      {isNewPatientOpen && (
        <NewPatientModal
          onClose={handleCloseNewPatient}
          onCreate={handleCreatePatient}
        />
      )}
    </div>
  );
}
