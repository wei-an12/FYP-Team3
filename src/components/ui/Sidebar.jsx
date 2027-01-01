import { useState } from 'react';
import verticalLogo from '../../assets/logo-vertical.svg';
import horizontalLogo from '../../assets/logo-horizontal.svg';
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
  collapsedLogo = verticalLogo,
  expandedLogo = horizontalLogo,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isExpanded = isHovered || isFocused;

  const handleBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsFocused(false);
    }
  };

  return (
    <div className="sidebar-shell">
      <aside
        className={`sidebar ${isExpanded ? 'sidebar--expanded' : 'sidebar--collapsed'}`}
        aria-label="Sidebar navigation"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
      >
        {/* Top Section: Icon when collapsed, full horizontal lockup when expanded */}
        <div className="sidebar__header">
          <img
            src={collapsedLogo}
            alt="TCM Clinic"
            aria-hidden={isExpanded}
            className="sidebar__logo sidebar__logo--collapsed"
          />
          <img
            src={expandedLogo}
            alt="TCM Clinic - Online Booking & Care"
            aria-hidden={!isExpanded}
            className="sidebar__logo sidebar__logo--expanded"
          />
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
                aria-label={item.label}
                className={`sidebar__item label-lg ${
                  isActive ? 'sidebar__item--active' : ''
                }`}
              >
                <span className="sidebar__icon" aria-hidden="true">
                  <i className={item.icon} />
                </span>
                <span className="sidebar__label" aria-hidden={!isExpanded}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Section: Log Out */}
        <div className="sidebar__footer">
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log Out"
            className="sidebar__logout label-lg"
          >
            <span className="sidebar__icon" aria-hidden="true">
              <i className="fa-solid fa-right-from-bracket" />
            </span>
            <span className="sidebar__logout-label" aria-hidden={!isExpanded}>
              Log Out
            </span>
          </button>
        </div>
      </aside>
    </div>
  );
}