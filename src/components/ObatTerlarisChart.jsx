import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";

// data: [{ nama: "Paracetamol 500mg", terjual: 120 }, ...]
function ObatTerlarisChart({ data = [], limit = 5 }) {
  const top = [...data].sort((a, b) => b.terjual - a.terjual).slice(0, limit);

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #E2E8F0",
        borderRadius: 16,
        padding: 24,
      }}
    >
      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#1E293B" }}>Obat Terlaris</h3>
      <p style={{ margin: "4px 0 16px", fontSize: 12, color: "#64748B" }}>
        {limit} obat dengan jumlah terjual terbanyak (tagihan lunas)
      </p>

      {top.length === 0 ? (
        <p style={{ fontSize: 13, color: "#94A3B8" }}>Belum ada data penjualan.</p>
      ) : (
        <div style={{ width: "100%", height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={top} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
              <YAxis
                type="category"
                dataKey="nama"
                width={150}
                tick={{ fontSize: 12, fill: "#1E293B" }}
              />
              <Tooltip
                cursor={{ fill: "rgba(59,130,246,0.08)" }}
                formatter={(v) => [`${v} unit`, "Terjual"]}
              />
              <Bar dataKey="terjual" fill="#3B82F6" radius={[0, 6, 6, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default ObatTerlarisChart;