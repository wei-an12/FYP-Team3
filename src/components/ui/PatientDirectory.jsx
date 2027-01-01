import { useState, useMemo } from 'react';
import Button from './Button';
import PatientSearchBox from './PatientSearchBox';
import PatientProfileModal from '../patient/PatientProfileModal';
import './PatientDirectory.css';

export default function PatientDirectory({ patients = [], onUpdatePatient }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'thisWeek' | 'firstVisit'
  const [selectedPatient, setSelectedPatient] = useState(null);

  const counts = useMemo(() => {
    const all = patients.length;
    const thisWeek = patients.filter((p) => p.visitedThisWeek).length;
    const firstVisit = patients.filter((p) => Number(p.visits) <= 1).length;
    return { all, thisWeek, firstVisit };
  }, [patients]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return patients.filter((p) => {
      if (activeTab === 'thisWeek' && !p.visitedThisWeek) return false;
      if (activeTab === 'firstVisit' && Number(p.visits) > 1) return false;

      if (!q) return true;
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.nric || '').toLowerCase().includes(q) ||
        String(p.phone || '').toLowerCase().includes(q)
      );
    });
  }, [patients, searchQuery, activeTab]);

  const handleOpenPatient = (patient) => {
    setSelectedPatient(patient);
  };

  const handleCloseModal = () => {
    setSelectedPatient(null);
  };

  return (
    <div className="pd-card">
      {/* Header + Search */}
      <div className="pd-header">
        <div className="pd-header__text">
          <h2 className="pd-title">Patient Directory</h2>
          <p className="pd-subtitle">
            Click &quot;View / Edit&quot; for patient details or to update contact number
          </p>
        </div>

        <div className="pd-search">
          <PatientSearchBox
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search patient by name, number, or NRIC"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="pd-tabs" role="tablist" aria-label="Filter patients">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          className={`pd-tab ${activeTab === 'all' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Patients ({counts.all})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'thisWeek'}
          className={`pd-tab ${activeTab === 'thisWeek' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('thisWeek')}
        >
          Visited This Week ({counts.thisWeek})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'firstVisit'}
          className={`pd-tab ${activeTab === 'firstVisit' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('firstVisit')}
        >
          First-Visit ({counts.firstVisit})
        </button>
      </div>

      {/* Table */}
      <div className="pd-table-wrap">
        <table className="pd-table">
          <thead>
            <tr>
              <th>Nric</th>
              <th>Name</th>
              <th>Phone</th>
              <th>Allergies</th>
              <th>Last Visit</th>
              <th>Visits</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPatients.length === 0 ? (
              <tr>
                <td colSpan={7} className="pd-empty">
                  No patients found.
                </td>
              </tr>
            ) : (
              filteredPatients.map((patient) => (
                <tr key={patient.id} className="pd-row">
                  <td>{patient.nric}</td>
                  <td>
                    <div className="pd-name">{patient.name}</div>
                    <div className="pd-meta">
                      {patient.gender}
                      {patient.birthYear ? ` • Born ${patient.birthYear}` : ''}
                    </div>
                  </td>
                  <td>{patient.phone}</td>
                  <td>{patient.allergies || '-'}</td>
                  <td>
                    <div className="pd-visit-date">{patient.lastVisitDate}</div>
                    <div className="pd-meta">{patient.lastVisitDoctor}</div>
                  </td>
                  <td>
                    <span className="pd-visits-badge">
                      {patient.visits} {Number(patient.visits) === 1 ? 'visit' : 'visits'}
                    </span>
                  </td>
                  <td>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenPatient(patient)}
                    >
                      View / Edit
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Only opens when View / Edit is clicked */}
      {selectedPatient && (
        <PatientProfileModal
          patient={selectedPatient}
          onClose={handleCloseModal}
          onSave={(updated) => {
            onUpdatePatient?.(updated);
            handleCloseModal();
          }}
        />
      )}
    </div>
  );
}
