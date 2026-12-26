import { supabase } from '../lib/supabaseClient';

export async function fetchActiveServices() {
  const { data, error } = await supabase
    .from('service')
    .select('id, name, tag, description, duration_minutes, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) {
    throw new Error('Could not load clinic services.');
  }

  return (data || []).map((row) => ({
    id: row.id,
    name: row.name,
    tag: row.tag,
    description: row.description,
    durationMinutes: row.duration_minutes,
    duration: `${row.duration_minutes} mins`,
  }));
}