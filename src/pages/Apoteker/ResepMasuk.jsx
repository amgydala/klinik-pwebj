import { useCallback, useEffect, useMemo, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import Badge from "../../components/Badge";
import { apotekerMenu } from "../../data/mockData";
import {
  createBilling,
  getBillingDetails,
  getCompletedAppointments,
  getCurrentUser,
  getPharmacistBillings,
  updateBillingPayment,
} from "../../data/authService";
import {
  getBillingDoctorName,
  getBillingPatientName,
  formatBillingDate,
  sortBillingsNewestFirst,
} from "./billingDisplay";
import "./ResepMasuk.css";

const getId = (value) => value?.id || value?._id || value || "";
const relationId = (value) =>
  value && typeof value === "object" ? getId(value) : value;
const getBillingAppointmentId = (billing) =>
  relationId(billing.appointment || billing.appointment_id);
const getAppointmentPatientName = (appointment) =>
  appointment.patient?.name ||
  appointment.patient?.user?.name ||
  appointment.patient_name ||
  appointment.patient_id?.name ||
  appointment.patient_id?.user?.name ||
  "—";
const getAppointmentDoctorName = (appointment) =>
  appointment.doctor?.name ||
  appointment.doctor?.user?.name ||
  appointment.doctor_name ||
  appointment.doctor_id?.name ||
  appointment.doctor_id?.user?.name ||
  "—";
const amount = (billing) => Number(billing.total_amount ?? billing.total ?? 0);
const money = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const withAppointment = (billing, appointmentMap) => {
  const appointmentId = getBillingAppointmentId(billing);
  const fallback = appointmentId
    ? appointmentMap.get(String(appointmentId))
    : null;
  const embedded =
    billing.appointment && typeof billing.appointment === "object"
      ? billing.appointment
      : billing.appointment_id && typeof billing.appointment_id === "object"
        ? billing.appointment_id
        : null;

  if (!fallback && !embedded) return billing;

  const appointment = { ...(fallback || {}), ...(embedded || {}) };
  for (const relation of ["patient", "doctor"]) {
    const embeddedRelation = embedded?.[relation];
    if (!embeddedRelation || typeof embeddedRelation !== "object") {
      appointment[relation] = fallback?.[relation] || embeddedRelation;
    }
  }
  if (!appointment.patient) {
    appointment.patient = fallback?.patient_id || embedded?.patient_id;
  }
  if (!appointment.doctor) {
    appointment.doctor = fallback?.doctor_id || embedded?.doctor_id;
  }

  return { ...billing, appointment };
};

function ResepMasuk() {
  const user = getCurrentUser();
  const [appointments, setAppointments] = useState([]);
  const [billings, setBillings] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [creatingAppointmentId, setCreatingAppointmentId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setLoading(true);
    const [appointmentsResult, billingsResult] = await Promise.allSettled([
      getCompletedAppointments(),
      getPharmacistBillings(),
    ]);

    const errors = [];
    if (appointmentsResult.status === "fulfilled") {
      setAppointments(
        appointmentsResult.value.filter(
          (appointment) => appointment.status === "completed"
        )
      );
    } else {
      errors.push(`Kunjungan selesai: ${appointmentsResult.reason.message}`);
    }

    if (billingsResult.status === "fulfilled") {
      setBillings(billingsResult.value);
    } else {
      errors.push(`Tagihan: ${billingsResult.reason.message}`);
    }

    setError(errors.join(" "));
    if (showLoading) setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const refreshInterval = window.setInterval(
      () => loadData({ showLoading: false }),
      15000
    );
    return () => window.clearInterval(refreshInterval);
  }, [loadData]);

  const appointmentMap = useMemo(
    () => new Map(appointments.map((appointment) => [String(getId(appointment)), appointment])),
    [appointments]
  );
  const displayedBillings = useMemo(
    () => billings.map((billing) => withAppointment(billing, appointmentMap)),
    [billings, appointmentMap]
  );
  const billedAppointmentIds = useMemo(
    () =>
      new Set(
        billings
          .map(getBillingAppointmentId)
          .filter(Boolean)
          .map(String)
      ),
    [billings]
  );
  const waitingForBilling = useMemo(
    () =>
      appointments.filter(
        (appointment) => !billedAppointmentIds.has(String(getId(appointment)))
      ),
    [appointments, billedAppointmentIds]
  );
  const unpaid = displayedBillings.filter(
    (billing) => String(billing.payment_status || "").toLowerCase() === "unpaid"
  );
  const newestFirst = useMemo(
    () => sortBillingsNewestFirst(displayedBillings),
    [displayedBillings]
  );

  const issueBilling = async (appointment) => {
    const appointmentId = getId(appointment);
    if (!appointmentId) return;
    setCreatingAppointmentId(String(appointmentId));
    setError("");
    setMessage("");
    try {
      await createBilling({
        appointment_id: appointmentId,
        guarantor: appointment.guarantor || "Umum",
      });
      setMessage(
        `Tagihan untuk ${getAppointmentPatientName(appointment)} berhasil dibuat. Tagihan tersebut siap diproses pembayarannya.`
      );
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setCreatingAppointmentId("");
    }
  };

  const showDetails = async (billing) => {
    setError("");
    try {
      const details = await getBillingDetails(getId(billing));
      const detailBilling = details.billing || details;
      setSelected(withAppointment(detailBilling, appointmentMap));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const settlePayment = async () => {
    if (!selected || String(selected.payment_status).toLowerCase() !== "unpaid") return;
    if (!window.confirm("Lunasi tagihan ini? Pembayaran akan memotong stok batch FEFO secara otomatis.")) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await updateBillingPayment(getId(selected), "cash");
      setSelected(null);
      setMessage("Pembayaran berhasil dicatat.");
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", height: "100dvh" }}>
      <Sidebar menuItems={apotekerMenu} />
      <div style={{ flex: 1, height: "100dvh", minWidth: 0, overflowY: "auto" }}>
        <Header userName={user?.name || "Apoteker"} />
        <div className="page-content">
          <div className="stat-cards">
            <div className="stat-card border-danger">
              <div className="stat-label">Tagihan belum lunas</div>
              <div className="stat-value">{unpaid.length}</div>
            </div>
            <div className="stat-card border-success">
              <div className="stat-label">Kunjungan menunggu tagihan</div>
              <div className="stat-value">{waitingForBilling.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Semua tagihan</div>
              <div className="stat-value">{billings.length}</div>
            </div>
          </div>
          {error && <div role="alert" className="empty-state">{error}</div>}
          {message && <div role="status" className="empty-state">{message}</div>}

          <div className="table-card">
            <div className="table-title">Resep Masuk — Kunjungan Selesai</div>
            <p>
              Kunjungan yang baru diselesaikan dokter tampil di sini. Terbitkan tagihan untuk meneruskan resep ke pembayaran; jasa dokter diambil dari data kunjungan.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Nama Pasien</th>
                  <th>Nama Dokter</th>
                  <th>Keluhan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {waitingForBilling.map((appointment) => {
                  const id = String(getId(appointment));
                  return (
                    <tr key={id}>
                      <td>{formatBillingDate(appointment)}</td>
                      <td>{getAppointmentPatientName(appointment)}</td>
                      <td>{getAppointmentDoctorName(appointment)}</td>
                      <td>{appointment.complaint || "—"}</td>
                      <td>
                        <button
                          className="btn-aksi"
                          onClick={() => issueBilling(appointment)}
                          disabled={loading || creatingAppointmentId === id}
                        >
                          {creatingAppointmentId === id ? "Menerbitkan..." : "Terbitkan tagihan"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {loading && <div className="empty-state">Memuat resep masuk...</div>}
            {!loading && waitingForBilling.length === 0 && !error && (
              <div className="empty-state">Belum ada kunjungan selesai yang menunggu tagihan.</div>
            )}
          </div>

          <div className="table-card">
            <div className="table-title">Tagihan Resep &amp; Pembayaran</div>
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Nama Pasien</th>
                  <th>Nama Dokter</th>
                  <th>Jasa Dokter</th>
                  <th>Biaya Obat</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {newestFirst.map((billing) => {
                  const status = String(billing.payment_status || "unknown").toLowerCase();
                  return (
                    <tr key={getId(billing)}>
                      <td>{formatBillingDate(billing)}</td>
                      <td>{getBillingPatientName(billing)}</td>
                      <td>{getBillingDoctorName(billing)}</td>
                      <td>{money(billing.doctor_fee)}</td>
                      <td>{money(billing.medicine_fee)}</td>
                      <td>{money(amount(billing))}</td>
                      <td>
                        <Badge
                          text={status === "paid" ? "Lunas" : status === "unpaid" ? "Belum lunas" : status}
                          variant={status === "paid" ? "success" : "warning"}
                        />
                      </td>
                      <td><button className="btn-aksi" onClick={() => showDetails(billing)}>Detail</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!loading && billings.length === 0 && (
              <div className="empty-state">Belum ada tagihan.</div>
            )}
          </div>
        </div>
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Detail Tagihan</span>
              <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="modal-info">
              <div><strong>Nama pasien:</strong> {getBillingPatientName(selected)}</div>
              <div><strong>Nama dokter:</strong> {getBillingDoctorName(selected)}</div>
              <div><strong>Penjamin:</strong> {selected.guarantor || "-"}</div>
              <div><strong>Jasa dokter:</strong> {money(selected.doctor_fee)}</div>
              <div><strong>Biaya obat:</strong> {money(selected.medicine_fee)}</div>
              <div><strong>Total:</strong> {money(amount(selected))}</div>
              <div><strong>Status:</strong> {selected.payment_status || "-"}</div>
              {Array.isArray(selected.prescriptions) && selected.prescriptions.length > 0 && (
                <div>
                  <strong>Resep</strong>
                  <ul>
                    {selected.prescriptions.map((prescription, index) => (
                      <li key={prescription.id || index}>
                        {prescription.medicine?.name || prescription.name || "Obat"}
                        {" × "}{prescription.quantity}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="action-row">
              <button className="btn-batal" onClick={() => setSelected(null)}>Tutup</button>
              {String(selected.payment_status).toLowerCase() === "unpaid" && (
                <button className="btn-submit" onClick={settlePayment} disabled={busy}>
                  {busy ? "Memproses..." : "Lunasi (tunai)"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResepMasuk;
