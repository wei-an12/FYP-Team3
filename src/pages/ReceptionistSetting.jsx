import Sidebar from '../components/Sidebar';
import Button from '../components/Button';
import './ReceptionistSetting.css';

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

export default function ReceptionistSetting({
  activePage = 'settings',
  onNavigate,
  onLogout,
}) {
  return (
    <div className="receptionist-layout">
      <Sidebar
        activePage={activePage}
        items={RECEPTIONIST_NAV_ITEMS}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="receptionist-main">
        <header className="receptionist-header">
          <h1 className="headline-lg receptionist-header__title">Settings</h1>
          <p className="body-md receptionist-header__subtitle">
            Receptionist preferences &amp; clinic front-desk details
          </p>
        </header>

        {/* Add actual settings content here later */}
      </main>
    </div>
  );
}
