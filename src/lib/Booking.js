import { supabase } from './supabaseClient';

// Returns today's date (YYYY-MM-DD) in local clinic time
export function getLocalToday() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split('T')[0];
}

// Converts database time ("10:00:00") -> "10:00 AM"
export function formatTimeLabel(timeStr) {
  if (!timeStr) return '';
  const [hourStr, minuteStr] = timeStr.split(':');
  let hour = Number(hourStr);
  const meridiem = hour >= 12 ? 'PM' : 'AM';
  if (hour > 12) hour -= 12;
  if (hour === 0) hour = 12;
  return `${String(hour).padStart(2, '0')}:${minuteStr} ${meridiem}`;
}

// Hides slots on today's date whose start time has already passed
function isSlotInPast(dateStr, startTimeStr) {
  if (dateStr !== getLocalToday()) return false;
  const [hours, minutes] = startTimeStr.split(':').map(Number);
  const slotDate = new Date();
  slotDate.setHours(hours, minutes, 0, 0);
  return slotDate <= new Date();
}

// Finds the logged-in patient's user_account row + patient_profile row
export async function fetchLoggedInPatient() {
  let accountId = null;

  // 1. Check localStorage (set by your custom login page)
  try {
    const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
    if (storedUser?.id) accountId = Number(storedUser.id);
  } catch {
    // Ignore parse error
  }

  if (!accountId) {
    const rawId = localStorage.getItem('patient_id') || localStorage.getItem('user_id');
    if (rawId) accountId = Number(rawId);
  }

  let accountQuery = supabase.from('user_account').select('id, phone_no, status');

  if (accountId) {
    accountQuery = accountQuery.eq('id', accountId);
  } else {
    // 2. Fallback: match by phone number from Supabase Auth session
    const { data: authData } = await supabase.auth.getUser();
    const cleanPhone = (authData?.user?.phone || '').replace(/\D/g, '');
    if (!cleanPhone) {
      throw new Error('Not logged in. Please log in to access your patient dashboard.');
    }
    accountQuery = accountQuery.eq('phone_no', Number(cleanPhone));
  }

  const { data: account, error: accountError } = await accountQuery.single();
  if (accountError || !account) {
    throw new Error('Unable to load your user account.');
  }

  // Load matching patient_profile (shares same int8 id as user_account)
  const { data: patientProfile } = await supabase
    .from('patient_profile')
    .select('id, full_name, nric, address')
    .eq('id', account.id)
    .maybeSingle();

  return {
    account,
    patientProfile,
    isBlacklisted: (account.status || '').toUpperCase() === 'BLACKLISTED',
  };
}

// Loads all appointments for this patient and maps them to your dashboard card format
export async function fetchPatientAppointments(patientId) {
  const { data, error } = await supabase
    .from('appointment')
    .select(`
      id,
      appointment_no,
      date,
      start_time,
      end_time,
      status,
      patient_remarks,
      staff_profile ( full_name )
    `)
    .eq('patient_id', patientId)
    .order('date', { ascending: false })
    .order('start_time', { ascending: false });

  if (error) throw new Error('Could not load your appointments.');

  return (data || []).map((row) => {
    const rawRemarks = row.patient_remarks || '';
    const serviceMatch = rawRemarks.match(/^\[(.*?)\]\s*(.*)$/);
    const normalizedStatus =
      row.status.charAt(0).toUpperCase() + row.status.slice(1).toLowerCase();

    return {
      dbId: row.id,
      id: row.appointment_no || `APT-${row.id}`,
      date: row.date,
      startTime: row.start_time,
      endTime: row.end_time,
      time: formatTimeLabel(row.start_time),
      physician: row.staff_profile?.full_name || 'Assigned TCM Physician',
      service: serviceMatch ? serviceMatch[1] : 'TCM Pulse & Body Consultation',
      notes: serviceMatch ? serviceMatch[2] : rawRemarks,
      status: normalizedStatus === 'Booked' ? 'Confirmed' : normalizedStatus,
    };
  });
}

// Rule 2: Fetches ONLY available timings for the chosen date (unavailable ones are not returned)
export async function fetchAvailableTimings(dateValue) {
  if (!dateValue) return [];

  const { data, error } = await supabase.rpc('get_available_timings', {
    p_date: dateValue,
  });

  if (error) throw new Error('Unable to fetch available timings for this date.');

  return (data || []).filter((slot) => !isSlotInPast(dateValue, slot.start_time));
}

// Rule 1 & Rule 3: Creates a new booking in Supabase
export async function submitNewBooking({ patientId, date, slot, service, notes }) {
  const combinedRemarks = notes.trim() ? `[${service}] ${notes.trim()}` : `[${service}]`;

  const { data, error } = await supabase.rpc('book_appointment', {
    p_patient_id: patientId,
    p_date: date,
    p_start_time: slot.start_time,
    p_end_time: slot.end_time,
    p_patient_remarks: combinedRemarks,
  });

  if (error) throw new Error(error.message);
  return data;
}

// Reschedules the patient's existing active appointment in Supabase
export async function submitRescheduleBooking({
  appointmentDbId,
  patientId,
  date,
  slot,
  service,
  notes,
}) {
  const combinedRemarks = notes.trim() ? `[${service}] ${notes.trim()}` : `[${service}]`;

  const { error } = await supabase.rpc('reschedule_appointment', {
    p_appointment_id: appointmentDbId,
    p_patient_id: patientId,
    p_date: date,
    p_start_time: slot.start_time,
    p_end_time: slot.end_time,
    p_patient_remarks: combinedRemarks,
  });

  if (error) throw new Error(error.message);
}

// Cancels an active appointment in Supabase
export async function cancelAppointmentInSupabase(appointmentDbId, patientId) {
  const { error } = await supabase
    .from('appointment')
    .update({ status: 'CANCELLED', updated_at: new Date().toISOString() })
    .eq('id', appointmentDbId)
    .eq('patient_id', patientId);

  if (error) throw new Error('Failed to cancel appointment.');
}