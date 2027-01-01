export function formatPhoneNumber(phone) {
  const raw = String(phone ?? '').trim();
  if (!raw) return '—';

  const digits = raw.replace(/\D/g, '');

  // Format Number from "+6591234567" to "+65 9123 4567"
  if (digits.length === 10 && digits.startsWith('65')) {
    return `+65 ${digits.slice(2, 6)} ${digits.slice(6)}`;
  }

  // Return trimmed input unchanged if it doesn't match SG format
  return raw;
}