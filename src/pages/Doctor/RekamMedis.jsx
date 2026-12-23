import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import { doctorMenu } from "../../data/mockData";
import {
  getCurrentUser,
  getDoctorAppointments,
  getMedicines,
  getPatientMedicalRecords,
} from "../../data/authService";
import { getPrescriptionMedicineName } from "../../data/prescriptionDisplay";
import "./RekamMedis.css";

const getId = (value) => value?.id || value?._id || value || "";
const getPatientId = (appointment) =>
  getId(appointment.patient_id || appointment.patient);
const getPatientName = (appointment) =>
  appointment.patient?.name ||
  appointment.patient?.user?.name ||
  appointment.patient_id?.name ||
  appointment.patient_id?.user?.name ||
  appointment.patient_name ||
  "Pasien";
const getDoctorId = (appointment) =>
  getId(appointment.doctor_id || appointment.doctor);
const getRecordDate = (record) =>
  record.date ||
  record.created_at ||
  record.appointment?.date ||
  record.appointment?.appointment_date ||
  "";
const getRecordTimestamp = (record) => {
  const timestamp = new Date(getRecordDate(record)).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
};

function RekamMedis() {
  const { state } = useLocation();
  const user = getCurrentUser();
  const doctorProfileId = String(getId(user?.doctor_profile) || "");
  const doctorUserId = String(user?.id || "");
  const doctorId = doctorProfileId || (user?.role === "doctor" ? doctorUserId : "");
  const requestedPatientId = String(getId(state?.patientId) || "");
  const [patients, setPatients] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [records, setRecords] = useState([]);
  const [showAllRecords, setShowAllRecords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [error, setError] = useState("");

  const loadRecords = useCallback(async (patient) => {
    const id = getId(patient?.id);
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      setRecords(await getPatientMedicalRecords(id));
    } catch (requestError) {
      setRecords([]);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!doctorId) {
      setError("Profil dokter tidak memiliki ID; silakan masuk kembali atau hubungi administrator.");
      setLoadingPatients(false);
      return () => {
        active = false;
      };
    }

    const loadPatients = async () => {
      setLoadingPatients(true);
      setError("");
      try {
        const [appointments, medicineList] = await Promise.all([
          getDoctorAppointments({ doctorId, status: "completed" }),
          getMedicines().catch(() => []),
        ]);
        const uniquePatients = new Map();

        appointments.forEach((appointment) => {
          const assignedId = String(getDoctorId(appointment));
          const isAssignedToDoctor =
            (doctorProfileId && assignedId === doctorProfileId) ||
            (doctorUserId && assignedId === doctorUserId);
          const id = String(getPatientId(appointment));
          if (!isAssignedToDoctor || !id || uniquePatients.has(id)) return;
          uniquePatients.set(id, { id, name: getPatientName(appointment) });
        });

        const patientList = Array.from(uniquePatients.values()).sort((left, right) =>
          left.name.localeCompare(right.name, "id")
        );
        if (!active) return;
        setPatients(patientList);
        setMedicines(medicineList);

        const requestedPatient = patientList.find(
          (patient) => patient.id === requestedPatientId
        );
        if (requestedPatient) {
          setSelectedPatient(requestedPatient);
          setPatientSearch(requestedPatient.name);
          await loadRecords(requestedPatient);
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoadingPatients(false);
      }
    };

    loadPatients();
    return () => {
      active = false;
    };
  }, [doctorId, doctorProfileId, doctorUserId, loadRecords, requestedPatientId]);

  const searchTerm = patientSearch.trim().toLocaleLowerCase("id");
  const selectionMatchesSearch =
    selectedPatient?.name.toLocaleLowerCase("id") === searchTerm;
  const matchingPatients = searchTerm && !selectionMatchesSearch
    ? patients
        .filter((patient) =>
          patient.name.toLocaleLowerCase("id").includes(searchTerm)
        )
        .slice(0, 8)
    : [];
  const sortedRecords = [...records].sort(
    (left, right) => getRecordTimestamp(right) - getRecordTimestamp(left)
  );
  const visibleRecords = showAllRecords
    ? sortedRecords
    : sortedRecords.slice(0, 3);

  const selectPatient = (patient) => {
    setSelectedPatient(patient);
    setPatientSearch(patient.name);
    setRecords([]);
    setShowAllRecords(false);
    loadRecords(patient);
  };

  return (
    <div style={{ display: "flex", height: "100dvh" }}>
      <Sidebar menuItems={doctorMenu} />
      <div style={{ flex: 1, height: "100dvh", minWidth: 0, overflowY: "auto" }}>
        <Header userName="Rekam Medis" />
        <div className="rekam-content">
          <h1 className="rekam-title">Rekam Medis</h1>
          <p className="rekam-subtitle">
            Cari pasien berdasarkan nama untuk melihat riwayat pemeriksaannya.
          </p>
          <div className="rekam-card">
            <div className="rekam-patient-search">
              <label htmlFor="patient-search">Nama pasien</label>
              <div className="rekam-search-input-wrap">
                <input
                  autoComplete="off"
                  id="patient-search"
                  placeholder="Cari nama pasien..."
                  role="combobox"
                  aria-autocomplete="list"
                  aria-controls="patient-search-results"
                  aria-expanded={matchingPatients.length > 0}
                  value={patientSearch}
                  onChange={(event) => {
                    setPatientSearch(event.target.value);
                    setSelectedPatient(null);
                    setRecords([]);
                    setShowAllRecords(false);
                    setError("");
                  }}
                />
                {matchingPatients.length > 0 && (
                  <ul id="patient-search-results" className="rekam-patient-results" role="listbox">
                    {matchingPatients.map((patient) => (
                      <li key={patient.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected="false"
                          onClick={() => selectPatient(patient)}
                        >
                          {patient.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {loadingPatients && (
                <span className="rekam-search-hint">Memuat daftar pasien...</span>
              )}
              {!loadingPatients && searchTerm && matchingPatients.length === 0 && !selectedPatient && (
                <span className="rekam-search-hint">Pasien tidak ditemukan pada kunjungan Anda.</span>
              )}
              {!loadingPatients && !searchTerm && patients.length === 0 && !error && (
                <span className="rekam-search-hint">Belum ada pasien dengan kunjungan selesai.</span>
              )}
            </div>
            {error && <div role="alert" className="rekam-kosong">{error}</div>}
            <div className="rekam-history-heading">
              <div className="rekam-card-title">
                {selectedPatient ? `Riwayat Pemeriksaan · ${selectedPatient.name}` : "Riwayat Pemeriksaan"}
              </div>
              {!loading && records.length > 3 && (
                <button
                  type="button"
                  className="rekam-history-toggle"
                  onClick={() => setShowAllRecords((current) => !current)}
                >
                  {showAllRecords ? "Tampilkan 3 terbaru" : `Lihat semua (${records.length})`}
                </button>
              )}
            </div>
            {loading && <div className="rekam-kosong">Memuat rekam medis...</div>}
            {visibleRecords.map((record) => (
              <article className="rekam-box" key={getId(record)}>
                <div className="rekam-box-title">
                  {record.assessment || "Catatan pemeriksaan"}{" "}
                  <small>{record.created_at ? new Date(record.created_at).toLocaleString("id-ID") : ""}</small>
                </div>
                <dl className="rekam-soap">
                  <dt>S</dt><dd>{record.subjective || "-"}</dd>
                  <dt>O</dt><dd>{record.objective || "-"}</dd>
                  <dt>A</dt><dd>{record.assessment || "-"}</dd>
                  <dt>P</dt><dd>{record.plan || "-"}</dd>
                </dl>
                {Array.isArray(record.prescriptions) && record.prescriptions.length > 0 && (
                  <div>
                    <strong>Resep</strong>
                    <ul>
                      {record.prescriptions.map((prescription, index) => (
                        <li key={prescription.id || prescription._id || index}>
                          {getPrescriptionMedicineName(prescription, medicines)}
                          {" — "}{prescription.quantity}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            ))}
            {!loading && !error && records.length === 0 && selectedPatient && (
              <div className="rekam-kosong">Tidak ada rekam medis untuk pasien ini.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RekamMedis;
