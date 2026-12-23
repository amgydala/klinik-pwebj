import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeCanvas } from "qrcode.react";
import { jsPDF } from "jspdf";
import { getPublicAppointmentTicket } from "../../data/authService";
import "./TicketPasien.css";

const formatGender = (gender) =>
  gender === "L" ? "Laki-laki" : gender === "P" ? "Perempuan" : gender || "-";

const displayValue = (value) =>
  value === null || value === undefined || value === "" ? "-" : value;

function TicketPasien() {
  const { appointmentId, ticketToken } = useParams();
  const qrRef = useRef(null);
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getPublicAppointmentTicket(appointmentId, ticketToken)
      .then((data) => {
        if (active) setTicket(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appointmentId, ticketToken]);

  const ticketUrl = `${window.location.origin}/ticket/${appointmentId}/${ticketToken}`;

  const downloadQr = () => {
    const canvas = qrRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `qr-antrean-${ticket?.queue_number || appointmentId}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const downloadPdf = () => {
    const canvas = qrRef.current;
    if (!ticket || !canvas) return;

    const patient = ticket.patient || {};
    const doctor = ticket.doctor || {};
    const documentPdf = new jsPDF();

    documentPdf.setFont("helvetica", "bold");
    documentPdf.setFontSize(18);
    documentPdf.text("Tiket Antrean Pasien", 105, 18, { align: "center" });

    documentPdf.setFont("helvetica", "normal");
    documentPdf.setFontSize(12);
    documentPdf.text(`Nama: ${displayValue(patient.name)}`, 15, 34);
    documentPdf.text(`NIK: ${displayValue(patient.nik)}`, 15, 42);
    documentPdf.text(`Nomor BPJS: ${displayValue(patient.bpjs_number || "Umum")}`, 15, 50);
    documentPdf.text(`Penjamin: ${displayValue(ticket.guarantor)}`, 15, 58);
    documentPdf.text(`Nomor Antrean: ${displayValue(ticket.queue_number)}`, 15, 66);
    documentPdf.text(`Tanggal: ${displayValue(ticket.date)}`, 15, 74);
    documentPdf.text(`Jam: ${displayValue(ticket.practice_start_time)} - ${displayValue(ticket.practice_end_time)}`, 15, 82);
    documentPdf.text(`Dokter: ${displayValue(doctor.name)}`, 15, 90);
    documentPdf.text(`Poli: ${displayValue(doctor.specialization)}`, 15, 98);

    const qrImage = canvas.toDataURL("image/png");
    documentPdf.addImage(qrImage, "PNG", 145, 118, 45, 45);
    documentPdf.setFontSize(9);
    documentPdf.text("Pindai QR untuk membuka tiket antrean", 167.5, 168, { align: "center" });
    documentPdf.text("Tunjukkan QR ini kepada petugas saat kunjungan", 15, 178);

    documentPdf.save(`tiket-antrean-${ticket.queue_number || appointmentId}.pdf`);
  };

  if (loading) {
    return (
      <main className="patient-ticket-page">
        <section className="patient-ticket-card">
          <p role="status">Memuat tiket antrean...</p>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="patient-ticket-page">
        <section className="patient-ticket-card patient-ticket-error">
          <h1>Tiket tidak tersedia</h1>
          <p>{error}</p>
          <Link to="/patient/beranda">Kembali ke beranda pasien</Link>
        </section>
      </main>
    );
  }

  const patient = ticket.patient || {};
  const doctor = ticket.doctor || {};

  return (
    <main className="patient-ticket-page">
      <section className="patient-ticket-sheet">
        <header className="patient-ticket-header">
          <div>
            <p>SIMKLINIK</p>
            <h1>Tiket Antrean Pasien</h1>
          </div>
          <span className="patient-ticket-status">{String(ticket.status || "waiting").toUpperCase()}</span>
        </header>

        <div className="patient-ticket-grid">
          <div className="patient-ticket-info">
            <div className="patient-ticket-queue">
              <span>Nomor antrean</span>
              <strong>{displayValue(ticket.queue_number)}</strong>
            </div>

            <dl className="patient-ticket-details">
              <div><dt>Nama pasien</dt><dd>{displayValue(patient.name)}</dd></div>
              <div><dt>NIK</dt><dd>{displayValue(patient.nik)}</dd></div>
              <div><dt>Nomor BPJS</dt><dd>{displayValue(patient.bpjs_number || "Umum")}</dd></div>
              <div><dt>Penjamin</dt><dd>{displayValue(ticket.guarantor)}</dd></div>
              <div><dt>Tanggal lahir</dt><dd>{displayValue(patient.date_of_birth)}</dd></div>
              <div><dt>Jenis kelamin</dt><dd>{formatGender(patient.gender)}</dd></div>
              <div><dt>Golongan darah</dt><dd>{displayValue(patient.blood_type)}{patient.rhesus ? ` ${patient.rhesus}` : ""}</dd></div>
              <div><dt>Tanggal kunjungan</dt><dd>{displayValue(ticket.date)}</dd></div>
              <div><dt>Jam praktik</dt><dd>{displayValue(ticket.practice_start_time)} - {displayValue(ticket.practice_end_time)}</dd></div>
              <div><dt>Dokter</dt><dd>{displayValue(doctor.name)}</dd></div>
              <div><dt>Poli</dt><dd>{displayValue(doctor.specialization)}</dd></div>
            </dl>
          </div>
        </div>

        <div className="patient-ticket-reminder" role="status">
          <strong>Jangan lupa unduh QR tiket Anda.</strong>
          <p>QR perlu ditunjukkan kepada petugas saat Anda datang berkunjung. Anda dapat mengunduh QR saja atau menyimpannya bersama tiket dalam PDF.</p>
        </div>

        <div className="patient-ticket-qr-source" aria-hidden="true">
          <QRCodeCanvas
            ref={qrRef}
            value={ticketUrl}
            size={190}
            level="M"
            includeMargin
          />
        </div>

        <footer className="patient-ticket-actions">
          <Link to="/patient/beranda" className="patient-ticket-secondary">Kembali</Link>
          <button type="button" onClick={downloadQr} className="patient-ticket-secondary">Unduh QR</button>
          <button type="button" onClick={downloadPdf} className="patient-ticket-primary">Unduh PDF</button>
        </footer>
      </section>
    </main>
  );
}

export default TicketPasien;
