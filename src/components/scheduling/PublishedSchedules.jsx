/**
 * PublishedSchedules — View, compare, duplicate, archive, and export
 * all previously published weekly schedules.
 */
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays, startOfWeek } from "date-fns";
import { toast } from "sonner";
import {
  Eye, Copy, Archive, FileDown, GitCompare, RotateCcw,
  ChevronDown, ChevronRight, AlertTriangle, Clock,
  Users, DollarSign, TrendingUp, CheckCircle2, X, Loader2, Check
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

function hoursFromTimes(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

/* ─── Shift detail modal ──────────────────────────────────────── */
function ScheduleViewModal({ weekLabel, shifts, onClose }) {
  const DAYS_FULL = DAYS.map((d, i) => {
    const date = shifts[0] ? format(addDays(startOfWeek(new Date(shifts[0].week_start + "T00:00:00"), { weekStartsOn: 0 }), i), "yyyy-MM-dd") : null;
    return { label: d, date };
  });

  // group by employee
  const byEmployee = useMemo(() => {
    const map = {};
    shifts.forEach(s => {
      if (!map[s.employee_name]) map[s.employee_name] = {};
      if (!map[s.employee_name][s.date]) map[s.employee_name][s.date] = [];
      map[s.employee_name][s.date].push(s);
    });
    return map;
  }, [shifts]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-5xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh]"
        style={{ background: "#070F24", border: "1px solid rgba(0,229,255,0.2)", boxShadow: "0 0 60px rgba(0,229,255,0.1)" }}>
        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
          <div>
            <p style={{ fontSize: 15, fontWeight: 700, color: "#E2F0FF", ...F }}>Schedule — {weekLabel}</p>
            <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>{shifts.length} shifts</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)" }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>
        <div className="overflow-auto flex-1">
          <table className="w-full border-collapse" style={{ minWidth: 700 }}>
            <thead>
              <tr style={{ background: "rgba(8,18,42,0.9)", borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
                <th className="p-3 text-left" style={{ minWidth: 160, borderRight: "1px solid rgba(0,229,255,0.06)", fontSize: 10, color: "rgba(148,185,230,0.45)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Employee</th>
                {DAYS_FULL.map(d => (
                  <th key={d.label} className="p-2 text-center" style={{ minWidth: 90, borderRight: "1px solid rgba(0,229,255,0.06)", fontSize: 10, color: "rgba(148,185,230,0.45)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{d.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(byEmployee).map(([empName, days]) => (
                <tr key={empName} style={{ borderBottom: "1px solid rgba(0,229,255,0.05)" }}>
                  <td className="p-3" style={{ borderRight: "1px solid rgba(0,229,255,0.06)", fontSize: 12, fontWeight: 600, color: "#E2F0FF", ...F }}>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{ background: "linear-gradient(135deg,#0066ff,#00cfff)", color: "#fff" }}>
                        {empName.split(' ').map(n => n[0]).join('').slice(0,2)}
                      </div>
                      {empName}
                    </div>
                  </td>
                  {DAYS_FULL.map(d => {
                    const cellShifts = days[d.date] || [];
                    return (
                      <td key={d.label} className="p-1.5 align-top" style={{ borderRight: "1px solid rgba(0,229,255,0.06)", minHeight: 60 }}>
                        {cellShifts.map((s, i) => (
                          <div key={i} className="px-1.5 py-1 rounded-md mb-0.5"
                            style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.2)" }}>
                            <p style={{ fontSize: 10, fontWeight: 700, color: "#E2F0FF", ...F }}>{s.start_time?.slice(0,5)}–{s.end_time?.slice(0,5)}</p>
                            {s.role && <p style={{ fontSize: 9, color: "rgba(148,185,230,0.5)", ...F }}>{s.role}</p>}
                          </div>
                        ))}
                        {cellShifts.length === 0 && <p style={{ fontSize: 9, color: "rgba(148,185,230,0.2)", padding: "6px 4px", ...F }}>Off</p>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Compare modal ───────────────────────────────────────────── */
function CompareModal({ versionA, versionB, shiftsA, shiftsB, onClose }) {
  const employees = useMemo(() => {
    const names = new Set([...shiftsA.map(s => s.employee_name), ...shiftsB.map(s => s.employee_name)]);
    return [...names];
  }, [shiftsA, shiftsB]);

  function getHoursForEmp(shifts, name) {
    return shifts.filter(s => s.employee_name === name).reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-3xl rounded-2xl overflow-hidden flex flex-col max-h-[85vh]"
        style={{ background: "#070F24", border: "1px solid rgba(167,139,250,0.3)", boxShadow: "0 0 60px rgba(167,139,250,0.1)" }}>
        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(167,139,250,0.15)" }}>
          <div className="flex items-center gap-2">
            <GitCompare style={{ width: 16, height: 16, color: "#A78BFA" }} />
            <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>Version Comparison</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)" }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>
        {/* Header labels */}
        <div className="grid grid-cols-3 divide-x px-0" style={{ divideColor: "rgba(255,255,255,0.05)", background: "rgba(8,18,42,0.8)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="p-3 text-center" style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>Employee</div>
          <div className="p-3 text-center" style={{ fontSize: 12, fontWeight: 700, color: "#38BDF8", ...F }}>v{versionA.version} — {versionA.weekLabel}</div>
          <div className="p-3 text-center" style={{ fontSize: 12, fontWeight: 700, color: "#A78BFA", ...F }}>v{versionB.version} — {versionB.weekLabel}</div>
        </div>
        <div className="overflow-y-auto flex-1 divide-y" style={{ divideColor: "rgba(255,255,255,0.04)" }}>
          {employees.map(name => {
            const hA = getHoursForEmp(shiftsA, name);
            const hB = getHoursForEmp(shiftsB, name);
            const diff = hB - hA;
            return (
              <div key={name} className="grid grid-cols-3 divide-x items-center" style={{ divideColor: "rgba(255,255,255,0.04)" }}>
                <div className="p-3 flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold"
                    style={{ background: "linear-gradient(135deg,#0066ff,#00cfff)", color: "#fff" }}>
                    {name.split(' ').map(n => n[0]).join('').slice(0,2)}
                  </div>
                  <span style={{ fontSize: 12, color: "#E2F0FF", ...F }}>{name}</span>
                </div>
                <div className="p-3 text-center">
                  <span style={{ fontSize: 14, fontWeight: 700, color: hA > 0 ? "#38BDF8" : "rgba(148,185,230,0.25)", ...F }}>{hA > 0 ? `${hA.toFixed(1)}h` : "Off"}</span>
                </div>
                <div className="p-3 text-center flex items-center justify-center gap-2">
                  <span style={{ fontSize: 14, fontWeight: 700, color: hB > 0 ? "#A78BFA" : "rgba(148,185,230,0.25)", ...F }}>{hB > 0 ? `${hB.toFixed(1)}h` : "Off"}</span>
                  {diff !== 0 && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: diff > 0 ? "#4ADE80" : "#FF4D7A", ...F }}>
                      {diff > 0 ? "+" : ""}{diff.toFixed(1)}h
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {/* Summary row */}
        <div className="grid grid-cols-3 divide-x px-0 shrink-0" style={{ divideColor: "rgba(255,255,255,0.05)", background: "rgba(8,18,42,0.9)", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="p-3 text-center" style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Total</div>
          <div className="p-3 text-center" style={{ fontSize: 15, fontWeight: 800, color: "#38BDF8", ...F }}>
            {shiftsA.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0).toFixed(0)}h
          </div>
          <div className="p-3 text-center" style={{ fontSize: 15, fontWeight: 800, color: "#A78BFA", ...F }}>
            {shiftsB.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0).toFixed(0)}h
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main ────────────────────────────────────────────────────── */
export default function PublishedSchedules() {
  const qc = useQueryClient();
  const [viewShifts, setViewShifts] = useState(null); // { weekLabel, shifts }
  const [compareA, setCompareA] = useState(null);
  const [compareB, setCompareB] = useState(null);
  const [compareShiftsA, setCompareShiftsA] = useState([]);
  const [compareShiftsB, setCompareShiftsB] = useState([]);
  const [comparingId, setComparingId] = useState(null); // picking the 2nd version
  const [loadingAction, setLoadingAction] = useState(null); // "dup-id" | "arch-id"

  // Load ALL published shifts grouped by week_start
  const { data: publishedShifts = [], isLoading } = useQuery({
    queryKey: ["schedule-shifts-published"],
    queryFn: () => base44.entities.ScheduleShift.filter({ status: "published" }),
    staleTime: 1000 * 60 * 5,
  });

  // Build version map: group by week_start, sort desc
  const versions = useMemo(() => {
    const map = {};
    publishedShifts.forEach(s => {
      const key = s.week_start;
      if (!key) return;
      if (!map[key]) map[key] = { week_start: key, shifts: [], publishedAt: s.published_at, publishedBy: s.published_by };
      map[key].shifts.push(s);
      // keep latest published_at
      if (s.published_at && (!map[key].publishedAt || s.published_at > map[key].publishedAt)) {
        map[key].publishedAt = s.published_at;
        map[key].publishedBy = s.published_by;
      }
    });
    return Object.values(map)
      .sort((a, b) => (b.week_start > a.week_start ? 1 : -1))
      .map((v, i, arr) => ({
        ...v,
        version: arr.length - i,
        weekLabel: (() => {
          const d = new Date(v.week_start + "T00:00:00");
          const end = addDays(d, 6);
          return `${format(d, "MMM d")} – ${format(end, "MMM d, yyyy")}`;
        })(),
        totalHours: v.shifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0),
        totalCost: v.shifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time) * (s.hourly_rate || 0), 0),
        employeeCount: new Set(v.shifts.map(s => s.employee_name)).size,
      }));
  }, [publishedShifts]);

  // Duplicate (copy) a week's shifts as new drafts for the same week
  async function handleDuplicate(v) {
    setLoadingAction(`dup-${v.week_start}`);
    const nextWeekStart = format(addDays(new Date(v.week_start + "T00:00:00"), 7), "yyyy-MM-dd");
    await Promise.all(v.shifts.map(s => {
      const { id, created_date, updated_date, published_at, published_by, ...rest } = s;
      const dayOffset = DAYS.indexOf(format(new Date(s.date + "T00:00:00"), "EEE").slice(0,3));
      const newDate = format(addDays(new Date(nextWeekStart + "T00:00:00"), dayOffset < 0 ? 0 : dayOffset), "yyyy-MM-dd");
      return base44.entities.ScheduleShift.create({ ...rest, date: newDate, week_start: nextWeekStart, status: "draft", published_at: null, published_by: null });
    }));
    qc.invalidateQueries({ queryKey: ["schedule-shifts"] });
    qc.invalidateQueries({ queryKey: ["schedule-shifts-published"] });
    toast.success(`Duplicated ${v.shifts.length} shifts to week of ${nextWeekStart}`);
    setLoadingAction(null);
  }

  // Archive (cancel) a week's published shifts
  async function handleArchive(v) {
    setLoadingAction(`arch-${v.week_start}`);
    await Promise.all(v.shifts.map(s => base44.entities.ScheduleShift.update(s.id, { ...s, status: "cancelled" })));
    qc.invalidateQueries({ queryKey: ["schedule-shifts-published"] });
    toast.success(`Archived schedule for week of ${v.weekLabel}`);
    setLoadingAction(null);
  }

  // Restore — republish all shifts in a week
  async function handleRestore(v) {
    setLoadingAction(`restore-${v.week_start}`);
    await Promise.all(v.shifts.map(s => base44.entities.ScheduleShift.update(s.id, { ...s, status: "draft" })));
    qc.invalidateQueries({ queryKey: ["schedule-shifts-published"] });
    toast.success(`Restored ${v.shifts.length} shifts to draft`);
    setLoadingAction(null);
  }

  // Export to PDF (basic print)
  function handleExport(v) {
    const rows = v.shifts.map(s => `${s.employee_name} | ${s.role || ""} | ${s.date} | ${s.start_time?.slice(0,5) || ""}–${s.end_time?.slice(0,5) || ""} | ${hoursFromTimes(s.start_time, s.end_time).toFixed(1)}h`).join("\n");
    const content = `Schedule: ${v.weekLabel}\nPublished: ${v.publishedAt ? format(new Date(v.publishedAt), "MMM d, yyyy h:mm a") : "—"}\nTotal Hours: ${v.totalHours.toFixed(0)}h\n\nEmployee | Role | Date | Time | Hours\n${rows}`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schedule-${v.week_start}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Schedule exported");
  }

  // Compare: pick first version
  function startCompare(v) {
    setComparingId(v.week_start);
    setCompareA(v);
    setCompareShiftsA(v.shifts);
  }
  // Compare: pick second version
  function finishCompare(v) {
    setCompareB(v);
    setCompareShiftsB(v.shifts);
    setComparingId(null);
  }

  const btnStyle = (color) => ({
    display: "flex", alignItems: "center", gap: 5, padding: "5px 11px",
    borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: "pointer",
    background: `${color}12`, border: `1px solid ${color}25`, color,
    transition: "all 0.15s", ...F,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 style={{ width: 24, height: 24, color: "#00E5FF", animation: "spin 1s linear infinite" }} />
      </div>
    );
  }

  return (
    <div className="space-y-4" style={{ ...F }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Published Schedules</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.45)", ...F, marginTop: 2 }}>
            {versions.length} published week{versions.length !== 1 ? "s" : ""} · Click <GitCompare style={{ width: 11, height: 11, display: "inline", marginBottom: 1 }} /> Compare to diff two versions
          </p>
        </div>
        {comparingId && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.3)" }}>
            <GitCompare style={{ width: 14, height: 14, color: "#A78BFA" }} />
            <span style={{ fontSize: 12, color: "#A78BFA", ...F }}>Pick a second version to compare…</span>
            <button onClick={() => setComparingId(null)} style={{ color: "rgba(148,185,230,0.5)", marginLeft: 4 }}>
              <X style={{ width: 12, height: 12 }} />
            </button>
          </div>
        )}
      </div>

      {versions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-28 rounded-3xl"
          style={{ background: "rgba(14,23,45,0.5)", border: "1px solid rgba(0,229,255,0.08)" }}>
          <Eye style={{ width: 36, height: 36, color: "rgba(0,229,255,0.2)", marginBottom: 12 }} />
          <p style={{ fontSize: 16, fontWeight: 700, color: "#E2F0FF", ...F }}>No published schedules yet</p>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, marginTop: 6 }}>
            Publish a schedule from the Create Schedule tab and it will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {versions.map((v) => {
            const isLoadingDup = loadingAction === `dup-${v.week_start}`;
            const isLoadingArch = loadingAction === `arch-${v.week_start}`;
            const isLoadingRes = loadingAction === `restore-${v.week_start}`;
            const isPickingCompare = comparingId && comparingId !== v.week_start;
            const isSelected = comparingId === v.week_start;

            return (
              <div key={v.week_start}
                className="rounded-2xl overflow-hidden transition-all"
                style={{
                  background: "rgba(8,18,42,0.75)",
                  border: isSelected
                    ? "1px solid rgba(167,139,250,0.6)"
                    : isPickingCompare
                    ? "1px solid rgba(167,139,250,0.25)"
                    : "1px solid rgba(0,229,255,0.1)",
                  boxShadow: isSelected ? "0 0 20px rgba(167,139,250,0.15)" : "none",
                }}>

                {/* Version banner */}
                <div className="flex flex-wrap items-center gap-3 px-4 py-3"
                  style={{ borderBottom: "1px solid rgba(0,229,255,0.07)", background: "rgba(5,11,30,0.6)" }}>
                  {/* Version badge */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="px-2 py-0.5 rounded-md"
                      style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.25)" }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#00E5FF", letterSpacing: "0.1em", ...F }}>v{v.version}</span>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>{v.weekLabel}</span>
                  </div>

                  <div className="h-4 w-px" style={{ background: "rgba(0,229,255,0.1)" }} />

                  {/* Meta */}
                  <div className="flex flex-wrap items-center gap-3 text-xs flex-1">
                    <div className="flex items-center gap-1.5" style={{ color: "rgba(148,185,230,0.5)" }}>
                      <CheckCircle2 style={{ width: 11, height: 11, color: "#4ADE80" }} />
                      <span style={{ ...F }}>Published {v.publishedAt ? format(new Date(v.publishedAt), "MMM d, yyyy · h:mm a") : "—"}</span>
                    </div>
                    {v.publishedBy && (
                      <div className="flex items-center gap-1.5" style={{ color: "rgba(148,185,230,0.5)" }}>
                        <Users style={{ width: 11, height: 11 }} />
                        <span style={{ ...F }}>by {v.publishedBy}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* KPI row */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-0 divide-x"
                  style={{ divideColor: "rgba(0,229,255,0.06)", borderBottom: "1px solid rgba(0,229,255,0.07)" }}>
                  {[
                    { label: "Shifts",      value: v.shifts.length,           color: "#38BDF8", icon: Eye },
                    { label: "Total Hours", value: `${v.totalHours.toFixed(0)}h`, color: "#4ADE80", icon: Clock },
                    { label: "Employees",   value: v.employeeCount,           color: "#A78BFA", icon: Users },
                    { label: "Labor Cost",  value: v.totalCost > 0 ? `$${v.totalCost.toFixed(0)}` : "—", color: "#FACC15", icon: DollarSign },
                    { label: "Labor %",     value: "—", color: "#FF4D7A", icon: TrendingUp },
                  ].map(k => {
                    const Icon = k.icon;
                    return (
                      <div key={k.label} className="px-4 py-3 flex flex-col gap-0.5">
                        <div className="flex items-center gap-1.5">
                          <Icon style={{ width: 11, height: 11, color: k.color }} />
                          <span style={{ fontSize: 9, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{k.label}</span>
                        </div>
                        <span style={{ fontSize: 18, fontWeight: 800, color: k.color, lineHeight: 1.1, ...F }}>{k.value}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Actions row — primary actions prominent, secondary smaller */}
                <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                  {/* PRIMARY: View */}
                  <button onClick={() => setViewShifts({ weekLabel: v.weekLabel, shifts: v.shifts })}
                    className="flex items-center gap-1.5 rounded-xl font-bold transition-all hover:opacity-90"
                    style={{ background: "rgba(0,229,255,0.14)", border: "1px solid rgba(0,229,255,0.3)", color: "#00E5FF", padding: "6px 14px", fontSize: 12, ...F }}>
                    <Eye style={{ width: 13, height: 13 }} /> View Schedule
                  </button>

                  {/* PRIMARY: Copy to next week */}
                  <button onClick={() => handleDuplicate(v)} disabled={!!isLoadingDup}
                    className="flex items-center gap-1.5 rounded-xl font-bold transition-all hover:opacity-90 disabled:opacity-40"
                    style={{ background: "rgba(74,222,128,0.14)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", padding: "6px 14px", fontSize: 12, ...F }}>
                    {isLoadingDup ? <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} /> : <Copy style={{ width: 12, height: 12 }} />}
                    Copy to Next Week
                  </button>

                  {/* SECONDARY: Export */}
                  <button onClick={() => handleExport(v)}
                    style={btnStyle("#A78BFA")}>
                    <FileDown style={{ width: 11, height: 11 }} /> Export
                  </button>

                  {/* SECONDARY: Restore */}
                  <button onClick={() => handleRestore(v)} disabled={!!isLoadingRes}
                    style={btnStyle("#FACC15")}>
                    {isLoadingRes ? <Loader2 style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <RotateCcw style={{ width: 11, height: 11 }} />}
                    Revert to Draft
                  </button>

                  {/* SECONDARY: Archive — right-aligned, dimmer */}
                  <button onClick={() => handleArchive(v)} disabled={!!isLoadingArch}
                    style={{ ...btnStyle("#FF4D7A"), opacity: 0.6 }}>
                    {isLoadingArch ? <Loader2 style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <Archive style={{ width: 11, height: 11 }} />}
                    Archive
                  </button>

                  {/* Compare */}
                  {!comparingId ? (
                    <button onClick={() => startCompare(v)}
                      style={{ ...btnStyle("#F472B6"), marginLeft: "auto" }}>
                      <GitCompare style={{ width: 11, height: 11 }} /> Compare
                    </button>
                  ) : comparingId !== v.week_start ? (
                    <button onClick={() => finishCompare(v)}
                      style={{ ...btnStyle("#A78BFA"), marginLeft: "auto", boxShadow: "0 0 12px rgba(167,139,250,0.4)" }}>
                      <GitCompare style={{ width: 11, height: 11 }} /> Compare with v{v.version}
                    </button>
                  ) : (
                    <span style={{ fontSize: 11, color: "#A78BFA", marginLeft: "auto", ...F }}>← Pick another version</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {viewShifts && (
        <ScheduleViewModal weekLabel={viewShifts.weekLabel} shifts={viewShifts.shifts} onClose={() => setViewShifts(null)} />
      )}
      {compareA && compareB && (
        <CompareModal
          versionA={compareA}
          versionB={compareB}
          shiftsA={compareShiftsA}
          shiftsB={compareShiftsB}
          onClose={() => { setCompareA(null); setCompareB(null); }}
        />
      )}
    </div>
  );
}