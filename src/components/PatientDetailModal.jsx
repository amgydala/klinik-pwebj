import { useEffect, useState } from "react";
import { getStaffPatientProfile } from "../data/authService";
import "./PatientDetailModal.css";

const displayValue = (value) => {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "-";
  return value === null || value === undefined || value === "" ? "-" : value;
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(date);
};

function PatientDetailModal({ appointment, onClose }) {
  const [loadedDetail, setLoadedDetail] = useState(null);
  const [detailError, setDetailError] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);

  const patient =
    (appointment?.patient && typeof appointment.patient === "object"
      ? appointment.patient
      : appointment?.patient_id) || {};
  const user = patient?.user || appointment?.patient_user || {};
  const profile =
    patient?.patient_profile ||
    patient?.profile ||
    patient?.profile_data ||
    user?.patient_profile ||
    user?.profile ||
    user?.profile_data ||
    appointment?.patient_profile ||
    appointment?.profile_data ||
    appointment?.profile ||
    {};
  const data = {
    ...user,
    ...patient,
    ...profile,
    ...loadedDetail?.user,
    ...loadedDetail?.patient_profile,
  };
  const bpjsNumber = data.bpjs_number || "";
  const hasProfileDetails = [
    data.nik,
    data.place_of_birth,
    data.date_of_birth,
    data.gender,
    data.blood_type,
  ].some(Boolean);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const patientId =
      appointment?.patient_id?.id ||
      appointment?.patient_id?._id ||
      (typeof appointment?.patient_id === "string" ? appointment.patient_id : "") ||
      appointment?.patient?.id ||
      appointment?.patient?._id;

    if (!patientId) {
      setDetailError("ID pasien tidak tersedia.");
      return;
    }

    let active = true;
    setLoadingDetail(true);
    setDetailError("");

    getStaffPatientProfile(patientId)
      .then((detail) => {
        if (active) setLoadedDetail(detail);
      })
      .catch((requestError) => {
        if (active) setDetailError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [appointment]);

  const sections = [
    {
      title: "Identitas",
      fields: [
        ["NIK", data.nik],
        ["Nomor BPJS", bpjsNumber || "Umum"],
        ["Tempat lahir", data.place_of_birth],
        ["Tanggal lahir", formatDate(data.date_of_birth)],
        ["Jenis kelamin", data.gender === "L" ? "Laki-laki" : data.gender === "P" ? "Perempuan" : data.gender],
        ["Golongan darah", data.blood_type],
        ["Rhesus", data.rhesus],
        ["Status pernikahan", data.marital_status],
        ["Pekerjaan", data.occupation],
      ],
    },
    {
      title: "Kontak dan kesehatan",
      fields: [
        ["Telepon", data.phone || data.phone_number],
        ["Email", data.email],
        ["Alamat", data.address],
        ["Alergi", data.allergies],
        ["Penyakit kronis", data.chronic_diseases],
      ],
    },
    {
      title: "Kontak darurat",
      fields: [
        ["Nama", data.emergency_contact_name],
        ["Telepon", data.emergency_contact_phone],
        ["Hubungan", data.emergency_contact_relation],
      ],
    },
  ];

  return (
    <div className="patient-detail-backdrop" onClick={onClose}>
      <section
        aria-labelledby="patient-detail-title"
        aria-modal="true"
        className="patient-detail-dialog"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="patient-detail-header">
          <div>
            <p className="patient-detail-eyebrow">Data pasien</p>
            <h2 id="patient-detail-title">{data.name || appointment?.patient_name || "Pasien"}</h2>
            <p className="patient-detail-meta">
              Antrean {appointment?.queue_number || "-"} · Penjamin {bpjsNumber ? appointment?.guarantor || "BPJS" : "Umum"}
            </p>
          </div>
          <button type="button" className="patient-detail-close" onClick={onClose} aria-label="Tutup detail pasien">
            ×
          </button>
        </header>

        <div className="patient-detail-content">
          {loadingDetail && (
            <p className="patient-detail-notice" role="status">
              Memuat detail profil pasien...
            </p>
          )}
          {detailError && (
            <p className="patient-detail-notice" role="alert">
              Detail profil tidak dapat dimuat: {detailError}
            </p>
          )}
          {!loadingDetail && !detailError && !hasProfileDetails && (
            <p className="patient-detail-notice" role="status">
              Data identitas dan kesehatan pasien belum dilengkapi.
            </p>
          )}
          {sections.map((section) => (
            <section className="patient-detail-section" key={section.title}>
              <h3>{section.title}</h3>
              <dl>
                {section.fields.map(([label, value]) => (
                  <div className="patient-detail-field" key={label}>
                    <dt>{label}</dt>
                    <dd>{displayValue(value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <footer className="patient-detail-footer">
          <button type="button" className="patient-detail-dismiss" onClick={onClose}>Tutup</button>
        </footer>
      </section>
    </div>
  );
}

export default PatientDetailModal;