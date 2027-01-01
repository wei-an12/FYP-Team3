import { useState } from "react";
import Button from "./Button";
import Dialog from "./Dialog";
import TextField from "./TextField";
import "./QueueActionButtons.css";

export default function QueueActionButtons({
  patientName,
  queueNumber,
  status = "Scheduled",
  onFollowUp,
  onCheckIn,
}) {
  const [confirmCheckInOpen, setConfirmCheckInOpen] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [callNote, setCallNote] = useState("");

  const isCheckedIn =
    status === "Checked In" ||
    status === "In Consultation" ||
    status === "Completed";

  return (
    <div className="queue-actions">
      <Button
        size="xs"
        variant="outline"
        className="queue-actions__btn queue-actions__btn--followup"
        icon={<i className="fa-solid fa-phone" aria-hidden="true" />}
        onClick={() => setFollowUpOpen(true)}
      >
        Follow Up
      </Button>

      <Button
        size="xs"
        variant="primary"
        className="queue-actions__btn queue-actions__btn--checkin"
        icon={<i className="fa-solid fa-user-check" aria-hidden="true" />}
        disabled={isCheckedIn}
        onClick={() => setConfirmCheckInOpen(true)}
      >
        {isCheckedIn ? "Checked In" : "Check In"}
      </Button>

      <Dialog
        open={followUpOpen}
        onClose={() => setFollowUpOpen(false)}
        title={`Follow Up — ${patientName}`}
        supportingText={`Queue ${queueNumber}: Log a quick note after calling the patient.`}
        cancelLabel="Cancel"
        confirmLabel="Save Note"
        confirmVariant="primary"
        onConfirm={() => {
          onFollowUp?.({ queueNumber, patientName, note: callNote.trim() });
          setCallNote("");
          setFollowUpOpen(false);
        }}
      >
        <TextField
          label="Call / follow-up note"
          value={callNote}
          onChange={(e) => setCallNote(e.target.value)}
          supportingText="Optional (e.g., Confirmed 4:00 PM slot)"
        />
      </Dialog>

      <Dialog
        open={confirmCheckInOpen}
        onClose={() => setConfirmCheckInOpen(false)}
        icon={<i className="fa-solid fa-clipboard-check" aria-hidden="true" />}
        title="Check In Patient"
        supportingText={`Mark ${patientName} (${queueNumber}) as Checked In for today's queue?`}
        cancelLabel="Cancel"
        confirmLabel="Check In"
        confirmVariant="primary"
        onConfirm={() => {
          onCheckIn?.({ queueNumber, patientName });
          setConfirmCheckInOpen(false);
        }}
      />
    </div>
  );
}
