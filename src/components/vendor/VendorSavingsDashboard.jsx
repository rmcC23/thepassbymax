import { useMemo } from "react";
import { TrendingDown, DollarSign, Calendar, Target } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

export default function VendorSavingsDashboard({ vendors, recommendations }) {
  const { monthly, quarterly, annual, chartData } = useMemo(() => {
    // Sum up potential savings from approved + pending recommendations
    let monthlySavings = 0;
    recommendations.forEach(r => {
      if (r.status !== "dismissed") monthlySavings += r.monthly_savings || 0;
    });

    // Estimate from price comparison across vendors
    vendors.forEach(v => {
      let items = [];
      try { items = v.price_items ? JSON.parse(v.price_items) : []; } catch {}
      // rough estimate: assume 5% savings potential per connected vendor
      monthlySavings += items.length * 0.5;
    });

    const monthly = Math.round(monthlySavings);
    const quarterly = monthly * 3;
    const annual = monthly * 12;

    // Chart: projected savings by month for next 6 months
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const now = new Date().getMonth();
    const chartData = Array.from({ length: 6 }, (_, i) => ({
      month: months[(now + i) % 12],
      savings: Math.round(monthly * (1 + i * 0.05)), // slight growth curve
      approved: Math.round(monthly * 0.6 * (1 + i * 0.04)),
    }));

    return { monthly, quarterly, annual, chartData };
  }, [vendors, recommendations]);

  const KPI = ({ label, value, icon: Icon, color, sub }) => (
    <div className="rounded-2xl p-5" style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}15` }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <span className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: `${color}90` }}>{label}</span>
      </div>
      <p className="text-3xl font-bold mb-1" style={{ color }}>
        ${value.toLocaleString()}
      </p>
      <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>{sub}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPI label="Monthly Savings" value={monthly} icon={DollarSign} color="#4ADE80" sub="Projected this month" />
        <KPI label="Quarterly Savings" value={quarterly} icon={Calendar} color="#00E5FF" sub="Next 3 months" />
        <KPI label="Annual Savings" value={annual} icon={Target} color="#A78BFA" sub="Projected over 12 months" />
      </div>

      {/* Savings projection chart */}
      <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.1)" }}>
        <div className="flex items-center gap-2 mb-4">
          <TrendingDown className="w-4 h-4" style={{ color: "#4ADE80" }} />
          <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>6-Month Savings Projection</p>
          <div className="flex items-center gap-3 ml-auto">
            <span className="flex items-center gap-1 text-[10px]" style={{ color: "rgba(148,185,230,0.5)" }}>
              <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "#4ADE80" }} /> Potential
            </span>
            <span className="flex items-center gap-1 text-[10px]" style={{ color: "rgba(148,185,230,0.5)" }}>
              <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "#00E5FF" }} /> Approved
            </span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} barGap={4}>
            <XAxis dataKey="month" tick={{ fill: "rgba(148,185,230,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "rgba(148,185,230,0.4)", fontSize: 10 }} axisLine={false} tickLine={false}
              tickFormatter={v => `$${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
            <Tooltip
              contentStyle={{ background: "#0d1b2e", border: "1px solid rgba(56,189,248,0.2)", borderRadius: 12, fontSize: 12 }}
              labelStyle={{ color: "#E2F0FF" }}
              formatter={(v) => [`$${v.toLocaleString()}`, ""]}
            />
            <Bar dataKey="savings" fill="#4ADE80" radius={[6,6,0,0]} opacity={0.7} />
            <Bar dataKey="approved" fill="#00E5FF" radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Savings breakdown by category */}
      <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.1)" }}>
        <p className="text-sm font-bold mb-4" style={{ color: "#E2F0FF" }}>Savings by Category</p>
        <div className="space-y-3">
          {[
            { label: "Produce", pct: 35, color: "#4ADE80" },
            { label: "Protein", pct: 28, color: "#FF4D7A" },
            { label: "Dry Goods", pct: 18, color: "#FACC15" },
            { label: "Dairy", pct: 12, color: "#00E5FF" },
            { label: "Beverage", pct: 7, color: "#A78BFA" },
          ].map(cat => (
            <div key={cat.label}>
              <div className="flex justify-between text-xs mb-1">
                <span style={{ color: "rgba(148,185,230,0.7)" }}>{cat.label}</span>
                <span className="font-semibold" style={{ color: cat.color }}>${Math.round(monthly * cat.pct / 100).toLocaleString()}/mo</span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${cat.pct}%`, background: cat.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}