import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Button from '../components/Button';
import AppointmentDirectory from '../components/AppointmentDirectory';
import WipModal from '../components/WipModal';
import './ReceptionistAppointment.css';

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

const INITIAL_APPOINTMENTS = [
  {
    id: '1',
    date: '2026-11-12',
    bookingId: 'B20261112-001',
    time: '09:30 AM',
    patientName: 'Lim Mei Ling',
    phone: '+65 9999 9999',
    physician: 'Dr. Yong',
    treatment: 'Consultation',
    source: 'Walk-in',
    status: 'completed',
    actionType: 'none',
  },
  {
    id: '2',
    date: '2026-11-12',
    bookingId: 'B20261112-002',
    time: '10:30 AM',
    patientName: 'Lim Mei Ling',
    phone: '+65 9999 9999',
    physician: 'Dr. Yong',
    treatment: 'Consultation',
    source: 'Online',
    status: 'in_consultation',
    badge: 'first_visit',
    actionType: 'none',
  },
  {
    id: '3',
    date: '2026-11-12',
    bookingId: 'B20261112-003',
    time: '11:30 AM',
    patientName: 'Lim Mei Ling',
    phone: '+65 9999 9999',
    physician: 'Dr. Yong',
    treatment: 'Consultation',
    source: 'Phone',
    status: 'scheduled',
    actionType: 'manage',
  },
  {
    id: '4',
    date: '2026-11-12',
    bookingId: 'B20261112-004',
    time: '04:30 PM',
    patientName: 'Lim Mei Ling',
    phone: '+65 9999 9999',
    physician: 'Dr. Yong',
    treatment: 'Consultation',
    source: 'Walk-in',
    status: 'scheduled',
    badge: 'cancel_req',
    actionType: 'follow_up',
  },
];

export default function ReceptionistAppointment({
  activePage = 'appointments',
  onNavigate,
  onLogout,
}) {
  const [appointments, setAppointments] = useState(INITIAL_APPOINTMENTS);
  const [selectedDate, setSelectedDate] = useState('2026-11-12');
  const [showNewAppointmentWip, setShowNewAppointmentWip] = useState(false);

  const handleUpdateAppointment = (updatedAppt) => {
    setAppointments((prev) =>
      prev.map((item) => {
        const sameId =
          (updatedAppt.id && item.id === updatedAppt.id) ||
          (updatedAppt.bookingId && item.bookingId === updatedAppt.bookingId);
        return sameId ? { ...item, ...updatedAppt } : item;
      })
    );
  };

  return (
    <div className="receptionist-layout">
      <Sidebar
        activePage={activePage}
        items={RECEPTIONIST_NAV_ITEMS}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="receptionist-main">
        <header className="receptionist-header receptionist-appointments-header">
          <div>
            <h1 className="headline-lg receptionist-header__title">
              Appointments
            </h1>
            <p className="body-md receptionist-header__subtitle">
              View, book, reschedule, and manage clinic appointments
            </p>
          </div>

          <div className="receptionist-new-appointment">
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={<CalendarPlus size={16} aria-hidden="true" />}
              onClick={() => setShowNewAppointmentWip(true)}
            >
              New Appointment
            </Button>
          </div>
        </header>

        <section className="receptionist-directory-section">
          <AppointmentDirectory
            appointments={appointments}
            selectedDate={selectedDate}
            todayDate="2026-11-12"
            onDateChange={setSelectedDate}
            onUpdateAppointment={handleUpdateAppointment}
          />
        </section>
      </main>

      {showNewAppointmentWip && (
        <WipModal
          requireConfirm={false}
          onClose={() => setShowNewAppointmentWip(false)}
        />
      )}
    </div>
  );
}
