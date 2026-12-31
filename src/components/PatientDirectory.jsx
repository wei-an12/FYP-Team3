import { useMemo, useState } from "react";
import Button from "./Button";
import PatientSearchBox from "./PatientSearchBox";
import PatientProfileModal from "./PatientProfileModal";
import "./PatientDirectory.css";

function toProfileData(patient) {
  const currentYear = new Date().getFullYear();
  const computedAge =
    patient.age ??
    (patient.birthYear ? `${currentYear - Number(patient.birthYear)} y.o` : "-");

  return {
    id: patient.id,
    code: patient.code ?? patient.queueNumber ?? patient.nric ?? "-",
    age: String(computedAge).includes("y.o") ? computedAge : `${computedAge} y.o`,
    name: patient.name ?? "-",
    mobile: patient.mobile ?? patient.phone ?? "",
    gender: patient.gender ?? "-",
    dob: patient.dob ?? (patient.birthYear ? String(patient.birthYear) : "-"),
    completedVisits: String(patient.completedVisits ?? patient.visits ?? 0),
    address: patient.address ?? "-",
    allergies: patient.allergies ?? "",
  };
}

// Default 7 columns — preserves exact current layout when `columns` prop is omitted
const DEFAULT_COLUMNS = [
  {
    key: "nric",
    header: "Nric",
    render: (patient) => patient.nric,
  },
  {
    key: "name",
    header: "Name",
    render: (patient) => (
      <>
        <div className="pd-name">{patient.name}</div>
        <div className="pd-meta">
          {patient.gender}
          {patient.birthYear ? ` • Born ${patient.birthYear}` : ""}
        </div>
      </>
    ),
  },
  {
    key: "phone",
    header: "Phone",
    render: (patient) => patient.phone || patient.mobile,
  },
  {
    key: "allergies",
    header: "Allergies",
    render: (patient) => patient.allergies || "-",
  },
  {
    key: "lastVisit",
    header: "Last Visit",
    render: (patient) => (
      <>
        <div className="pd-visit-date">{patient.lastVisitDate}</div>
        <div className="pd-meta">{patient.lastVisitDoctor}</div>
      </>
    ),
  },
  {
    key: "visits",
    header: "Visits",
    render: (patient) => (
      <span className="pd-visits-badge">
        {patient.visits} {Number(patient.visits) === 1 ? "visit" : "visits"}
      </span>
    ),
  },
  {
    key: "actions",
    header: "Actions",
    render: (patient, { onOpenPatient, actionLabel }) => (
      <Button
        type="button"
        variant="outlined"
        color="primary"
        size="sm"
        onClick={() => onOpenPatient(patient)}
      >
        {actionLabel}
      </Button>
    ),
  },
];

export default function PatientDirectory({
  patients = [],
  onUpdatePatient,
  title = "Patient Directory",
  subtitle = 'Click "View / Edit" for patient details or to update contact number',
  searchLabel = "Search patient by name, number, or NRIC",
  searchHelpTitle = "Search Tips",
  searchHelpText = "Search by patient name, NRIC, or phone number.",
  emptyText = "No patients found.",
  actionLabel = "View / Edit",
  tabs,
  columns = DEFAULT_COLUMNS,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState(tabs?.[0]?.key ?? "all");
  const [selectedPatient, setSelectedPatient] = useState(null);

  const computedTabs = useMemo(() => {
    if (tabs?.length) {
      return tabs.map((tab) => ({
        ...tab,
        count: patients.filter((p) => (tab.filter ? tab.filter(p) : true)).length,
      }));
    }

    return [
      {
        key: "all",
        label: "All Patients",
        count: patients.length,
        filter: () => true,
      },
      {
        key: "thisWeek",
        label: "Visited This Week",
        count: patients.filter((p) => p.visitedThisWeek).length,
        filter: (p) => Boolean(p.visitedThisWeek),
      },
      {
        key: "firstVisit",
        label: "First-Visit",
        count: patients.filter((p) => Number(p.visits) <= 1).length,
        filter: (p) => Number(p.visits) <= 1,
      },
    ];
  }, [patients, tabs]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const currentTab = computedTabs.find((t) => t.key === activeTab);

    return patients.filter((p) => {
      if (currentTab?.filter && !currentTab.filter(p)) return false;

      if (!q) return true;
      return (
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.nric || "").toLowerCase().includes(q) ||
        String(p.phone || p.mobile || "").toLowerCase().includes(q)
      );
    });
  }, [patients, searchQuery, activeTab, computedTabs]);

  const handleOpenPatient = (patient) => {
    setSelectedPatient(patient);
  };

  const handleCloseModal = () => {
    setSelectedPatient(null);
  };

  const activeColumns = columns?.length ? columns : DEFAULT_COLUMNS;

  return (
    <div className="pd-card">
      {/* Header + Search */}
      <div className="pd-header">
        <div className="pd-header__text">
          <h2 className="pd-title">{title}</h2>
          <p className="pd-subtitle">{subtitle}</p>
        </div>

        <div className="pd-search">
          <PatientSearchBox
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery("")}
            placeholderLabel={searchLabel}
            helpTitle={searchHelpTitle}
            helpText={searchHelpText}
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="pd-tabs" role="tablist" aria-label="Filter patients">
        {computedTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`pd-tab ${activeTab === tab.key ? "is-active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="pd-table-wrap">
        <table className="pd-table">
          <thead>
            <tr>
              {activeColumns.map((col) => (
                <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredPatients.length === 0 ? (
              <tr>
                <td colSpan={activeColumns.length} className="pd-empty">
                  {emptyText}
                </td>
              </tr>
            ) : (
              filteredPatients.map((patient) => (
                <tr key={patient.id} className="pd-row">
                  {activeColumns.map((col) => (
                    <td key={col.key}>
                      {col.render
                        ? col.render(patient, {
                            onOpenPatient: handleOpenPatient,
                            actionLabel,
                          })
                        : patient[col.key] ?? "-"}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Opens with the clicked row's mapped patient data */}
      {selectedPatient && (
        <PatientProfileModal
          key={selectedPatient.id}
          patientData={toProfileData(selectedPatient)}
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
