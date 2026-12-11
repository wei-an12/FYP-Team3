import { useEffect, useState, useCallback } from 'react';
import Button from '../components/Button';
import Dialog from '../components/Dialog';
import BlacklistedNotice from '../components/BlacklistedNotice';
import ActiveAppointmentCard from '../components/ActiveAppointmentCard';
import {
  resolvePatientId,
  getLocalToday,
  formatTimeLabel,
  checkPatientEligibility,
  getAvailableSlotsForDate,
  createBooking,
} from '../lib/bookingService';
import './BookAppointment.css';

export default function BookAppointment({ patientId: propPatientId }) {
  const patientId = resolvePatientId(propPatientId);

  const [loading, setLoading] = useState(true);
  const [isBlacklisted, setIsBlacklisted] = useState(false);
  const [existingAppointment, setExistingAppointment] = useState(null);

  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [patientRemarks, setPatientRemarks] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Step 1: Check blacklist status & existing appointment when page loads
  const loadEligibility = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const result = await checkPatientEligibility(patientId);
      setIsBlacklisted(result.isBlacklisted);
      setExistingAppointment(result.existingAppointment);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadEligibility();
  }, [loadEligibility]);

  // Step 2: Load ONLY available timings whenever a date is chosen
  const handleDateChange = async (dateValue) => {
    setSelectedDate(dateValue);
    setSelectedSlot(null);
    setErrorMsg('');
    setSuccessMsg('');

    if (!dateValue) {
      setAvailableSlots([]);
      return;
    }

    setLoadingSlots(true);
    try {
      const slots = await getAvailableSlotsForDate(dateValue);
      setAvailableSlots(slots);
    } catch (err) {
      setErrorMsg(err.message);
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  // Step 3A: Open confirmation dialog when form is submitted
  const handleOpenConfirm = (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) return;
    setErrorMsg('');
    setConfirmOpen(true);
  };

  // Step 3B: Send booking to Supabase when user clicks Confirm inside Dialog
  const handleConfirmBooking = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const result = await createBooking({
        patientId,
        date: selectedDate,
        slot: selectedSlot,
        remarks: patientRemarks,
      });
      setConfirmOpen(false);
      setSuccessMsg(`Appointment booked! Reference No: ${result?.appointment_no || ''}`);
      await loadEligibility();
    } catch (err) {
      setConfirmOpen(false);
      setErrorMsg(err.message);
      await loadEligibility();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="booking-loading body-md">Checking appointment eligibility...</div>;
  }

  if (isBlacklisted) {
    return <BlacklistedNotice />;
  }

  if (existingAppointment) {
    return (
      <ActiveAppointmentCard
        appointment={existingAppointment}
        successMsg={successMsg}
      />
    );
  }

  return (
    <div className="booking-container">
      <h1 className="booking-heading headline-sm">Book TCM Appointment</h1>

      {errorMsg && <div className="booking-error body-md">{errorMsg}</div>}

      <form onSubmit={handleOpenConfirm} className="booking-form">
        {/* Step 2A: Date Picker */}
        <div className="form-group">
          <label className="form-label label-lg">Select Appointment Date</label>
          <input
            type="date"
            min={getLocalToday()}
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="form-input body-md"
            required
          />
        </div>

        {/* Step 2B: Available Timings using your Button component */}
        {selectedDate && (
          <div className="form-group">
            <label className="form-label label-lg">Available Timings</label>

            {loadingSlots ? (
              <p className="slots-info body-md">Loading available timings...</p>
            ) : availableSlots.length === 0 ? (
              <p className="slots-empty body-md">
                No available timings on this date. Please choose another date.
              </p>
            ) : (
              <div className="slots-grid">
                {availableSlots.map((slot) => {
                  const isSelected = selectedSlot?.start_time === slot.start_time;
                  return (
                    <Button
                      key={slot.start_time}
                      type="button"
                      size="sm"
                      variant={isSelected ? 'primary' : 'outline'}
                      onClick={() => setSelectedSlot(slot)}
                      className="booking-slot-btn"
                    >
                      {formatTimeLabel(slot.start_time)} – {formatTimeLabel(slot.end_time)}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Optional Remarks */}
        <div className="form-group">
          <label className="form-label label-lg">Symptoms / Remarks (Optional)</label>
          <textarea
            rows={3}
            value={patientRemarks}
            onChange={(e) => setPatientRemarks(e.target.value)}
            placeholder="Describe your symptoms or consultation needs..."
            className="form-textarea body-md"
          />
        </div>

        {/* Step 3: Submit Button */}
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={submitting || !selectedDate || !selectedSlot}
          className="booking-submit-btn"
        >
          Book Appointment
        </Button>
      </form>

      {/* Confirmation Dialog before submitting to Supabase */}
      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Appointment"
        supportingText="Please review your booking details before confirming:"
        cancelLabel="Edit"
        confirmLabel="Confirm Booking"
        onConfirm={handleConfirmBooking}
        loading={submitting}
      >
        {selectedSlot && (
          <div className="confirm-summary body-md">
            <p>
              <strong>Date:</strong> {selectedDate}
            </p>
            <p>
              <strong>Time:</strong> {formatTimeLabel(selectedSlot.start_time)} –{' '}
              {formatTimeLabel(selectedSlot.end_time)}
            </p>
            <p>
              <strong>Doctor:</strong> Any Available Physician
            </p>
            {patientRemarks.trim() && (
              <p>
                <strong>Remarks:</strong> {patientRemarks.trim()}
              </p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
