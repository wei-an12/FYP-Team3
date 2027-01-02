import { supabase } from '../lib/supabaseClient';

const PATIENT_COLUMNS = [
  'id',
  'phone',
  'nric',
  'full_name',
  'date_of_birth',
  'gender',
  'address',
  'is_active',
  'created_at',
  'updated_at',
].join(', ');

function mapPatientRow(row) {
  return {
    id: row.id,
    phone: row.phone ?? '',
    nric: row.nric ?? '',
    fullName: row.full_name ?? '',
    dateOfBirth: row.date_of_birth ?? null,
    gender: row.gender ?? '',
    address: row.address ?? '',
    isActive: row.is_active !== false,
    createdAt: row.created_at ?? null,
    updatedAt: row.updated_at ?? null,
  };
}

export async function fetchAllPatients() {
  const { data, error } = await supabase
    .from('patient_profile')
    .select(PATIENT_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Could not load patient profiles.');
  }

  return (data ?? []).map(mapPatientRow);
}

export async function updatePatientActiveStatus(patientId, isActive) {
  const { data, error } = await supabase
    .from('patient_profile')
    .update({
      is_active: Boolean(isActive),
      updated_at: new Date().toISOString(),
    })
    .eq('id', patientId)
    .select(PATIENT_COLUMNS)
    .single();

  if (error) {
    throw new Error(
      error.message ||
        `Could not ${isActive ? 'unblock' : 'block'} patient account.`
    );
  }

  return mapPatientRow(data);
}