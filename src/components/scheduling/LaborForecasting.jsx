/**
 * LaborForecasting — AI-powered labor demand forecasting with KPI dashboard,
 * interactive charts, and Max staffing recommendations.
 */
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays, startOfWeek } from "date-fns";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine, Area, AreaChart, ComposedChart
} from "recharts";
import {
  TrendingUp, DollarSign, Users, Zap, Loader2, RefreshCw,
  AlertTriangle, CheckCircle2, ArrowUp, ArrowDown, Sparkles, Target
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function hoursFromTimes(s, e) {
  if (!s || !e) return 0;
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

/* ─── Animated KPI Card ────────────────────────────────────────── */
function KPICard({ label, value, sub, color, icon: Icon, trend, alert }) {
  return (
    <div className="flex flex-col justify-between px-4 py-3 rounded-2xl transition-all hover:scale-[1.02]"
      style={{ background: `${color}08`, border: `1px solid ${color}20`, minHeight: 100 }}>
      <div className="flex items-start justify-between">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
          <Icon style={{ width: 14, height: 14, color }} />
        </div>
        {trend !== undefined && (
          <div className="flex items-center gap-0.5"
            style={{ fontSize: 10, fontWeight: 700, color: trend >= 0 ? "#4ADE80" : "#FF4D7A", ...F }}>
            {trend >= 0 ? <ArrowUp style={{ width: 10, height: 10 }} /> : <ArrowDown style={{ width: 10, height: 10 }} />}
            {Math.abs(trend).toFixed(1)}%
          </div>
        )}
        {alert && <AlertTriangle style={{ width: 13, height: 13, color: "#FF4D7A" }} />}
      </div>
      <div className="mt-2">
        <p style={{ fontSize: 22, fontWeight: 900, color, lineHeight: 1, ...F }}>{value}</p>
        <p style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 3, ...F }}>{label}</p>
        {sub && <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>{sub}</p>}
      </div>
    </div>
  );
}

/* ─── Custom Tooltip ───────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl px-3 py-2.5 shadow-xl"
      style={{ background: "#080F22", border: "1px solid rgba(0,229,255,0.2)", ...F }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: "#E2F0FF", marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span style={{ fontSize: 10, color: "rgba(148,185,230,0.7)" }}>{p.name}:</span>
          <span style={{ fontSize: 10, fontWeight: 600, color: "#E2F0FF" }}>{p.value?.toLocaleString?.() ?? p.value}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── Max Recommendations Panel ────────────────────────────────── */
function MaxRecommendations({ weekData, targetLaborPct }) {
  const [loading, setLoading] = useState(false);
  const [recs, setRecs] = useState(null);

  async function analyze() {
    setLoading(true);
    setRecs(null);
    const ctx = weekData.map(d => ({
      day: d.day,
      projected_sales: d.projSales,
      scheduled_hours: d.scheduledHours,
      labor_cost: d.laborCost,
      labor_pct: d.laborPct,
    }));
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a restaurant labor optimization AI. Analyze this week's labor schedule and provide actionable recommendations.

Week data: ${JSON.stringify(ctx)}
Target labor %: ${targetLaborPct}%

Provide:
1. Top 3 specific staffing recommendations to reduce labor costs while maintaining service quality
2. Days/shifts where labor is over-staffed (cut opportunities)
3. Days/shifts where labor is under-staffed (risk areas)
4. Estimated weekly savings if recommendations are implemented
5. Overall labor efficiency score (0-100)

Return JSON:
{
  "recommendations": [{"title": "...", "detail": "...", "savings": 0, "priority": "high|medium|low"}],
  "overstaffed_days": ["..."],
  "understaffed_days": ["..."],
  "estimated_savings": 0,
  "efficiency_score": 0,
  "summary": "..."
}`,
      response_json_schema: {
        type: "object",
        properties: {
          recommendations: { type: "array", items: { type: "object" } },
          overstaffed_days: { type: "array", items: { type: "string" } },
          understaffed_days: { type: "array", items: { type: "string" } },
          estimated_savings: { type: "number" },
          efficiency_score: { type: "number" },
          summary: { type: "string" },
        },

      }
    });
    setRecs(res);
    setLoading(false);
  }

  const priorityStyle = {
    high:   { color: "#FF4D7A", bg: "rgba(255,77,122,0.08)",   border: "rgba(255,77,122,0.2)" },
    medium: { color: "#FACC15", bg: "rgba(250,204,21,0.06)",   border: "rgba(250,204,21,0.18)" },
    low:    { color: "#4ADE80", bg: "rgba(74,222,128,0.06)",   border: "rgba(74,222,128,0.18)" },
  };

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.18)" }}>
      <div className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.25)" }}>
            <Sparkles style={{ width: 14, height: 14, color: "#00E5FF" }} />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>Max Labor Optimizer</p>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>AI staffing recommendations & savings</p>
          </div>
        </div>
        <button onClick={analyze} disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: loading ? "rgba(0,229,255,0.1)" : "#00E5FF", color: loading ? "#00E5FF" : "#050B1E", border: loading ? "1px solid rgba(0,229,255,0.2)" : "none", ...F }}>
          {loading ? <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} /> : <Zap style={{ width: 12, height: 12 }} />}
          {loading ? "Analyzing…" : recs ? "Re-analyze" : "Analyze"}
        </button>
      </div>

      {!recs && !loading && (
        <div className="flex flex-col items-center justify-center py-10 gap-2">
          <Zap style={{ width: 24, height: 24, color: "rgba(0,229,255,0.15)" }} />
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.35)", ...F }}>Click Analyze to get Max's labor recommendations</p>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-10">
          <Loader2 style={{ width: 14, height: 14, color: "#00E5FF", animation: "spin 1s linear infinite" }} />
          <span style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>Max is crunching the numbers…</span>
        </div>
      )}

      {recs && (
        <div className="px-4 py-3 space-y-4">
          {/* Summary */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.65)", lineHeight: 1.6, flex: 1, ...F }}>{recs.summary}</p>
            <div className="flex flex-col items-center px-4 py-2 rounded-xl shrink-0"
              style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
              <p style={{ fontSize: 22, fontWeight: 900, color: "#4ADE80", lineHeight: 1, ...F }}>{recs.efficiency_score}</p>
              <p style={{ fontSize: 9, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Efficiency</p>
            </div>
            {recs.estimated_savings > 0 && (
              <div className="flex flex-col items-center px-4 py-2 rounded-xl shrink-0"
                style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.2)" }}>
                <p style={{ fontSize: 22, fontWeight: 900, color: "#00E5FF", lineHeight: 1, ...F }}>${recs.estimated_savings.toLocaleString()}</p>
                <p style={{ fontSize: 9, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Savings/Wk</p>
              </div>
            )}
          </div>

          {/* Recommendations */}
          <div className="space-y-2">
            {(recs.recommendations || []).map((r, i) => {
              const ps = priorityStyle[r.priority] || priorityStyle.medium;
              return (
                <div key={i} className="flex items-start gap-3 px-3 py-2.5 rounded-xl"
                  style={{ background: ps.bg, border: `1px solid ${ps.border}` }}>
                  <span style={{ fontSize: 8, fontWeight: 700, padding: "2px 5px", borderRadius: 3, textTransform: "uppercase",
                    background: ps.bg, border: `1px solid ${ps.border}`, color: ps.color, letterSpacing: "0.08em", marginTop: 1, whiteSpace: "nowrap", ...F }}>
                    {r.priority}
                  </span>
                  <div className="flex-1">
                    <p style={{ fontSize: 12, fontWeight: 600, color: "#E2F0FF", ...F }}>{r.title}</p>
                    <p style={{ fontSize: 11, color: "rgba(148,185,230,0.55)", lineHeight: 1.5, marginTop: 1, ...F }}>{r.detail}</p>
                  </div>
                  {r.savings > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#4ADE80", whiteSpace: "nowrap", ...F }}>−${r.savings}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Over/Under staffed */}
          <div className="grid grid-cols-2 gap-2">
            {recs.overstaffed_days?.length > 0 && (
              <div className="px-3 py-2 rounded-xl" style={{ background: "rgba(250,204,21,0.06)", border: "1px solid rgba(250,204,21,0.15)" }}>
                <p style={{ fontSize: 10, fontWeight: 700, color: "#FACC15", marginBottom: 4, ...F }}>⬆ Cut Opportunities</p>
                {recs.overstaffed_days.map((d, i) => <p key={i} style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{d}</p>)}
              </div>
            )}
            {recs.understaffed_days?.length > 0 && (
              <div className="px-3 py-2 rounded-xl" style={{ background: "rgba(255,77,122,0.06)", border: "1px solid rgba(255,77,122,0.15)" }}>
                <p style={{ fontSize: 10, fontWeight: 700, color: "#FF4D7A", marginBottom: 4, ...F }}>⚠ Risk Areas</p>
                {recs.understaffed_days.map((d, i) => <p key={i} style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{d}</p>)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main ─────────────────────────────────────────────────────── */
export default function LaborForecasting() {
  const [targetLaborPct, setTargetLaborPct] = useState(28);
  const weekStart = useMemo(() => startOfWeek(new Date(), { weekStartsOn: 1 }), []);
  const weekStartStr = format(weekStart, "yyyy-MM-dd");

  const { data: forecasts = [] } = useQuery({
    queryKey: ["forecasts-lf"],
    queryFn: () => base44.entities.ForecastedSales.list("-date", 14),
    staleTime: 1000 * 60 * 5,
  });
  const { data: shifts = [] } = useQuery({
    queryKey: ["shifts-lf", weekStartStr],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: weekStartStr }),
    staleTime: 1000 * 60 * 2,
  });
  const { data: actuals = [] } = useQuery({
    queryKey: ["actuals-lf"],
    queryFn: () => base44.entities.DailySales.list("-date", 7),
    staleTime: 1000 * 60 * 5,
  });

  const weekData = useMemo(() => {
    return DAYS_SHORT.map((day, di) => {
      const date = format(addDays(weekStart, di), "yyyy-MM-dd");
      const fc = forecasts.find(f => f.date === date);
      const act = actuals.find(a => a.date === date);
      const dayShifts = shifts.filter(s => s.date === date);
      const scheduledHours = dayShifts.reduce((s, sh) => s + hoursFromTimes(sh.start_time, sh.end_time), 0);
      const laborCost = dayShifts.reduce((s, sh) => s + hoursFromTimes(sh.start_time, sh.end_time) * (sh.hourly_rate || 15), 0);
      const projSales = fc?.forecasted_sales || act?.total_sales || 0;
      const laborPct = projSales > 0 ? (laborCost / projSales) * 100 : null;
      return { day, date, projSales, scheduledHours, laborCost, laborPct, actualSales: act?.total_sales };
    });
  }, [weekStart, forecasts, shifts, actuals]);

  const totals = useMemo(() => {
    const totalSales = weekData.reduce((s, d) => s + d.projSales, 0);
    const totalCost = weekData.reduce((s, d) => s + d.laborCost, 0);
    const totalHours = weekData.reduce((s, d) => s + d.scheduledHours, 0);
    const avgLaborPct = totalSales > 0 ? (totalCost / totalSales) * 100 : 0;
    const overDays = weekData.filter(d => d.laborPct !== null && d.laborPct > targetLaborPct).length;
    return { totalSales, totalCost, totalHours, avgLaborPct, overDays };
  }, [weekData, targetLaborPct]);

  const chartData = weekData.map(d => ({
    day: d.day,
    "Proj Sales": Math.round(d.projSales),
    "Labor Cost": Math.round(d.laborCost),
    "Labor %": d.laborPct ? parseFloat(d.laborPct.toFixed(1)) : 0,
    "Target %": targetLaborPct,
    Hours: parseFloat(d.scheduledHours.toFixed(1)),
  }));

  return (
    <div className="space-y-5" style={{ ...F }}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Labor Forecasting</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>
            Week of {format(weekStart, "MMM d")} — projected vs target analysis
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
          style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)" }}>
          <Target style={{ width: 13, height: 13, color: "#00E5FF" }} />
          <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>Target Labor %</span>
          <input type="number" min="10" max="50" value={targetLaborPct} onChange={e => setTargetLaborPct(Number(e.target.value))}
            className="w-14 bg-transparent outline-none text-sm font-bold text-center"
            style={{ color: "#00E5FF", ...F }} />
          <span style={{ fontSize: 11, color: "#00E5FF", ...F }}>%</span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <KPICard label="Projected Sales" value={`$${(totals.totalSales / 1000).toFixed(1)}k`} color="#4ADE80" icon={DollarSign} />
        <KPICard label="Forecasted Labor %" value={`${totals.avgLaborPct.toFixed(1)}%`} color={totals.avgLaborPct > targetLaborPct ? "#FF4D7A" : "#4ADE80"} icon={TrendingUp} alert={totals.avgLaborPct > targetLaborPct} sub={`Target: ${targetLaborPct}%`} />
        <KPICard label="Target Labor %" value={`${targetLaborPct}%`} color="#00E5FF" icon={Target} />
        <KPICard label="Labor Cost" value={`$${(totals.totalCost / 1000).toFixed(1)}k`} color="#A78BFA" icon={DollarSign} sub={`${totals.totalHours.toFixed(0)}h scheduled`} />
        <KPICard label="Over-Budget Days" value={totals.overDays} color={totals.overDays > 0 ? "#FF4D7A" : "#4ADE80"} icon={totals.overDays > 0 ? AlertTriangle : CheckCircle2} alert={totals.overDays > 2} />
      </div>

      {/* Sales vs Labor Cost Chart */}
      <div className="rounded-2xl p-4" style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.1)" }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", marginBottom: 12, ...F }}>Sales vs Labor Cost</p>
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: "rgba(148,185,230,0.5)", fontFamily: "Inter" }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="left" tick={{ fontSize: 10, fill: "rgba(148,185,230,0.4)", fontFamily: "Inter" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: "rgba(148,185,230,0.4)", fontFamily: "Inter" }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Bar yAxisId="left" dataKey="Proj Sales" fill="rgba(74,222,128,0.25)" radius={[4,4,0,0]} stroke="#4ADE80" strokeWidth={1} />
            <Bar yAxisId="left" dataKey="Labor Cost" fill="rgba(167,139,250,0.3)" radius={[4,4,0,0]} stroke="#A78BFA" strokeWidth={1} />
            <Line yAxisId="right" type="monotone" dataKey="Labor %" stroke="#FF4D7A" strokeWidth={2} dot={{ r: 3, fill: "#FF4D7A" }} />
            <ReferenceLine yAxisId="right" y={targetLaborPct} stroke="rgba(0,229,255,0.4)" strokeDasharray="4 4" label={{ value: `Target ${targetLaborPct}%`, fill: "#00E5FF", fontSize: 9 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Hours Distribution */}
      <div className="rounded-2xl p-4" style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.1)" }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", marginBottom: 12, ...F }}>Scheduled Hours by Day</p>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="hoursGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00E5FF" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: "rgba(148,185,230,0.5)", fontFamily: "Inter" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "rgba(148,185,230,0.4)", fontFamily: "Inter" }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="Hours" stroke="#00E5FF" strokeWidth={2} fill="url(#hoursGrad)" dot={{ r: 3, fill: "#00E5FF" }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Labor % Gauge Row */}
      <div className="grid grid-cols-7 gap-2">
        {weekData.map((d, i) => {
          const pct = d.laborPct;
          const over = pct !== null && pct > targetLaborPct;
          const warn = pct !== null && pct > targetLaborPct * 0.9;
          const color = pct === null ? "#334155" : over ? "#FF4D7A" : warn ? "#FACC15" : "#4ADE80";
          const fillH = pct ? Math.min(100, (pct / (targetLaborPct * 1.5)) * 100) : 0;
          return (
            <div key={i} className="flex flex-col items-center gap-1.5 px-2 py-3 rounded-2xl"
              style={{ background: `${color}08`, border: `1px solid ${color}18` }}>
              <p style={{ fontSize: 9, fontWeight: 700, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", ...F }}>{d.day}</p>
              {/* Mini bar */}
              <div className="w-4 rounded-full overflow-hidden" style={{ height: 48, background: "rgba(255,255,255,0.05)" }}>
                <div className="w-full rounded-full transition-all duration-700"
                  style={{ height: `${fillH}%`, background: color, marginTop: `${100 - fillH}%`, boxShadow: `0 0 8px ${color}80` }} />
              </div>
              <p style={{ fontSize: 11, fontWeight: 800, color, ...F }}>{pct !== null ? `${pct.toFixed(0)}%` : "—"}</p>
              <p style={{ fontSize: 8, color: "rgba(148,185,230,0.35)", ...F }}>${(d.laborCost / 1000).toFixed(1)}k</p>
            </div>
          );
        })}
      </div>

      {/* Max Recommendations */}
      <MaxRecommendations weekData={weekData} targetLaborPct={targetLaborPct} />
    </div>
  );
}