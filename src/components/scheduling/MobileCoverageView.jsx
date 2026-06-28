/**
 * MobileCoverageView — Premium mobile scheduling experience
 * Inspired by Linear, Notion Mobile, Arc, Apple design language.
 *
 * Hierarchy:
 *   1. Week Summary (single strip — hours / gaps / drafts)
 *   2. Coverage Status (7 day rows, generous whitespace)
 *   3. Day Detail Sheet (staffing needs + actions)
 *   4. Bottom action bar (Max AI + Publish)
 */
import { useState, useMemo } from "react";
import { format } from "date-fns";
import {
  CheckCircle2, AlertTriangle, XCircle, Plus, ChevronRight,
  Users, Zap, Bell, Loader2, X, Pencil, Trash2, Copy,
  ChevronDown, BarChart2, Sparkles, TrendingUp, Clock, UserCheck
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const MIN_COVERAGE = 3;

function hoursFromTimes(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

function fmtTime(t) { return t?.slice(0, 5) || ""; }

function getCoverageStatus(count) {
  if (count === 0) return "empty";
  if (count < MIN_COVERAGE) return "low";
  if (count < MIN_COVERAGE + 2) return "ok";
  return "good";
}

const STATUS = {
  empty: { color: "#FF4D7A", icon: XCircle,       label: "No staff" },
  low:   { color: "#FACC15", icon: AlertTriangle,  label: "Under-staffed" },
  ok:    { color: "#00E5FF", icon: CheckCircle2,   label: "OK" },
  good:  { color: "#4ADE80", icon: CheckCircle2,   label: "Covered" },
};

const ROLE_COLORS = {
  server:    "#7DD3FC",
  bartender: "#C4B5FD",
  host:      "#86EFAC",
  cook:      "#FCA5A5",
  manager:   "#FDE68A",
  default:   "#94A3B8",
};

function roleColor(role) {
  return ROLE_COLORS[(role || "").toLowerCase().split(" ")[0]] || ROLE_COLORS.default;
}

/* ─── Shift Action Sheet ─────────────────────────────────────────── */
function ShiftActionSheet({ shift, onClose, onEdit, onDuplicate, onDelete }) {
  const color = roleColor(shift.role);
  const hrs = hoursFromTimes(shift.start_time, shift.end_time);
  const initials = (shift.employee_name || "?").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="fixed inset-0 z-[70] flex items-end"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(12px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full rounded-t-[28px] overflow-hidden" style={{ background: "#0A1628" }}>

        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-9 h-[3px] rounded-full" style={{ background: "rgba(255,255,255,0.12)" }} />
        </div>

        {/* Identity */}
        <div className="flex items-center gap-4 px-6 pb-6 pt-2">
          <div className="w-11 h-11 rounded-full flex items-center justify-center font-semibold text-sm shrink-0"
            style={{ background: `${color}18`, color, border: `1.5px solid ${color}35` }}>
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize: 17, fontWeight: 700, color: "#F0F8FF", ...F }}>
              {shift.employee_name || "Open Shift"}
            </p>
            <p style={{ fontSize: 13, color: "rgba(148,185,230,0.55)", ...F }}>
              {shift.role || "Shift"} · {fmtTime(shift.start_time)}–{fmtTime(shift.end_time)} · {hrs.toFixed(1)}h
            </p>
          </div>
          <button onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full shrink-0"
            style={{ background: "rgba(255,255,255,0.06)" }}>
            <X style={{ width: 15, height: 15, color: "rgba(148,185,230,0.5)" }} />
          </button>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-3 gap-3 px-6 pb-10">
          {[
            { icon: Pencil, label: "Edit",      color: "#60A5FA", action: () => { onEdit(shift); onClose(); } },
            { icon: Copy,   label: "Duplicate", color: "#A78BFA", action: () => { onDuplicate(shift); onClose(); } },
            { icon: Trash2, label: "Delete",    color: "#F87171", action: () => { if (window.confirm("Delete this shift?")) { onDelete(shift.id); onClose(); } } },
          ].map(a => (
            <button key={a.label} onClick={a.action}
              className="flex flex-col items-center gap-2.5 py-5 rounded-2xl active:scale-95 transition-transform"
              style={{ background: `${a.color}0D` }}>
              <a.icon style={{ width: 20, height: 20, color: a.color }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: a.color, ...F }}>{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Day Detail Sheet ───────────────────────────────────────────── */
function DayDetailSheet({ day, shifts, employees, onClose, onAddShift, onEditShift, onDuplicateShift, onDeleteShift }) {
  const [actionShift, setActionShift] = useState(null);
  const dayShifts = shifts.filter(s => s.date === day.date);
  const totalHrs = dayShifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0);
  const status = getCoverageStatus(dayShifts.length);
  const sc = STATUS[status];
  const StatusIcon = sc.icon;
  const gapCount = Math.max(0, MIN_COVERAGE - dayShifts.length);

  const scheduledNames = new Set(dayShifts.map(s => s.employee_name));
  const available = employees
    .filter(e => !scheduledNames.has(e.display_name || `${e.first_name} ${e.last_name}`))
    .slice(0, 4);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end"
        style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(14px)" }}
        onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="w-full rounded-t-[28px] flex flex-col"
          style={{ background: "#0A1628", maxHeight: "88vh" }}>

          {/* Handle */}
          <div className="flex justify-center pt-3 pb-1 shrink-0">
            <div className="w-9 h-[3px] rounded-full" style={{ background: "rgba(255,255,255,0.12)" }} />
          </div>

          {/* Header */}
          <div className="flex items-center gap-4 px-6 pt-3 pb-5 shrink-0">
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 22, fontWeight: 700, color: "#F0F8FF", letterSpacing: "-0.02em", ...F }}>
                {format(new Date(day.date + "T12:00:00"), "EEEE")}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <StatusIcon style={{ width: 12, height: 12, color: sc.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: sc.color, fontWeight: 500, ...F }}>{sc.label}</span>
                <span style={{ fontSize: 13, color: "rgba(148,185,230,0.4)", ...F }}>
                  · {dayShifts.length} staff · {totalHrs.toFixed(0)}h
                </span>
              </div>
            </div>
            <button onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-full shrink-0"
              style={{ background: "rgba(255,255,255,0.06)" }}>
              <X style={{ width: 16, height: 16, color: "rgba(148,185,230,0.5)" }} />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="overflow-y-auto flex-1 px-6 space-y-6 pb-4">

            {/* Gap alert — only when needed */}
            {gapCount > 0 && (
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
                style={{ background: "rgba(248,113,113,0.07)" }}>
                <AlertTriangle style={{ width: 15, height: 15, color: "#F87171", flexShrink: 0 }} />
                <p style={{ fontSize: 13, color: "#F87171", fontWeight: 500, ...F }}>
                  {gapCount} position{gapCount > 1 ? "s" : ""} still needed
                </p>
              </div>
            )}

            {/* Scheduled */}
            {dayShifts.length > 0 && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: "rgba(148,185,230,0.35)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 14, ...F }}>
                  Scheduled
                </p>
                <div className="space-y-3">
                  {dayShifts.map(s => {
                    const c = roleColor(s.role);
                    const initials = (s.employee_name || "?").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                    const hrs = hoursFromTimes(s.start_time, s.end_time);
                    return (
                      <button key={s.id} onClick={() => setActionShift(s)}
                        className="w-full flex items-center gap-4 active:opacity-70 transition-opacity text-left">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                          style={{ background: `${c}18`, color: c }}>
                          {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p style={{ fontSize: 15, fontWeight: 600, color: "#F0F8FF", ...F }} className="truncate">
                            {s.employee_name || "Open Shift"}
                          </p>
                          <p style={{ fontSize: 13, color: "rgba(148,185,230,0.5)", ...F }}>
                            {fmtTime(s.start_time)}–{fmtTime(s.end_time)} · {hrs.toFixed(1)}h
                          </p>
                        </div>
                        {s.status === "draft" && (
                          <span style={{ fontSize: 10, fontWeight: 600, color: "#FACC15", ...F }}>Draft</span>
                        )}
                        <ChevronRight style={{ width: 14, height: 14, color: "rgba(148,185,230,0.2)", flexShrink: 0 }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Available employees */}
            {gapCount > 0 && available.length > 0 && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: "rgba(148,185,230,0.35)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 14, ...F }}>
                  Available to add
                </p>
                <div className="space-y-3">
                  {available.map(e => {
                    const name = e.display_name || `${e.first_name} ${e.last_name}`;
                    const initials = name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                    return (
                      <button key={e.id}
                        onClick={() => onAddShift({ employee_name: name, date: day.date })}
                        className="w-full flex items-center gap-4 active:opacity-70 transition-opacity text-left">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                          style={{ background: "rgba(0,229,255,0.08)", color: "rgba(0,229,255,0.7)" }}>
                          {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p style={{ fontSize: 15, fontWeight: 600, color: "#F0F8FF", ...F }} className="truncate">{name}</p>
                          <p style={{ fontSize: 13, color: "rgba(148,185,230,0.45)", ...F }}>
                            {e.position_ids?.[0] || "Team Member"}
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: "rgba(0,229,255,0.1)" }}>
                          <Plus style={{ width: 15, height: 15, color: "#00E5FF" }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Empty state */}
            {dayShifts.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10">
                <Users style={{ width: 28, height: 28, color: "rgba(148,185,230,0.15)", marginBottom: 12 }} />
                <p style={{ fontSize: 15, fontWeight: 600, color: "rgba(148,185,230,0.5)", ...F }}>No shifts yet</p>
              </div>
            )}
          </div>

          {/* CTA */}
          <div className="px-6 pt-4 pb-10 shrink-0">
            <button
              onClick={() => onAddShift({ employee_name: "", date: day.date })}
              className="w-full flex items-center justify-center gap-2.5 py-4 rounded-2xl active:scale-[0.98] transition-transform font-semibold"
              style={{ background: "rgba(0,229,255,0.09)", color: "#00E5FF", fontSize: 15, ...F }}>
              <Plus style={{ width: 17, height: 17 }} />
              Add shift for {format(new Date(day.date + "T12:00:00"), "EEEE")}
            </button>
          </div>
        </div>
      </div>

      {actionShift && (
        <ShiftActionSheet
          shift={actionShift}
          onClose={() => setActionShift(null)}
          onEdit={onEditShift}
          onDuplicate={onDuplicateShift}
          onDelete={onDeleteShift}
        />
      )}
    </>
  );
}

/* ─── Flagship Command Header ────────────────────────────────────── */
function WeekSummaryStrip({ allShifts, weekDays }) {
  const totalStaff = allShifts.length;
  const totalHrs = allShifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0);
  const draftCount = allShifts.filter(s => s.status === "draft").length;
  const gapDays = weekDays.filter(d => allShifts.filter(s => s.date === d.date).length < MIN_COVERAGE).length;
  const totalCost = allShifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
  const weekLabel = weekDays.length > 0
    ? `${format(new Date(weekDays[0].date + "T12:00:00"), "MMM d")} – ${format(new Date(weekDays[6].date + "T12:00:00"), "MMM d, yyyy")}`
    : "";

  // Overall health score (0–100)
  const coveredDays = weekDays.filter(d => allShifts.filter(s => s.date === d.date).length >= MIN_COVERAGE).length;
  const healthScore = Math.round((coveredDays / 7) * 100);
  const healthColor = healthScore >= 80 ? "#4ADE80" : healthScore >= 50 ? "#FACC15" : "#F87171";
  const healthLabel = healthScore >= 80 ? "Healthy" : healthScore >= 50 ? "At Risk" : "Critical";

  return (
    <div className="mb-7">
      {/* Hero card */}
      <div className="rounded-3xl overflow-hidden mb-4"
        style={{
          background: "linear-gradient(145deg, rgba(10,20,50,0.97) 0%, rgba(6,12,32,0.99) 100%)",
          border: "1px solid rgba(255,255,255,0.07)",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.05) inset",
        }}>

        {/* Top glow strip */}
        <div className="h-px w-full"
          style={{ background: `linear-gradient(90deg, transparent, ${healthColor}60, transparent)` }} />

        <div className="px-5 pt-5 pb-5">
          {/* Week label + health badge */}
          <div className="flex items-center justify-between mb-5">
            <div>
              <p style={{ fontSize: 11, fontWeight: 600, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.14em", ...F }}>
                Week of
              </p>
              <p style={{ fontSize: 15, fontWeight: 700, color: "#F0F8FF", marginTop: 2, ...F }}>
                {weekLabel}
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-2 rounded-2xl"
              style={{ background: `${healthColor}0F`, border: `1px solid ${healthColor}30` }}>
              <div className="w-2 h-2 rounded-full" style={{ background: healthColor, boxShadow: `0 0 8px ${healthColor}` }} />
              <div>
                <p style={{ fontSize: 14, fontWeight: 800, color: healthColor, lineHeight: 1, ...F }}>{healthScore}%</p>
                <p style={{ fontSize: 9, color: healthColor, opacity: 0.7, fontWeight: 600, letterSpacing: "0.08em", ...F }}>{healthLabel}</p>
              </div>
            </div>
          </div>

          {/* Health progress bar */}
          <div className="rounded-full overflow-hidden mb-5" style={{ height: 4, background: "rgba(255,255,255,0.06)" }}>
            <div className="h-full rounded-full transition-all"
              style={{
                width: `${healthScore}%`,
                background: `linear-gradient(90deg, ${healthColor}99, ${healthColor})`,
                boxShadow: `0 0 8px ${healthColor}80`,
              }} />
          </div>

          {/* 4-metric row */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Staff",   value: totalStaff,            color: "#60A5FA", sub: "scheduled" },
              { label: "Hours",   value: `${totalHrs.toFixed(0)}h`, color: "#A78BFA", sub: "this week" },
              { label: "Open",    value: gapDays,               color: gapDays > 0 ? "#F87171" : "#4ADE80", sub: "positions" },
              { label: "Drafts",  value: draftCount,            color: draftCount > 0 ? "#FACC15" : "rgba(148,185,230,0.3)", sub: "unpublished" },
            ].map(m => (
              <div key={m.label} className="rounded-2xl px-2 py-3 text-center"
                style={{ background: "rgba(255,255,255,0.04)" }}>
                <p style={{ fontSize: 22, fontWeight: 800, color: m.color, letterSpacing: "-0.03em", lineHeight: 1, ...F }}>
                  {m.value}
                </p>
                <p style={{ fontSize: 9, color: "rgba(148,185,230,0.45)", marginTop: 4, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", ...F }}>
                  {m.label}
                </p>
              </div>
            ))}
          </div>

          {/* Labor cost footer — only when data present */}
          {totalCost > 0 && (
            <div className="flex items-center justify-between mt-4 pt-4"
              style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              <span style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F }}>Est. labor cost</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#4ADE80", ...F }}>${totalCost.toLocaleString("en-US", { maximumFractionDigits: 0 })}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Max Critical Gap Banner ────────────────────────────────────── */
function MaxCriticalBanner({ weekDays, allShifts, onBuildWithMax }) {
  const totalOpen = weekDays.reduce((acc, day) => {
    const count = allShifts.filter(s => s.date === day.date).length;
    return acc + Math.max(0, MIN_COVERAGE - count);
  }, 0);

  if (totalOpen === 0) return null;

  return (
    <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl mb-5"
      style={{
        background: "linear-gradient(135deg, rgba(248,113,113,0.07), rgba(14,23,45,0.9))",
        border: "1px solid rgba(248,113,113,0.25)",
        boxShadow: "0 2px 16px rgba(248,113,113,0.08)",
      }}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.25)" }}>
        <Zap style={{ width: 16, height: 16, color: "#F87171" }} />
      </div>
      <div className="flex-1 min-w-0">
        <p style={{ fontSize: 13, fontWeight: 600, color: "#F87171", ...F }}>
          {totalOpen} open position{totalOpen > 1 ? "s" : ""} detected this week.
        </p>
        <p style={{ fontSize: 11, color: "rgba(148,185,230,0.45)", ...F }}>
          Tap Ask MAX to auto-fill available employees.
        </p>
      </div>
      <button onClick={onBuildWithMax}
        className="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 active:scale-95 transition-transform"
        style={{ background: "rgba(248,113,113,0.15)", color: "#F87171", border: "1px solid rgba(248,113,113,0.3)", ...F }}>
        Ask MAX
      </button>
    </div>
  );
}

// Common positions to check for coverage — derive from scheduled shifts or fall back to defaults
const COMMON_POSITIONS = ["Host", "Server", "Bartender", "Cook", "Manager"];

function getMissingPositions(dayShifts) {
  const covered = new Set(dayShifts.map(s => (s.role || s.position_name || "").trim()).filter(Boolean));
  // Return positions that appear in defaults but have no scheduled shift
  return COMMON_POSITIONS.filter(p => ![...covered].some(c => c.toLowerCase().includes(p.toLowerCase())));
}

/* ─── Max Insights ───────────────────────────────────────────────── */
function buildInsights(weekDays, allShifts, employees, draftCount) {
  const insights = [];
  const today = format(new Date(), "yyyy-MM-dd");

  const totalCost = allShifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
  const publishedCost = allShifts.filter(s => s.status === "published").reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
  const draftCost = allShifts.filter(s => s.status === "draft").reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);

  // 1. Labor cost impact of publishing
  if (draftCount > 0 && draftCost > 0 && publishedCost > 0) {
    const pct = ((draftCost / publishedCost) * 100).toFixed(1);
    insights.push({
      type: "labor",
      icon: TrendingUp,
      color: "#FACC15",
      text: `Publishing ${draftCount} drafts will increase labor cost by ${pct}% ($${draftCost.toFixed(0)}).`,
      cta: null,
    });
  } else if (draftCount > 0) {
    insights.push({
      type: "labor",
      icon: Bell,
      color: "#FACC15",
      text: `${draftCount} draft shift${draftCount > 1 ? "s are" : " is"} ready to publish — staff won't see them until you do.`,
      cta: null,
    });
  }

  // 2. Per-day gap recommendations
  weekDays.forEach(day => {
    const dayShifts = allShifts.filter(s => s.date === day.date);
    const gapCount = Math.max(0, MIN_COVERAGE - dayShifts.length);
    if (gapCount === 0) return;

    const dayLabel = day.date === today ? "Today" : format(new Date(day.date + "T12:00:00"), "EEEE");
    const scheduledNames = new Set(dayShifts.map(s => s.employee_name));
    const missing = getMissingPositions(dayShifts);

    // Pick the first available unscheduled employee as recommendation
    const candidate = employees.find(e => {
      const name = e.display_name || `${e.first_name} ${e.last_name}`;
      return !scheduledNames.has(name);
    });

    // Check overtime risk for that candidate
    const candidateWeekHrs = candidate
      ? allShifts.filter(s => s.employee_name === (candidate.display_name || `${candidate.first_name} ${candidate.last_name}`))
          .reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0)
      : 0;
    const overtimeRisk = candidateWeekHrs > 36;

    if (candidate && missing.length > 0) {
      const name = candidate.display_name || `${candidate.first_name} ${candidate.last_name}`;
      const pos = missing[0];
      insights.push({
        type: "recommend",
        icon: UserCheck,
        color: "#60A5FA",
        text: `MAX recommends ${name} for ${dayLabel}'s ${pos} shift.${overtimeRisk ? " ⚠ OT risk — already at " + candidateWeekHrs.toFixed(0) + "h this week." : ""}`,
        cta: null,
        day,
      });
    } else {
      insights.push({
        type: "gap",
        icon: AlertTriangle,
        color: "#F87171",
        text: `${dayLabel} is critically understaffed — ${gapCount} open position${gapCount > 1 ? "s" : ""} need${gapCount === 1 ? "s" : ""} to be filled.`,
        cta: null,
        day,
      });
    }
  });

  // 3. Understaffed time window — find days with < 2 staff in afternoon
  weekDays.forEach(day => {
    const afternoonShifts = allShifts.filter(s => {
      if (s.date !== day.date) return false;
      const [h] = (s.start_time || "00:00").split(":").map(Number);
      return h >= 16 && h < 20;
    });
    if (afternoonShifts.length < 2 && allShifts.filter(s => s.date === day.date).length > 0) {
      const dayLabel = day.date === today ? "Today" : format(new Date(day.date + "T12:00:00"), "EEEE");
      insights.push({
        type: "window",
        icon: Clock,
        color: "#A78BFA",
        text: `${dayLabel} is understaffed between 4 PM and 8 PM. Consider adding a mid-shift.`,
        cta: null,
        day,
      });
    }
  });

  return insights.slice(0, 4); // cap at 4 for readability
}

function MaxInsights({ weekDays, allShifts, employees, draftCount, onTapDay }) {
  const [dismissed, setDismissed] = useState(new Set());

  const insights = useMemo(
    () => buildInsights(weekDays, allShifts, employees, draftCount),
    [weekDays, allShifts, employees, draftCount]
  );

  const visible = insights.filter((_, i) => !dismissed.has(i));
  if (visible.length === 0) return null;

  return (
    <div className="mb-8">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Sparkles style={{ width: 13, height: 13, color: "#00E5FF" }} />
        <p style={{ fontSize: 11, fontWeight: 700, color: "#00E5FF", textTransform: "uppercase", letterSpacing: "0.14em", ...F }}>
          MAX Insights
        </p>
        <span style={{ fontSize: 10, color: "rgba(148,185,230,0.35)", ...F }}>{visible.length} active</span>
      </div>

      <div className="space-y-2.5">
        {insights.map((ins, i) => {
          if (dismissed.has(i)) return null;
          const Icon = ins.icon;
          return (
            <div
              key={i}
              className="flex items-start gap-3 px-4 py-3.5 rounded-2xl"
              style={{
                background: `linear-gradient(135deg, rgba(14,23,45,0.9), rgba(8,15,35,0.95))`,
                border: `1px solid ${ins.color}25`,
                boxShadow: `0 2px 16px ${ins.color}0A`,
              }}>

              {/* Icon orb */}
              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                style={{ background: `${ins.color}12`, border: `1px solid ${ins.color}25` }}>
                <Icon style={{ width: 14, height: 14, color: ins.color }} />
              </div>

              {/* Text */}
              <p className="flex-1" style={{ fontSize: 13, color: "rgba(224,240,255,0.85)", lineHeight: 1.55, ...F }}>
                {ins.text}
              </p>

              {/* Actions */}
              <div className="flex items-center gap-1.5 ml-1 shrink-0">
                {ins.day && (
                  <button
                    onClick={() => onTapDay(ins.day)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
                    style={{ background: `${ins.color}14`, color: ins.color, ...F }}>
                    Fix
                  </button>
                )}
                <button
                  onClick={() => setDismissed(d => new Set([...d, i]))}
                  className="w-6 h-6 flex items-center justify-center rounded-lg active:scale-90 transition-transform"
                  style={{ color: "rgba(148,185,230,0.3)" }}>
                  <X style={{ width: 12, height: 12 }} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Day Card ───────────────────────────────────────────────────── */
const CARD_STATUS = {
  good:  { bar: "#4ADE80", glow: "rgba(74,222,128,0.18)",  ring: "rgba(74,222,128,0.30)",  borderGlow: "0 0 18px rgba(74,222,128,0.12)",  badgeBg: "rgba(74,222,128,0.13)",  badgeText: "#4ADE80",  label: "Fully Staffed" },
  ok:    { bar: "#3B82F6", glow: "rgba(59,130,246,0.15)",  ring: "rgba(59,130,246,0.28)",  borderGlow: "0 0 18px rgba(59,130,246,0.12)",  badgeBg: "rgba(59,130,246,0.12)",  badgeText: "#60A5FA",  label: "Overstaffed"   },
  low:   { bar: "#FACC15", glow: "rgba(250,204,21,0.14)",  ring: "rgba(250,204,21,0.30)",  borderGlow: "0 0 18px rgba(250,204,21,0.12)",  badgeBg: "rgba(250,204,21,0.12)",  badgeText: "#FACC15",  label: "Low Coverage"  },
  empty: { bar: "#F87171", glow: "rgba(248,113,113,0.18)", ring: "rgba(248,113,113,0.35)", borderGlow: "0 0 20px rgba(248,113,113,0.15)", badgeBg: "rgba(248,113,113,0.12)", badgeText: "#F87171",  label: "Critical Gap"  },
};

function DayRow({ day, shifts, isToday, onTap }) {
  const dayShifts = shifts.filter(s => s.date === day.date);
  const status = getCoverageStatus(dayShifts.length);
  const cs = CARD_STATUS[status];
  const totalHrs = dayShifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time), 0);
  const laborCost = dayShifts.reduce((a, s) => a + hoursFromTimes(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
  const gapCount = Math.max(0, MIN_COVERAGE - dayShifts.length);
  const missingPositions = gapCount > 0 ? getMissingPositions(dayShifts).slice(0, 3) : [];
  const dateObj = new Date(day.date + "T12:00:00");
  const uniqueRoles = [...new Set(dayShifts.map(s => s.role || s.position_name).filter(Boolean))].slice(0, 4);

  return (
    <button
      onClick={() => onTap(day)}
      className="w-full text-left rounded-2xl mb-3 overflow-hidden active:scale-[0.985] transition-all"
      style={{
        background: `linear-gradient(135deg, rgba(14,23,45,0.85) 0%, rgba(8,15,35,0.9) 100%)`,
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        border: `1px solid ${cs.ring}`,
        boxShadow: `${cs.borderGlow}, 0 4px 24px ${cs.glow}, 0 1px 0 rgba(255,255,255,0.04) inset`,
      }}>

      {/* Top accent bar */}
      <div className="h-[3px] w-full" style={{
        background: `linear-gradient(90deg, ${cs.bar}, ${cs.bar}80)`,
        boxShadow: `0 0 8px ${cs.bar}60`,
      }} />

      <div className="px-5 pt-4 pb-5">

        {/* Row 1 — Date + status badge */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <p style={{ fontSize: 17, fontWeight: 700, color: "#F0F8FF", letterSpacing: "-0.015em", ...F }}>
                {format(dateObj, "EEEE, MMM d")}
              </p>
              {isToday && (
                <span className="px-2 py-0.5 rounded-full"
                  style={{ fontSize: 10, fontWeight: 700, background: "rgba(0,229,255,0.12)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.25)", letterSpacing: "0.06em", ...F }}>
                  TODAY
                </span>
              )}
            </div>
            <p style={{ fontSize: 13, color: "rgba(148,185,230,0.45)", marginTop: 3, ...F }}>
              {dayShifts.length} staff · {totalHrs.toFixed(0)}h total
              {laborCost > 0 && <span style={{ color: "rgba(74,222,128,0.6)" }}> · ${laborCost.toFixed(0)}</span>}
            </p>
          </div>

          {/* Status badge */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full shrink-0"
            style={{ background: cs.badgeBg, border: `1px solid ${cs.ring}`, boxShadow: `0 0 10px ${cs.glow}` }}>
            <div className="w-2 h-2 rounded-full shrink-0"
              style={{ background: cs.bar, boxShadow: `0 0 6px ${cs.bar}` }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: cs.badgeText, letterSpacing: "0.02em", ...F }}>
              {status === "empty" && gapCount > 0
                ? `Critical Gap (${gapCount} Open)`
                : status === "low" && gapCount > 0
                ? `Low Coverage (${gapCount} Open)`
                : status === "ok"
                ? `Overstaffed (+${dayShifts.length - MIN_COVERAGE})`
                : "Fully Staffed"}
            </span>
          </div>
        </div>

        {/* Row 2 — Metrics strip */}
        <div className="flex items-center gap-3 mb-4">
          {[
            { label: "Shifts",    value: dayShifts.length,       color: "#60A5FA" },
            { label: "Hours",     value: `${totalHrs.toFixed(0)}h`, color: "#A78BFA" },
            { label: "Open",      value: gapCount,               color: gapCount > 0 ? "#F87171" : "#4ADE80" },
          ].map(m => (
            <div key={m.label} className="flex-1 rounded-xl px-3 py-2 text-center"
              style={{ background: "rgba(255,255,255,0.04)" }}>
              <p style={{ fontSize: 16, fontWeight: 700, color: m.color, lineHeight: 1, ...F }}>{m.value}</p>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", marginTop: 3, ...F }}>{m.label}</p>
            </div>
          ))}
        </div>

        {/* Row 3 — Missing positions OR role pills */}
        {gapCount > 0 ? (
          <div>
            <div className="flex flex-wrap gap-2">
              {missingPositions.map(pos => (
                <div key={pos} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl"
                  style={{ background: "rgba(248,113,113,0.07)", border: "1px solid rgba(248,113,113,0.2)" }}>
                  <Plus style={{ width: 10, height: 10, color: "#F87171" }} />
                  <span style={{ fontSize: 12, fontWeight: 500, color: "#F87171", ...F }}>{pos}</span>
                </div>
              ))}
              {gapCount > missingPositions.length && (
                <div className="flex items-center px-2.5 py-1.5 rounded-xl"
                  style={{ background: "rgba(248,113,113,0.05)", border: "1px solid rgba(248,113,113,0.12)" }}>
                  <span style={{ fontSize: 12, color: "rgba(248,113,113,0.6)", ...F }}>+{gapCount - missingPositions.length} more</span>
                </div>
              )}
            </div>
            <p style={{ fontSize: 11, color: "rgba(148,185,230,0.35)", marginTop: 10, ...F }}>
              Tap to view details & add staff →
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {uniqueRoles.map(role => {
              const c = roleColor(role);
              return (
                <div key={role} className="flex items-center gap-1 px-2.5 py-1 rounded-lg"
                  style={{ background: `${c}10`, border: `1px solid ${c}25` }}>
                  <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: c }} />
                  <span style={{ fontSize: 11, color: c, fontWeight: 500, ...F }}>{role}</span>
                </div>
              );
            })}
            {dayShifts.length === 0 && (
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.3)", ...F }}>No shifts scheduled — tap to add</p>
            )}
          </div>
        )}
      </div>
    </button>
  );
}

/* ─── Bottom Action Bar ──────────────────────────────────────────── */
function BottomActionBar({ draftCount, notifying, onPublish, onBuildWithMax }) {
  return (
    <div className="sticky bottom-0 left-0 right-0 z-40 mt-4"
      style={{
        background: "rgba(4,9,26,0.98)",
        backdropFilter: "blur(32px)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
        padding: "14px 16px 18px",
      }}>

      {/* Glow line at top */}
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.2), rgba(99,102,241,0.2), transparent)" }} />

      <div className="flex gap-2">
        {/* Auto Schedule */}
        <button onClick={onBuildWithMax}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl active:scale-95 transition-transform"
          style={{
            flex: 1, height: 62,
            background: "linear-gradient(145deg, rgba(14,165,233,0.12), rgba(99,102,241,0.15))",
            border: "1px solid rgba(99,102,241,0.25)",
            color: "#A78BFA",
          }}>
          <Zap style={{ width: 17, height: 17 }} />
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", ...F }}>Auto Build</span>
        </button>

        {/* Ask Max — primary action, wider */}
        <button onClick={onBuildWithMax}
          className="flex items-center justify-center gap-2.5 rounded-2xl active:scale-95 transition-transform"
          style={{
            flex: 1.8, height: 62,
            background: "linear-gradient(135deg, rgba(0,180,230,0.18), rgba(0,229,255,0.12))",
            border: "1px solid rgba(0,229,255,0.25)",
            color: "#00E5FF",
            boxShadow: "0 0 24px rgba(0,229,255,0.1)",
          }}>
          <Sparkles style={{ width: 17, height: 17 }} />
          <div className="text-left">
            <p style={{ fontSize: 13, fontWeight: 700, ...F }}>Ask MAX</p>
            <p style={{ fontSize: 9, color: "rgba(0,229,255,0.6)", fontWeight: 600, letterSpacing: "0.06em", ...F }}>AI SCHEDULER</p>
          </div>
        </button>

        {/* Publish */}
        <button onClick={onPublish} disabled={notifying || draftCount === 0}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl active:scale-95 transition-transform disabled:opacity-30"
          style={{
            flex: 1, height: 62,
            background: draftCount > 0 ? "rgba(74,222,128,0.15)" : "rgba(255,255,255,0.04)",
            border: `1px solid ${draftCount > 0 ? "rgba(74,222,128,0.35)" : "rgba(255,255,255,0.07)"}`,
            color: draftCount > 0 ? "#4ADE80" : "rgba(148,185,230,0.3)",
            boxShadow: draftCount > 0 ? "0 0 20px rgba(74,222,128,0.15)" : "none",
          }}>
          {notifying
            ? <Loader2 style={{ width: 17, height: 17, animation: "spin 1s linear infinite" }} />
            : <Bell style={{ width: 17, height: 17 }} />}
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", ...F }}>
            {draftCount > 0 ? `Publish ${draftCount}` : "Published"}
          </span>
        </button>
      </div>
    </div>
  );
}

/* ─── Main ───────────────────────────────────────────────────────── */
export default function MobileCoverageView({
  weekDays,
  allShifts,
  employees,
  draftCount,
  notifying,
  onPublish,
  onBuildWithMax,
  onAddShift,
  onEditShift,
  onDuplicateShift,
  onDeleteShift,
  laborOver,
  laborPct,
  coverageWarnings,
  overtimeEmployees,
}) {
  const [selectedDay, setSelectedDay] = useState(null);
  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="flex flex-col px-1">

      {/* 1 — Week Summary */}
      <WeekSummaryStrip allShifts={allShifts} weekDays={weekDays} />

      {/* 2 — MAX Critical Gap Banner (replaces heat map) */}
      <MaxCriticalBanner weekDays={weekDays} allShifts={allShifts} onBuildWithMax={onBuildWithMax} />

      {/* 2b — Warnings (contextual) */}
      {(laborOver || coverageWarnings > 0 || (overtimeEmployees && overtimeEmployees.length > 0)) && (
        <div className="flex flex-col gap-1.5 mb-5">
          {laborOver && (
            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
              style={{ background: "rgba(255,77,122,0.08)", border: "1px solid rgba(255,77,122,0.2)" }}>
              <AlertTriangle style={{ width: 13, height: 13, color: "#FF4D7A", flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: "#FF4D7A", ...F }}>Labor over target ({laborPct}% vs 30%)</span>
            </div>
          )}
          {coverageWarnings > 0 && (
            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
              style={{ background: "rgba(255,184,0,0.07)", border: "1px solid rgba(255,184,0,0.2)" }}>
              <AlertTriangle style={{ width: 13, height: 13, color: "#FFB800", flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: "#FFB800", ...F }}>{coverageWarnings} day{coverageWarnings > 1 ? "s" : ""} below minimum coverage</span>
            </div>
          )}
          {overtimeEmployees && overtimeEmployees.map(e => (
            <div key={e.name} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
              style={{ background: "rgba(251,146,60,0.07)", border: "1px solid rgba(251,146,60,0.2)" }}>
              <Clock style={{ width: 13, height: 13, color: "#FB923C", flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: "#FB923C", ...F }}>{e.name} at {e.totalHours.toFixed(0)}h — OT risk</span>
            </div>
          ))}
        </div>
      )}

      {/* 3 — MAX Insights */}
      <MaxInsights
        weekDays={weekDays}
        allShifts={allShifts}
        employees={employees}
        draftCount={draftCount}
        onTapDay={setSelectedDay}
      />

      {/* 4 — Coverage list */}
      <div>
        {weekDays.map(day => (
          <DayRow
            key={day.date}
            day={day}
            shifts={allShifts}
            isToday={day.date === today}
            onTap={setSelectedDay}
          />
        ))}
      </div>

      {/* Day detail sheet */}
      {selectedDay && (
        <DayDetailSheet
          day={selectedDay}
          shifts={allShifts}
          employees={employees}
          onClose={() => setSelectedDay(null)}
          onAddShift={(prefill) => { setSelectedDay(null); onAddShift(prefill); }}
          onEditShift={(shift) => { setSelectedDay(null); onEditShift(shift); }}
          onDuplicateShift={(shift) => { setSelectedDay(null); onDuplicateShift(shift); }}
          onDeleteShift={(id) => { setSelectedDay(null); onDeleteShift(id); }}
        />
      )}

      {/* 4 — Actions */}
      <BottomActionBar
        draftCount={draftCount}
        notifying={notifying}
        onPublish={onPublish}
        onBuildWithMax={onBuildWithMax}
        onAddShift={onAddShift}
      />
    </div>
  );
}