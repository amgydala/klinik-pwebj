import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import StatBarChart from "../../components/StatBarChart";
import { apotekerMenu } from "../../data/mockData";
import { getPrescriptionMedicineName } from "../../data/prescriptionDisplay";
import {
  getCurrentUser,
  getMedicines,
  getPharmacistBillings,
} from "../../data/authService";
import "./Beranda.css";

const stockTotal = (medicine) =>
  (medicine.batches || []).reduce((total, batch) => total + Number(batch.stock || 0), 0);

// Cari daftar obat di dalam satu tagihan (mencoba beberapa kemungkinan nama field)
function itemsFromBilling(billing) {
  const candidates = [
    billing.items,
    billing.medicines,
    billing.prescriptions,
    billing.details,
    billing.appointment?.medical_record?.prescriptions,
    billing.appointment?.medicalRecord?.prescriptions,
    billing.medical_record?.prescriptions,
  ];
  return candidates.find(Array.isArray) || [];
}

function Beranda() {
  const user = getCurrentUser();
  const [medicines, setMedicines] = useState([]);
  const [billings, setBillings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getMedicines(), getPharmacistBillings()])
      .then(([medicineList, billingList]) => {
        setMedicines(medicineList);
        setBillings(billingList);
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  const statusOf = (billing) => String(billing.payment_status || "").toLowerCase();
  const unpaid = billings.filter((b) => statusOf(b) === "unpaid");
  const paid = billings.filter((b) => statusOf(b) === "paid");
  const totalStock = medicines.reduce((total, medicine) => total + stockTotal(medicine), 0);

  // Jenis obat: jumlah obat per kategori
  const dataKategori = useMemo(() => {
    const count = {};
    medicines.forEach((m) => {
      const kategori = m.category || "Lainnya";
      count[kategori] = (count[kategori] || 0) + 1;
    });
    return Object.entries(count).map(([label, value]) => ({ label, value }));
  }, [medicines]);

  // Total stok: stok per obat, 8 terbanyak
  const dataStok = useMemo(
    () =>
      medicines
        .map((m) => ({ label: m.name, value: stockTotal(m) }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8),
    [medicines]
  );

  // Tagihan: belum lunas vs lunas
  const dataTagihan = [
    { label: "Belum Lunas", value: unpaid.length },
    { label: "Lunas", value: paid.length },
  ];

  // Obat terlaris: jumlah obat di semua tagihan lunas, 5 terbanyak
  const dataTerlaris = useMemo(() => {
    const total = {};
    billings
      .filter((b) => String(b.payment_status || "").toLowerCase() === "paid")
      .forEach((b) => {
        itemsFromBilling(b).forEach((it) => {
          const nama = getPrescriptionMedicineName(it, medicines);
          const jumlah = Number(it.quantity ?? it.qty ?? it.jumlah ?? 0);
          if (nama === "Nama obat tidak tersedia" || !jumlah) return;
          total[nama] = (total[nama] || 0) + jumlah;
        });
      });
    return Object.entries(total)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [billings, medicines]);

  // Bantuan debug: kalau ada tagihan lunas tapi grafik kosong, cetak bentuk satu tagihan lunas
  useEffect(() => {
    if (paid.length > 0 && dataTerlaris.length === 0) {
      console.log("Contoh tagihan LUNAS (untuk cek field obat):", JSON.stringify(paid[0], null, 2));
    }
  }, [paid, dataTerlaris]);

  return (
    <div className="apoteker-layout">
      <Sidebar menuItems={apotekerMenu} />
      <div className="apoteker-main-content">
        <Header userName={user?.name || "Apoteker"} />
        <div className="apoteker-content">
          <div className="apoteker-welcome-card">
            <div className="apoteker-welcome-left">
              <span className="apoteker-welcome-tag">Farmasi Klinik</span>
              <h1 className="apoteker-welcome-name">Selamat datang, {user?.name || "Apoteker"}!</h1>
              <p className="apoteker-welcome-desc">
                Ringkasan inventaris dan tagihan pembayaran dari backend.
              </p>
            </div>
          </div>
          {error && <div role="alert" className="apoteker-card">{error}</div>}

          <div className="apoteker-stats-row">
            <div className="apoteker-stat-card">
              <div><div className="apoteker-stat-label">Jenis obat</div><div className="apoteker-stat-value">{medicines.length}</div></div>
            </div>
            <div className="apoteker-stat-card">
              <div><div className="apoteker-stat-label">Total stok</div><div className="apoteker-stat-value">{totalStock}</div></div>
            </div>
            <div className="apoteker-stat-card">
              <div><div className="apoteker-stat-label">Tagihan belum lunas</div><div className="apoteker-stat-value">{unpaid.length}</div></div>
            </div>
          </div>

          {/* 3 grafik, satu untuk tiap kotak statistik */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 16,
              margin: "20px 0",
            }}
          >
            <StatBarChart
              title="Jenis Obat per Kategori"
              subtitle={`${medicines.length} jenis obat terdaftar`}
              data={dataKategori}
              unit="jenis"
              color="#3B82F6"
            />
            <StatBarChart
              title="Stok per Obat"
              subtitle={`Total ${totalStock} unit, 8 terbanyak`}
              data={dataStok}
              unit="unit"
              color="#6366F1"
              layout="vertical"
            />
            <StatBarChart
              title="Status Tagihan"
              subtitle={`${unpaid.length} belum lunas, ${paid.length} lunas`}
              data={dataTagihan}
              unit="tagihan"
              colors={["#EF4444", "#22C55E"]}
            />
          </div>

          {/* Obat terlaris */}
          <div style={{ marginBottom: 20 }}>
            <StatBarChart
              title="Obat Terlaris"
              subtitle="5 obat dengan jumlah terjual terbanyak (tagihan lunas)"
              data={dataTerlaris}
              unit="unit"
              color="#0EA5E9"
              layout="vertical"
              height={280}
            />
          </div>

          <div className="apoteker-card">
            <div className="apoteker-card-title-with-icon"><span>AKSI CEPAT</span></div>
            <div className="apoteker-quick-actions">
              <Link to="/apoteker/inventaris-obat" className="apoteker-quick-btn apoteker-quick-btn-secondary">Lihat inventaris</Link>
              <Link to="/apoteker/tambah-obat" className="apoteker-quick-btn apoteker-quick-btn-ghost">Tambah obat dan batch</Link>
              <Link to="/apoteker/resep-masuk" className="apoteker-quick-btn apoteker-quick-btn-primary">Tagihan dan pembayaran</Link>
              <Link to="/apoteker/riwayat-transaksi" className="apoteker-quick-btn apoteker-quick-btn-secondary">Riwayat transaksi</Link>
            </div>
          </div>
          <div role="note" className="apoteker-card">
            Endpoint untuk daftar resep farmasi belum ada dalam dokumentasi API. Halaman saat ini memproses tagihan yang sudah tersedia.
          </div>
        </div>
      </div>
    </div>
  );
}

export default Beranda;