import { useState } from 'react';
import Button from './Button';
import Dialog from './Dialog';
import './ConsultationRooms.css';

const STATUS_LABEL = {
  'in-session': 'In Session',
  available: 'Available',
};

export default function ConsultationRooms({
  rooms = [],
  isLive = true,
  onToggleStatus,
}) {
  const [selectedRoom, setSelectedRoom] = useState(null);

  const handleConfirmToggle = () => {
    if (!selectedRoom) return;
    const nextStatus =
      selectedRoom.status === 'in-session' ? 'available' : 'in-session';
    onToggleStatus?.(selectedRoom.id, nextStatus);
    setSelectedRoom(null);
  };

  return (
    <section className="rooms-card" aria-label="Consultation Rooms">
      <div className="rooms-card__header">
        <h2 className="title-md rooms-card__title">Consultation Rooms</h2>
        {isLive && (
          <span className="rooms-card__live label-lg">
            <span className="rooms-card__dot" aria-hidden="true" />
            Live
          </span>
        )}
      </div>

      <div className="rooms-card__list">
        {rooms.map((room) => {
          const statusText = STATUS_LABEL[room.status] || room.status;
          const nextStatusText =
            room.status === 'in-session' ? 'Available' : 'In Session';

          return (
            <div key={room.id} className="room-tile">
              <div className="room-tile__top">
                <div className="room-tile__info">
                  <div className="title-sm room-tile__doctor">{room.doctor}</div>
                  <div className="body-sm room-tile__meta">
                    {room.roomName} · {room.waitingCount} waiting
                  </div>
                </div>

                <span
                  className={`room-tile__badge room-tile__badge--${room.status} label-lg`}
                >
                  {statusText}
                </span>
              </div>

              {room.currentPatient && (
                <div className="room-tile__patient body-sm">
                  <i className="fa-solid fa-user" aria-hidden="true" />
                  <span>{room.currentPatient}</span>
                </div>
              )}

              <div className="room-tile__actions">
                <Button
                  size="xs"
                  variant="text"
                  onClick={() => setSelectedRoom(room)}
                >
                  Manage ({nextStatusText})
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog
        open={Boolean(selectedRoom)}
        onClose={() => setSelectedRoom(null)}
        title={selectedRoom ? `${selectedRoom.roomName} — ${selectedRoom.doctor}` : ''}
        supportingText={
          selectedRoom
            ? `Current status: ${STATUS_LABEL[selectedRoom.status] || selectedRoom.status}. ${
                selectedRoom.currentPatient
                  ? `Active patient: ${selectedRoom.currentPatient}.`
                  : 'No active patient.'
              }`
            : ''
        }
        cancelLabel="Close"
        confirmLabel={
          selectedRoom?.status === 'in-session'
            ? 'Mark Available'
            : 'Mark In Session'
        }
        confirmVariant="primary"
        onConfirm={handleConfirmToggle}
      />
    </section>
  );
}
