/**
 * CoverageAnalytics — Staffing heatmap by meal period + coverage score dashboard.
 * Green = Fully Staffed | Yellow = Needs Attention | Red = Understaffed
 */
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays, startOfWeek } from "date-fns";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from "recharts";
import {
  Zap, Loader2, Users, Clock, AlertTriangle, CheckCircle2,
  Sparkles, ChevronDown, ChevronUp
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYS_FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const MEAL_PERIODS = [
  { id: "breakfast", label: "Breakfast",  hours: [6, 7, 8, 9, 10],   icon: "🌅", color: "#FACC15", min: 2 },
  { id: "lunch",     label: "Lunch",      hours: [11, 12, 13, 14],    icon: "☀️",  color: "#4ADE80", min: 3 },
  { id: "dinner",    label: "Dinner",     hours: [17, 18, 19, 20, 21],icon: "🌆", color: "#A78BFA", min: 4 },
  { id: "late_night",label: "Late Night", hours: [22, 23, 0, 1],      icon: "🌙", color: "#38BDF8", min: 2 },
];

function hoursFromTimes(s, e) {
  if (!s || !e) return 0;
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

function shiftCoversHour(shift, hour) {
  if (!shift.start_time || !shift.end_time) return false;
  const [sh] = shift.start_time.split(":").map(Number);
  const [eh] = shift.end_time.split(":").map(Number);
  return sh <= hour && eh > hour;
}

function coverageColor(staff, min) {
  if (staff === 0) return { bg: "rgba(255,77,122,0.25)", border: "#FF4D7A", text: "#FF4D7A", label: "Understaffed" };
  if (staff < min) return { bg: "rgba(250,204,21,0.18)", border: "#FACC15", text: "#FACC15", label: "Needs Attention" };
  return { bg: "rgba(74,222,128,0.18)", border: "#4ADE80",  text: "#4ADE80",  label: "Fully Staffed" };
}

/* ─── Heatmap Cell ─────────────────────────────────────────────── */
function HeatCell({ staff, min, animate }) {
  const c = coverageColor(staff, min);
  const pct = min > 0 ? Math.min(1, staff / min) : 0;
  return (
    <div className="flex flex-col items-center justify-center rounded-lg transition-all duration-500 relative overflow-hidden"
      style={{ height: 52, background: c.bg, border: `1px solid ${c.border}40` }}>
      {/* fill bar */}
      <div className="absolute bottom-0 left-0 right-0 rounded-b-lg transition-all duration-700"
        style={{ height: `${pct * 100}%`, background: `${c.border}25`, opacity: 0.7 }} />
      <span style={{ fontSize: 14, fontWeight: 900, color: c.text, lineHeight: 1, position: "relative", zIndex: 1, ...F }}>{staff}</span>
      <span style={{ fontSize: 8, color: c.text, opacity: 0.6, position: "relative", zIndex: 1, ...F }}>/{min}</span>
    </div>
  );
}

/* ─── Coverage Score Ring ──────────────────────────────────────── */
function ScoreRing({ score, size = 72 }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 80 ? "#4ADE80" : score >= 60 ? "#FACC15" : "#FF4D7A";
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={8} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 1s ease", filter: `drop-shadow(0 0 6px ${color}80)` }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: size * 0.22, fontWeight: 900, color, lineHeight: 1, ...F }}>{score}</span>
        <span style={{ fontSize: size * 0.1, color: "rgba(148,185,230,0.4)", ...F }}>score</span>
      </div>
    </div>
  );
}

/* ─── Max Coverage Advisor ─────────────────────────────────────── */
function MaxCoverageAdvisor({ heatData, coverageScore }) {
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState(null);
  const [open, setOpen] = useState(false);

  async function analyze() {
    setLoading(true);
    setAdvice(null);
    const gaps = [];
    heatData.forEach(row => {
      row.cells.forEach(cell => {
        if (cell.staff < cell.min) {
          gaps.push({ day: DAYS[cell.dayIndex], period: row.period.label, staff: cell.staff, needed: cell.min });
        }
      });
    });

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a restaurant operations AI. Analyze staffing coverage gaps and provide recommendations.

Overall coverage score: ${coverageScore}/100
Coverage gaps: ${JSON.stringify(gaps)}

Provide:
1. Top 3 critical coverage gaps to fix immediately
2. Specific hiring or scheduling suggestions
3. Estimated impact on service quality if gaps persist
4. Quick wins to improve coverage this week

Return JSON:
{
  "critical_gaps": [{"gap": "...", "fix": "...", "impact": "..."}],
  "quick_wins": ["..."],
  "hiring_suggestion": "...",
  "service_risk": "low|medium|high|critical",
  "headline": "..."
}`,
      response_json_schema: {
        type: "object",
        properties: {
          critical_gaps: { type: "array", items: { type: "object" } },
          quick_wins: { type: "array", items: { type: "string" } },
          hiring_suggestion: { type: "string" },
          service_risk: { type: "string" },
          headline: { type: "string" },
        }
      }
    });
    setAdvice(res);
    setLoading(false);
    setOpen(true);
  }

  const riskColors = { low: "#4ADE80", medium: "#FACC15", high: "#FB923C", critical: "#FF4D7A" };

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.18)" }}>
      <div className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: open ? "1px solid rgba(0,229,255,0.1)" : "none" }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.25)" }}>
            <Sparkles style={{ width: 14, height: 14, color: "#00E5FF" }} />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>Max Coverage Advisor</p>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>AI staffing gap analysis & recommendations</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={analyze} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all hover:opacity-90 disabled:opacity-50"
            style={{ background: loading ? "rgba(0,229,255,0.08)" : "#00E5FF", color: loading ? "#00E5FF" : "#050B1E", border: loading ? "1px solid rgba(0,229,255,0.2)" : "none", ...F }}>
            {loading ? <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} /> : <Zap style={{ width: 12, height: 12 }} />}
            {loading ? "Analyzing…" : advice ? "Re-analyze" : "Analyze Gaps"}
          </button>
          {advice && (
            <button onClick={() => setOpen(o => !o)} className="w-7 h-7 flex items-center justify-center rounded-lg"
              style={{ background: "rgba(255,255,255,0.05)", color: "rgba(148,185,230,0.4)" }}>
              {open ? <ChevronUp style={{ width: 13, height: 13 }} /> : <ChevronDown style={{ width: 13, height: 13 }} />}
            </button>
          )}
        </div>
      </div>

      {open && advice && !loading && (
        <div className="px-4 py-3 space-y-3">
          {/* Headline + risk */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.65)", flex: 1, lineHeight: 1.6, ...F }}>{advice.headline}</p>
            {advice.service_risk && (
              <span style={{
                fontSize: 10, fontWeight: 700, padding: "4px 10px", borderRadius: 6, textTransform: "uppercase",
                letterSpacing: "0.08em",
                background: `${riskColors[advice.service_risk]}15`,
                border: `1px solid ${riskColors[advice.service_risk]}30`,
                color: riskColors[advice.service_risk], ...F
              }}>⚠ {advice.service_risk} risk</span>
            )}
          </div>

          {/* Critical gaps */}
          {(advice.critical_gaps || []).length > 0 && (
            <div className="space-y-1.5">
              <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#FF4D7A", ...F }}>Critical Gaps</p>
              {advice.critical_gaps.map((g, i) => (
                <div key={i} className="px-3 py-2 rounded-xl" style={{ background: "rgba(255,77,122,0.05)", border: "1px solid rgba(255,77,122,0.15)" }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "#FF4D7A", ...F }}>{g.gap}</p>
                  <p style={{ fontSize: 11, color: "rgba(148,185,230,0.55)", marginTop: 2, ...F }}>Fix: {g.fix}</p>
                  {g.impact && <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", marginTop: 1, ...F }}>Impact: {g.impact}</p>}
                </div>
              ))}
            </div>
          )}

          {/* Quick wins */}
          {(advice.quick_wins || []).length > 0 && (
            <div>
              <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#4ADE80", marginBottom: 6, ...F }}>Quick Wins</p>
              <div className="space-y-1">
                {advice.quick_wins.map((w, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle2 style={{ width: 12, height: 12, color: "#4ADE80", marginTop: 1, flexShrink: 0 }} />
                    <p style={{ fontSize: 11, color: "rgba(148,185,230,0.6)", lineHeight: 1.5, ...F }}>{w}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hiring suggestion */}
          {advice.hiring_suggestion && (
            <div className="px-3 py-2 rounded-xl" style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.12)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#00E5FF", marginBottom: 2, ...F }}>Hiring Suggestion</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.55)", ...F }}>{advice.hiring_suggestion}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Main ─────────────────────────────────────────────────────── */
export default function CoverageAnalytics() {
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });

  const { data: shifts = [] } = useQuery({
    queryKey: ["shifts-ca", format(weekStart, "yyyy-MM-dd")],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: format(weekStart, "yyyy-MM-dd") }),
    staleTime: 1000 * 60 * 2,
  });

  // Build heatmap: for each meal period × day → how many staff are scheduled during that period's hours
  const heatData = useMemo(() => {
    return MEAL_PERIODS.map(period => ({
      period,
      cells: DAYS.map((day, di) => {
        const date = format(addDays(weekStart, di), "yyyy-MM-dd");
        const dayShifts = shifts.filter(s => s.date === date);
        // count unique employees covering at least one hour in this period
        const staff = dayShifts.filter(s =>
          period.hours.some(h => shiftCoversHour(s, h))
        ).length;
        return { day, dayIndex: di, staff, min: period.min, date };
      })
    }));
  }, [shifts, weekStart]);

  // Overall coverage score (0-100)
  const coverageScore = useMemo(() => {
    const cells = heatData.flatMap(r => r.cells);
    if (!cells.length) return 0;
    const totalScore = cells.reduce((s, c) => s + (c.min > 0 ? Math.min(1, c.staff / c.min) : 1), 0);
    return Math.round((totalScore / cells.length) * 100);
  }, [heatData]);

  // Per-period summary
  const periodSummary = useMemo(() =>
    heatData.map(row => {
      const fullyStaffed = row.cells.filter(c => c.staff >= c.min).length;
      const needsAttn = row.cells.filter(c => c.staff > 0 && c.staff < c.min).length;
      const under = row.cells.filter(c => c.staff === 0).length;
      return { ...row.period, fullyStaffed, needsAttn, under };
    }),
    [heatData]
  );

  // Radar data
  const radarData = DAYS.map((day, di) => {
    const dayScore = heatData.reduce((s, row) => {
      const cell = row.cells[di];
      return s + (cell.min > 0 ? Math.min(1, cell.staff / cell.min) : 1);
    }, 0) / heatData.length;
    return { day, score: Math.round(dayScore * 100) };
  });

  // Bar chart: coverage pct by period
  const barData = periodSummary.map(p => ({
    period: p.label,
    "Fully Staffed": p.fullyStaffed,
    "Needs Attention": p.needsAttn,
    "Understaffed": p.under,
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-xl px-3 py-2 shadow-xl" style={{ background: "#080F22", border: "1px solid rgba(0,229,255,0.2)", ...F }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: "#E2F0FF", marginBottom: 3 }}>{label}</p>
        {payload.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ background: p.fill }} />
            <span style={{ fontSize: 10, color: "rgba(148,185,230,0.6)" }}>{p.name}: <span style={{ color: "#E2F0FF", fontWeight: 600 }}>{p.value}</span></span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5" style={{ ...F }}>
      {/* Header + Score */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Coverage Analytics</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>
            Week of {format(weekStart, "MMM d")} — heatmap by meal period
          </p>
        </div>
        {/* Score ring + legend */}
        <div className="flex items-center gap-4">
          <ScoreRing score={coverageScore} size={76} />
          <div className="space-y-1.5">
            {[
              { label: "Fully Staffed",   color: "#4ADE80", dot: "rgba(74,222,128,0.8)" },
              { label: "Needs Attention", color: "#FACC15", dot: "rgba(250,204,21,0.8)" },
              { label: "Understaffed",    color: "#FF4D7A", dot: "rgba(255,77,122,0.8)" },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: l.dot }} />
                <span style={{ fontSize: 11, color: l.color, ...F }}>{l.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Period summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {periodSummary.map(p => (
          <div key={p.id} className="px-3 py-3 rounded-2xl"
            style={{ background: `${p.color}08`, border: `1px solid ${p.color}20` }}>
            <div className="flex items-center gap-1.5 mb-2">
              <span style={{ fontSize: 14 }}>{p.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: p.color, ...F }}>{p.label}</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs" style={{ ...F }}>
                <span style={{ color: "#4ADE80" }}>✓ {p.fullyStaffed} days</span>
                <span style={{ color: "#FACC15" }}>⚡ {p.needsAttn}</span>
                <span style={{ color: "#FF4D7A" }}>✗ {p.under}</span>
              </div>
              {/* Mini progress bar */}
              <div className="h-1.5 rounded-full overflow-hidden flex" style={{ background: "rgba(255,255,255,0.05)" }}>
                <div style={{ width: `${(p.fullyStaffed / 7) * 100}%`, background: "#4ADE80", height: "100%" }} />
                <div style={{ width: `${(p.needsAttn / 7) * 100}%`, background: "#FACC15", height: "100%" }} />
                <div style={{ width: `${(p.under / 7) * 100}%`, background: "#FF4D7A", height: "100%" }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* HEATMAP */}
      <div className="rounded-2xl overflow-hidden"
        style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.1)" }}>
        <div className="px-4 py-3" style={{ borderBottom: "1px solid rgba(0,229,255,0.08)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>Weekly Coverage Heatmap</p>
          <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", marginTop: 1, ...F }}>Staff count per meal period · min required shown as denominator</p>
        </div>
        <div className="p-4 overflow-x-auto">
          <table className="w-full" style={{ minWidth: 540, borderCollapse: "separate", borderSpacing: "4px" }}>
            <thead>
              <tr>
                <th style={{ width: 100, textAlign: "left", paddingBottom: 4 }}>
                  <span style={{ fontSize: 9, color: "rgba(148,185,230,0.3)", textTransform: "uppercase", letterSpacing: "0.12em", ...F }}>Period</span>
                </th>
                {DAYS.map(d => (
                  <th key={d} style={{ textAlign: "center", paddingBottom: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "rgba(148,185,230,0.5)", ...F }}>{d}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatData.map((row, ri) => (
                <tr key={ri}>
                  <td className="pr-2" style={{ paddingBottom: 4 }}>
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontSize: 12 }}>{row.period.icon}</span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: row.period.color, ...F }}>{row.period.label}</span>
                    </div>
                    <span style={{ fontSize: 9, color: "rgba(148,185,230,0.35)", ...F }}>min {row.period.min} staff</span>
                  </td>
                  {row.cells.map((cell, ci) => (
                    <td key={ci} style={{ paddingBottom: 4 }}>
                      <HeatCell staff={cell.staff} min={cell.min} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Coverage by period bar */}
        <div className="rounded-2xl p-4" style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.1)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", marginBottom: 12, ...F }}>Coverage by Meal Period</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={barData} barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="period" tick={{ fontSize: 9, fill: "rgba(148,185,230,0.5)", fontFamily: "Inter" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: "rgba(148,185,230,0.4)", fontFamily: "Inter" }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Fully Staffed"   fill="#4ADE80" radius={[3,3,0,0]} />
              <Bar dataKey="Needs Attention" fill="#FACC15" radius={[3,3,0,0]} />
              <Bar dataKey="Understaffed"    fill="#FF4D7A" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Daily coverage radar */}
        <div className="rounded-2xl p-4" style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.1)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", marginBottom: 12, ...F }}>Daily Coverage Score</p>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="rgba(255,255,255,0.06)" />
              <PolarAngleAxis dataKey="day" tick={{ fontSize: 10, fill: "rgba(148,185,230,0.5)", fontFamily: "Inter" }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar name="Coverage" dataKey="score" stroke="#00E5FF" fill="#00E5FF" fillOpacity={0.1} strokeWidth={2} dot={{ r: 3, fill: "#00E5FF" }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Max Coverage Advisor */}
      <MaxCoverageAdvisor heatData={heatData} coverageScore={coverageScore} />
    </div>
  );
}