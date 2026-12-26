import Button from './Button';
import { formatTimeLabel } from '../lib/bookingService';
import './ActiveAppointmentCard.css';

export default function ActiveAppointmentCard({
  appointment,
  title = 'Active Appointment Found',
  description = 'You can only have 1 active appointment at a time. Please complete or cancel your existing appointment before booking another.',
  successMsg = '',
  backTo = '/dashboard',
}) {
  if (!appointment) return null;

  return (
    <div className="active-appt-card">
      <h2 className="active-appt-title headline-sm">{title}</h2>
      {description && <p className="active-appt-desc body-md">{description}</p>}

      <div className="active-appt-details body-md">
        {appointment.appointment_no && (
          <p>
            <strong>Appointment No:</strong> {appointment.appointment_no}
          </p>
        )}
        <p>
          <strong>Date:</strong> {appointment.date}
        </p>
        <p>
          <strong>Time:</strong> {formatTimeLabel(appointment.start_time)} –{' '}
          {formatTimeLabel(appointment.end_time)}
        </p>
        {appointment.staff_profile?.full_name && (
          <p>
            <strong>Assigned Doctor:</strong> {appointment.staff_profile.full_name}
          </p>
        )}
        <p>
          <strong>Status:</strong> {appointment.status}
        </p>
      </div>

      {successMsg && <p className="active-appt-success label-lg">{successMsg}</p>}

      {backTo && (
        <div className="active-appt-actions">
          <Button to={backTo} variant="primary" size="sm">
            Back to Dashboard
          </Button>
        </div>
      )}
    </div>
  );
}
