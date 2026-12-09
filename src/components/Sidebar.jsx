import { useState } from 'react';
import clinicLogo from '../assets/logo-vertical.svg';
import './Sidebar.css';

const DEFAULT_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'fa-solid fa-table-cells-large',
  },
  {
    id: 'medical-history',
    label: 'Medical History',
    icon: 'fa-solid fa-file-medical',
  },
  {
    id: 'profile',
    label: 'My Profile',
    icon: 'fa-solid fa-circle-user',
  },
];

export default function Sidebar({
  activePage = 'dashboard',
  onNavigate,
  onLogout,
  items = DEFAULT_NAV_ITEMS,
  defaultCollapsed = false,
}) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  return (
    <aside
      className={`sidebar ${isCollapsed ? 'sidebar--collapsed' : 'sidebar--expanded'}`}
      aria-label="Sidebar navigation"
    >
      {/* Top Section: Clinic Logo (Click to collapse/expand) */}
      <div className="sidebar__header">
        <button
          type="button"
          className="sidebar__brand"
          onClick={() => setIsCollapsed((prev) => !prev)}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <img
            src={clinicLogo}
            alt="TCM Clinic"
            className="sidebar__logo"
          />
        </button>
      </div>

      {/* Middle Section: Navigation Pills */}
      <nav className="sidebar__nav" aria-label="Portal sections">
        {items.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate?.(item.id)}
              aria-current={isActive ? 'page' : undefined}
              title={isCollapsed ? item.label : undefined}
              className={`sidebar__item label-lg ${
                isActive ? 'sidebar__item--active' : ''
              }`}
            >
              <span className="sidebar__icon" aria-hidden="true">
                <i className={item.icon} />
              </span>
              {!isCollapsed && (
                <span className="sidebar__label">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Section: Log Out */}
      <div className="sidebar__footer">
        <button
          type="button"
          onClick={onLogout}
          title={isCollapsed ? 'Log Out' : undefined}
          aria-label="Log Out"
          className="sidebar__logout label-lg"
        >
          <span className="sidebar__icon" aria-hidden="true">
            <i className="fa-solid fa-right-from-bracket" />
          </span>
          {!isCollapsed && <span>Log Out</span>}
        </button>
      </div>
    </aside>
  );
}