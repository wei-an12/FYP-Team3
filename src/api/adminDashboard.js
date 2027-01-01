import { supabase } from '../lib/supabaseClient';
import { normalizeStaffRole } from '../lib/staffRoutes';

const STAFF_TABLE = 'profiles';

export const WORKLOAD_BASELINE_MAX = 20;

export function formatLocalDateIso(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalTodayIso() {
  return formatLocalDateIso(new Date());
}

export function getMondayIndex(date) {
  // Convert JS getDay() (0=Sun..6=Sat) to Mon=0..Sun=6
  return (date.getDay() + 6) % 7;
}

export function getWeekBounds(referenceDate) {
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  start.setDate(start.getDate() - getMondayIndex(start));

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return {
    weekStart: formatLocalDateIso(start),
    weekEnd: formatLocalDateIso(end),
  };
}

export async function fetchCurrentAdminProfile() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error('Could not verify your session.');
  if (!user) return { user: null, profile: null };

  const { data: profile, error: profileError } = await supabase
    .from('staff_profile')
    .select('full_name, email, role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) throw new Error('Could not load your staff profile.');

  return { user, profile };
}

export async function fetchAdminDashboardSummary() {
  const todayIso = getLocalTodayIso();

  const [patientsRes, staffsRes, todayRes, cancelledRes] = await Promise.all([
    supabase
      .from('patient_profile')
      .select('id', { count: 'exact', head: true }),
    supabase
      .from('staff_profile')
      .select('id, full_name, role')
      .eq('is_active', true)
      .order('full_name', { ascending: true }),
    supabase
      .from('appointment')
      .select('id, staff_id')
      .eq('date', todayIso)
      .neq('status', 'CANCELLED'),
    supabase
      .from('appointment')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'CANCELLED'),
  ]);

  if (patientsRes.error) throw new Error('Could not load patient count.');
  if (staffsRes.error) throw new Error('Could not load active staff.');
  if (todayRes.error) throw new Error("Could not load today's appointments.");
  if (cancelledRes.error) {
    throw new Error('Could not load cancelled appointment count.');
  }

  const activeStaffs = staffsRes.data || [];
  const todayAppointments = todayRes.data || [];

  const countByStaffId = new Map();
  todayAppointments.forEach((row) => {
    if (!row.staff_id) return;
    countByStaffId.set(row.staff_id, (countByStaffId.get(row.staff_id) || 0) + 1);
  });

  const rawWorkload = activeStaffs
    .filter((s) => normalizeStaffRole(s.role) === 'physician')
    .map((doc) => ({
      id: doc.id,
      name: doc.full_name?.trim() || 'Physician',
      count: countByStaffId.get(doc.id) || 0,
    }));

  const maxWorkload = Math.max(
    WORKLOAD_BASELINE_MAX,
    ...rawWorkload.map((w) => w.count)
  );

  return {
    stats: {
      totalPatients: patientsRes.count ?? 0,
      totalStaffs: activeStaffs.length,
      todayAppointments: todayAppointments.length,
      cancelledAppointments: cancelledRes.count ?? 0,
    },
    docWorkload: rawWorkload.map((w) => ({ ...w, max: maxWorkload })),
  };
}

export async function fetchWeeklyAppointmentCounts(weekStart, weekEnd) {
  const { data, error } = await supabase
    .from('appointment')
    .select('date')
    .gte('date', weekStart)
    .lte('date', weekEnd)
    .neq('status', 'CANCELLED');

  if (error) throw new Error('Could not load weekly appointment overview.');

  const counts = [0, 0, 0, 0, 0, 0, 0];
  (data || []).forEach((row) => {
    if (!row.date) return;
    const d = new Date(`${row.date}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      counts[getMondayIndex(d)] += 1;
    }
  });

  return counts;
}

export async function createStaffAccount({ fullName, email, phone, role }) {
  const { data, error } = await supabase.functions.invoke('create-staff', {
    body: {
      full_name: fullName,
      email,
      phone,
      role,
    },
  });

  if (error) {
    let message = error.message || 'Could not create staff account.';
    if (error.context && typeof error.context.json === 'function') {
      try {
        const errBody = await error.context.json();
        if (errBody?.error) message = errBody.error;
      } catch {
        // Keep fallback message if response body is not JSON
      }
    }
    throw new Error(message);
  }

  return data;
}

export async function fetchAllStaff() {
  const { data, error } = await supabase
    .from('staff_profile')
    .select('id, staff_id, full_name, role, phone, email, is_active, created_at')
    .order('staff_id', { ascending: true });

  if (error) throw new Error('Could not load staff profiles.');

  return (data || []).map((row) => ({
    id: row.id,
    staffId: row.staff_id || '—',
    fullName: row.full_name?.trim() || 'Unnamed Staff',
    role: normalizeStaffRole(row.role) || 'physician',
    phone: row.phone || '',
    email: row.email || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  }));
}

export async function updateStaffActiveStatus(id, isActive) {
  const { data, error } = await supabase
    .from('staff_profile')
    .update({ is_active: isActive })
    .eq('id', id)
    .select('id, staff_id, full_name, role, is_active')
    .single();

  if (error) throw new Error('Could not update staff status.');
  return data;
}

export async function updateStaffProfile(
  id,
  { fullName, role, phone, isActive }
) {
  const trimmedName = fullName?.trim();
  const trimmedPhone = phone?.trim();
  const normalizedRole = normalizeStaffRole(role);

  if (!trimmedName) throw new Error('Full name is required.');
  if (!trimmedPhone) throw new Error('Phone number is required.');
  if (!['physician', 'receptionist', 'admin'].includes(normalizedRole)) {
    throw new Error('Invalid staff role.');
  }

  const { data, error } = await supabase
    .from('staff_profile')
    .update({
      full_name: trimmedName,
      role: normalizedRole,
      phone: trimmedPhone,
      is_active: Boolean(isActive),
    })
    .eq('id', id)
    .select('id, staff_id, full_name, role, phone, email, is_active, created_at')
    .single();

  if (error) throw new Error('Could not update staff profile.');

  return {
    id: data.id,
    staffId: data.staff_id || '—',
    fullName: data.full_name?.trim() || 'Unnamed Staff',
    role: normalizeStaffRole(data.role) || 'physician',
    phone: data.phone || '',
    email: data.email || '',
    isActive: Boolean(data.is_active),
    createdAt: data.created_at,
  };
}