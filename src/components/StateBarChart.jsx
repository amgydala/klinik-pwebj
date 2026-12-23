import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
} from "recharts";

const potong = (v) => (String(v).length > 14 ? String(v).slice(0, 13) + "…" : v);

// data: [{ label: "Antibiotik", value: 4 }, ...]
// layout: "horizontal" (batang tegak) atau "vertical" (batang ke samping, cocok untuk nama panjang)
function StatBarChart({ title, subtitle, data = [], unit = "", color = "#3B82F6", colors, layout = "horizontal", height = 260 }) {
  const horizontalBars = layout === "vertical";

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #E2E8F0",
        borderRadius: 16,
        padding: 20,
        minWidth: 0,
      }}
    >
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1E293B" }}>{title}</h3>
      {subtitle && (
        <p style={{ margin: "4px 0 12px", fontSize: 12, color: "#64748B" }}>{subtitle}</p>
      )}

      {data.length === 0 ? (
        <p style={{ fontSize: 13, color: "#94A3B8", marginTop: 16 }}>Belum ada data.</p>
      ) : (
        <div style={{ width: "100%", height }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout={horizontalBars ? "vertical" : "horizontal"}
              margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E2E8F0"
                horizontal={!horizontalBars}
                vertical={horizontalBars}
              />
              {horizontalBars ? (
                <>
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={100}
                    tickFormatter={potong}
                    tick={{ fontSize: 11, fill: "#1E293B" }}
                  />
                </>
              ) : (
                <>
                  <XAxis
                    dataKey="label"
                    tickFormatter={potong}
                    tick={{ fontSize: 11, fill: "#1E293B" }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                </>
              )}
              <Tooltip
                cursor={{ fill: "rgba(59,130,246,0.08)" }}
                formatter={(v) => [`${v}${unit ? " " + unit : ""}`, title]}
              />
              <Bar
                dataKey="value"
                fill={color}
                barSize={horizontalBars ? 18 : 36}
                radius={horizontalBars ? [0, 6, 6, 0] : [6, 6, 0, 0]}
              >
                {colors && data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default StatBarChart;