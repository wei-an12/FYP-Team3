export const STAFF_ROLE_DASHBOARDS = {
  admin: '/admin/dashboard',
  receptionist: '/receptionist/dashboard',
  physician: '/physician/dashboard',
};

export function normalizeStaffRole(rawRole) {
  if (!rawRole) return '';
  return String(rawRole).trim().toLowerCase();
}

export function getDashboardByRole(rawRole) {
  const normalized = normalizeStaffRole(rawRole);
  return STAFF_ROLE_DASHBOARDS[normalized] || '';
}