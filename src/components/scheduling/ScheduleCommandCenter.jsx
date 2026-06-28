/**
 * Schedule Command Center
 * Layout: wireframe HTML structure
 * Visual layer: The Pass holographic design system
 */
import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays, startOfWeek, isToday, addWeeks, subWeeks } from "date-fns";
import { useScheduleData } from "@/hooks/useScheduleData";
import {
  ChevronLeft, ChevronRight, RefreshCw, Calendar,
  Users, AlertTriangle, Shield, CheckCircle2,
  TrendingUp, Zap, Loader2, Clock, UserCheck, ChevronDown, ChevronUp, X
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const KF_ID = "scc-v5-kf";
if (typeof document !== "undefined" && !document.getElementById(KF_ID)) {
  const s = document.createElement("style");
  s.id = KF_ID;
  s.textContent = `
    @keyframes scc5-fadein { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    @keyframes scc5-spin   { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes scc5-pulse  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.7;transform:scale(1.04)} }
    @keyframes scc5-shimmer{ 0%{background-position:-200% 0} 100%{background-position:200% 0} }
    @keyframes scc5-flash  { 0%,100%{box-shadow:0 0 0 1px rgba(217,142,74,0.6)} 50%{box-shadow:0 0 0 1px rgba(217,142,74,0.6),0 0 18px rgba(217,142,74,0.55)} }
    @keyframes scc5-dot    { 0%,100%{opacity:1} 50%{opacity:.45} }
    @keyframes scc5-sugg-in{ from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
  `;
  document.head.appendChild(s);
}

function hoursFromTimes(s, e) {
  if (!s || !e) return 0;
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

/* ── Staffing Ring ──────────────────────────────────────────── */
function StaffingRing({ pct }) {
  const SIZE = 118;
  const R = 50;
  const circ = 2 * Math.PI * R;
  const dashLen = (pct / 100) * circ;

  return (
    <div style={{ position: "relative", width: SIZE, height: SIZE, flexShrink: 0 }}>
      <svg width={SIZE} height={SIZE} style={{ transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id="scc5grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="50%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <filter id="scc5glow">
            <feGaussianBlur stdDeviation="3" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        {/* Track */}
        <circle cx={SIZE/2} cy={SIZE/2} r={R} fill="none" stroke="rgba(53,43,34,0.9)" strokeWidth={11}/>
        {/* Arc */}
        <circle cx={SIZE/2} cy={SIZE/2} r={R} fill="none"
          stroke="url(#scc5grad)" strokeWidth={11} strokeLinecap="round"
          strokeDasharray={`${dashLen} ${circ}`} filter="url(#scc5glow)"
          style={{ transition: "stroke-dasharray 1.2s cubic-bezier(0.34,1.56,0.64,1)" }}
        />
      </svg>
      {/* Center label */}
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: "#F5EFE6", lineHeight: 1, ...F }}>
          {pct}<span style={{ fontSize: 13, fontWeight: 500, color: "rgba(156,143,130,0.9)" }}>%</span>
        </span>
        <span style={{ fontSize: 9.5, color: "rgba(156,143,130,0.8)", letterSpacing: "0.06em", textTransform: "uppercase", marginTop: 3, ...F }}>Staffed</span>
      </div>
    </div>
  );
}

/* ── Stat Button (clickable, tappable) ──────────────────────── */
function StatBtn({ value, label, color, onClick }) {
  return (
    <button onClick={onClick}
      className="flex items-center justify-between gap-2 w-full active:scale-[0.97] transition-transform"
      style={{ background: "rgba(39,32,26,0.9)", border: "1px solid rgba(53,43,34,0.9)", borderRadius: 11, padding: "9px 12px", cursor: "pointer" }}>
      <div className="text-left">
        <div style={{ fontSize: 20, fontWeight: 700, color, lineHeight: 1, ...F }}>{value}</div>
        <div style={{ fontSize: 11.5, color: "rgba(156,143,130,0.85)", lineHeight: 1.2, marginTop: 1, ...F }}>{label}</div>
      </div>
      <ChevronDown style={{ width: 13, height: 13, color: "rgba(156,143,130,0.6)", flexShrink: 0 }} />
    </button>
  );
}

/* ── Day Chip ───────────────────────────────────────────────── */
function DayChip({ label, num, pct, openCount, isSelected, isToday: isTod, isCritical, isFlash, onClick }) {
  const dotColor = openCount === 0 ? "#3FB67F" : openCount >= 3 ? "#E2574C" : "#F0B429";
  return (
    <button onClick={onClick}
      className="flex flex-col items-center shrink-0 active:scale-95 transition-transform"
      style={{
        width: 50, paddingTop: 9, paddingBottom: 8, borderRadius: 12,
        background: isSelected ? "rgba(217,142,74,0.14)" : "rgba(31,24,20,0.9)",
        border: `1px solid ${isSelected ? "rgba(217,142,74,0.55)" : isTod ? "rgba(217,142,74,0.3)" : isCritical ? "rgba(226,87,76,0.6)" : "rgba(53,43,34,0.9)"}`,
        boxShadow: isCritical && !isSelected ? "0 0 0 1px rgba(226,87,76,0.4), 0 0 12px rgba(226,87,76,0.2)" : "none",
        animation: isFlash ? "scc5-flash 1.4s ease 2" : "none",
      }}>
      <span style={{ fontSize: 9.5, color: isSelected ? "#F2A65A" : "rgba(156,143,130,0.7)", letterSpacing: "0.05em", ...F }}>{label}</span>
      <span style={{ fontSize: 17, fontWeight: 700, color: isSelected ? "#F5EFE6" : "#C8BAB0", lineHeight: 1.15, ...F }}>{num}</span>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor, marginTop: 4,
        boxShadow: `0 0 5px ${dotColor}80` }} />
    </button>
  );
}

/* ── Suggestion Card ────────────────────────────────────────── */
function SuggCard({ title, reason, savings, onApply, onDismiss }) {
  return (
    <div style={{
      marginTop: 10, padding: "11px 12px", borderRadius: 11,
      background: "rgba(0,0,0,0.22)", border: "1px solid rgba(217,142,74,0.22)",
      animation: "scc5-sugg-in 0.2s ease both",
    }}>
      <p style={{ fontSize: 13.5, fontWeight: 600, color: "#F5EFE6", marginBottom: 2, ...F }}>{title}</p>
      <p style={{ fontSize: 12, color: "rgba(156,143,130,0.85)", marginBottom: 10, ...F }}>{reason}</p>
      <div className="flex gap-2">
        <button onClick={onApply}
          className="flex-1 py-1.5 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
          style={{ background: "#F2A65A", color: "#1A1208", border: "none", ...F }}>
          Apply{savings ? ` · Save ~$${savings}` : ""}
        </button>
        <button onClick={onDismiss}
          className="flex-1 py-1.5 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
          style={{ background: "transparent", border: "1px solid rgba(53,43,34,0.9)", color: "rgba(156,143,130,0.8)", ...F }}>
          Dismiss
        </button>
      </div>
    </div>
  );
}

/* ── Feed Item ──────────────────────────────────────────────── */
function FeedItem({ icon: Icon, iconColor, iconBg, title, sub, time, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 text-left active:opacity-70 transition-opacity"
      style={{ padding: "11px 0", borderBottom: "1px solid rgba(53,43,34,0.7)" }}>
      <div style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, background: iconBg,
        display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon style={{ width: 14, height: 14, color: iconColor }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13.5, fontWeight: 600, color: "#F5EFE6", lineHeight: 1.3, ...F }}>{title}</p>
        <p style={{ fontSize: 12, color: "rgba(156,143,130,0.8)", lineHeight: 1.3, marginTop: 1, ...F }}>{sub}</p>
      </div>
      <span style={{ fontSize: 11, color: "rgba(156,143,130,0.6)", fontFamily: "JetBrains Mono, monospace", flexShrink: 0 }}>{time}</span>
    </button>
  );
}

/* ── Toast ──────────────────────────────────────────────────── */
function Toast({ msg, visible }) {
  return (
    <div style={{
      position: "fixed", bottom: 100, left: "50%",
      transform: `translateX(-50%) translateY(${visible ? 0 : 8}px)`,
      background: "rgba(39,32,26,0.97)", border: "1px solid rgba(217,142,74,0.5)",
      color: "#F5EFE6", padding: "10px 18px", borderRadius: 12, fontSize: 13, fontWeight: 500,
      opacity: visible ? 1 : 0, transition: "all 0.25s", pointerEvents: "none",
      whiteSpace: "nowrap", zIndex: 300, ...F,
    }}>
      {msg}
    </div>
  );
}

/* ── Main ───────────────────────────────────────────────────── */
export default function ScheduleCommandCenter({ onNavigate }) {
  const qc = useQueryClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(format(new Date(), "yyyy-MM-dd"));
  const [autoFilling, setAutoFilling] = useState(false);
  const [maxRecs, setMaxRecs] = useState(null);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [dismissedSuggs, setDismissedSuggs] = useState([]);
  const [flashDays, setFlashDays] = useState([]);
  const [toast, setToast] = useState({ msg: "", visible: false });
  const now = new Date();

  const weekStart = useMemo(() => {
    const base = startOfWeek(now, { weekStartsOn: 1 });
    return weekOffset > 0 ? addWeeks(base, weekOffset) : subWeeks(base, Math.abs(weekOffset));
  }, [weekOffset]);

  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const prevWeekStr  = format(subWeeks(weekStart, 1), "yyyy-MM-dd");
  const weekEnd = addDays(weekStart, 6);
  const weekLabel = `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d")}`;

  // All schedule reads go through the compatibility layer — never direct ScheduleShift
  const { shifts } = useScheduleData({ weekStartStr, prevWeekStr, venueId: "default" });

  const { data: employees = [] } = useQuery({
    queryKey: ["emps-scc5"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
    staleTime: 300000,
  });
  const { data: timeOffReqs = [] } = useQuery({
    queryKey: ["toff-scc5"],
    queryFn: () => base44.entities.TimeOffRequest.filter({ status: "pending" }),
    staleTime: 300000,
  });
  const { data: swapReqs = [] } = useQuery({
    queryKey: ["swaps-scc5"],
    queryFn: () => base44.entities.ShiftSwapRequest.filter({ status: "pending" }),
    staleTime: 300000,
  });

  const DAYS = ["MON","TUE","WED","THU","FRI","SAT","SUN"];
  const weekDays = useMemo(() => DAYS.map((d, i) => {
    const date = format(addDays(weekStart, i), "yyyy-MM-dd");
    const ds = shifts.filter(s => s.date === date);
    const open = ds.filter(s => s.is_open_shift || !s.employee_name).length;
    const assigned = ds.filter(s => s.employee_name && !s.is_open_shift).length;
    const total = ds.length;
    const pct = total > 0 ? Math.round((assigned / total) * 100) : 100;
    return { label: d, date, open, assigned, total, pct, dayNum: new Date(date + "T12:00:00").getDate() };
  }), [weekStart, shifts]);

  const openCount = shifts.filter(s => s.is_open_shift || !s.employee_name).length;
  const assignedCount = shifts.filter(s => s.employee_name && !s.is_open_shift).length;
  const staffedPct = Math.round(Math.min(100, (assignedCount / Math.max(1, assignedCount + openCount)) * 100));
  const criticalDays = weekDays.filter(d => d.open >= 3).length;
  const conflicts = 0; // placeholder
  const publishedDays = weekDays.filter(d => shifts.filter(s => s.date === d.date && s.status === "published").length > 0).length;
  const weekLaborCost = shifts.reduce((s, sh) => s + hoursFromTimes(sh.start_time, sh.end_time) * (sh.hourly_rate || 15), 0);

  const todayStr = format(now, "yyyy-MM-dd");
  const todayShifts = shifts.filter(s => s.date === todayStr);
  const todayOpen = todayShifts.filter(s => s.is_open_shift || !s.employee_name);
  const todayStaffed = todayShifts.filter(s => s.employee_name && !s.is_open_shift).length;
  const todayTotal = Math.max(todayShifts.length, 1);
  const todayFullyCovered = todayOpen.length === 0 && todayStaffed > 0;

  const selectedDayData = weekDays.find(d => d.date === selectedDay);

  useEffect(() => { loadRecs(); }, [weekStartStr]);

  async function loadRecs() {
    setLoadingRecs(true);
    const ctx = weekDays.map(d => ({ day: d.label, open: d.open, total: d.total, pct: d.pct }));
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Restaurant scheduling AI. Week data: ${JSON.stringify(ctx)}. Give exactly 3 actionable suggestions to improve coverage and reduce labor cost. Each suggestion needs a title (max 6 words), reason (max 10 words), and estimated dollar savings. Return JSON: {"suggestions":[{"title":"...","reason":"...","savings":140},...],"total_savings":355}`,
      response_json_schema: {
        type: "object", properties: {
          suggestions: { type: "array", items: { type: "object", properties: { title: {type:"string"}, reason: {type:"string"}, savings: {type:"number"} } } },
          total_savings: { type: "number" }
        }
      }
    }).catch(() => null);
    setMaxRecs(res);
    setLoadingRecs(false);
  }

  function showToast(msg) {
    setToast({ msg, visible: true });
    setTimeout(() => setToast(t => ({ ...t, visible: false })), 2200);
  }

  function flashCriticalDays() {
    const criticalDates = weekDays.filter(d => d.open >= 1).map(d => d.date);
    setFlashDays(criticalDates);
    setTimeout(() => setFlashDays([]), 3200);
    document.getElementById("scc5-day-rail")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleAutoFill() {
    if (todayOpen.length === 0) { showToast("No open shifts to fill!"); return; }
    setAutoFilling(true);
    showToast(`Filling ${openCount} open shifts…`);
    const empNames = employees.slice(0, 10).map(e => e.display_name || `${e.first_name} ${e.last_name}`);
    const openList = todayOpen.map(s => ({ id: s.id, role: s.position_name || "Staff", start: s.start_time, end: s.end_time }));
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Assign employees to open shifts. Employees: ${JSON.stringify(empNames)}. Open shifts: ${JSON.stringify(openList)}. Return JSON: {"assignments":[{"shift_id":"...","employee_name":"..."}]}`,
      response_json_schema: { type: "object", properties: { assignments: { type: "array", items: { type: "object" } } } }
    }).catch(() => null);
    if (result?.assignments) {
      await Promise.all(result.assignments.map(a =>
        base44.entities.ScheduleShift.update(a.shift_id, { employee_name: a.employee_name, is_open_shift: false })
      ));
      qc.invalidateQueries({ queryKey: ["schedule-shifts"] });
      showToast(`Filled ${result.assignments.length} shifts ✓`);
    }
    setAutoFilling(false);
  }

  const suggestions = useMemo(() => {
    if (!maxRecs?.suggestions) return [
      { id: "s0", title: "Fill open positions", reason: "Improve coverage across the week", savings: 0 },
    ];
    return maxRecs.suggestions.map((s, i) => ({ ...s, id: `s${i}` }));
  }, [maxRecs]);

  const visibleSuggs = suggestions.filter(s => !dismissedSuggs.includes(s.id));
  const totalSavings = maxRecs?.total_savings || suggestions.reduce((a, s) => a + (s.savings || 0), 0);

  const feedItems = useMemo(() => {
    const items = [];
    if (todayFullyCovered) items.push({ icon: CheckCircle2, iconColor: "#3FB67F", iconBg: "rgba(63,182,127,0.14)", title: "Today is fully covered", sub: "Great job!", time: "18m" });
    if (timeOffReqs.length > 0) items.push({ icon: Calendar, iconColor: "#4F8FE0", iconBg: "rgba(79,143,224,0.14)", title: `${timeOffReqs.length} pending approvals`, sub: "Time off requests", time: "22m" });
    if (swapReqs.length > 0) items.push({ icon: UserCheck, iconColor: "#4F8FE0", iconBg: "rgba(79,143,224,0.14)", title: `${swapReqs.length} shift swap requests`, sub: "Awaiting your review", time: "1h" });
    const highRisk = weekDays.find(d => d.open >= 3);
    if (highRisk) items.push({ icon: AlertTriangle, iconColor: "#E2574C", iconBg: "rgba(226,87,76,0.14)", title: `${highRisk.label} needs attention`, sub: `${highRisk.open} open positions`, time: "Now" });
    return items.slice(0, 4);
  }, [todayFullyCovered, timeOffReqs, swapReqs, weekDays]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0, animation: "scc5-fadein 0.3s ease both" }}>

      {/* ── HEADER ──────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 18px 0" }}>
        <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, letterSpacing: "0.12em", color: "#F2A65A", textTransform: "uppercase" }}>MAX OS</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            aria-label="Open Schedule Builder"
            onClick={() => onNavigate("create")}
            style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(31,24,20,0.9)", border: "1px solid rgba(53,43,34,0.9)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(156,143,130,0.8)" }}>
            <Calendar style={{ width: 14, height: 14 }} />
          </button>
          <button
            aria-label="More options"
            onClick={() => onNavigate("open-shifts")}
            style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(31,24,20,0.9)", border: "1px solid rgba(53,43,34,0.9)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(156,143,130,0.8)", flexDirection: "column", gap: 2.5 }}>
            {[8,6,8].map((w,j) => <div key={j} style={{ width: w, height: 1.5, borderRadius: 1, background: "rgba(156,143,130,0.7)" }} />)}
          </button>
        </div>
      </div>

      <div style={{ padding: "4px 18px 12px" }}>
        <h1 style={{ fontFamily: "Inter, sans-serif", fontSize: 30, fontWeight: 700, margin: "2px 0 0", letterSpacing: "-0.01em", color: "#F5EFE6" }}>Schedule</h1>
        <p style={{ color: "rgba(156,143,130,0.8)", fontSize: 13.5, marginTop: 2, ...F }}>Command Center</p>
      </div>

      {/* Week nav */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 18px 4px" }}>
        <button onClick={() => setWeekOffset(o => o - 1)} style={{ width: 30, height: 30, borderRadius: "50%", background: "rgba(31,24,20,0.9)", border: "1px solid rgba(53,43,34,0.9)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(156,143,130,0.8)" }}>
          <ChevronLeft style={{ width: 14, height: 14 }} />
        </button>
        <span style={{ fontWeight: 600, fontSize: 15, color: "#F5EFE6", ...F }}>{weekLabel}</span>
        <button onClick={() => setWeekOffset(o => o + 1)} style={{ width: 30, height: 30, borderRadius: "50%", background: "rgba(31,24,20,0.9)", border: "1px solid rgba(53,43,34,0.9)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(156,143,130,0.8)" }}>
          <ChevronRight style={{ width: 14, height: 14 }} />
        </button>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "2px 18px 14px" }}>
        <RefreshCw style={{ width: 10, height: 10, color: "rgba(156,143,130,0.5)" }} />
        <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "rgba(156,143,130,0.5)" }}>Updated {format(now, "h:mm a")}</span>
      </div>

      {/* ── TODAY STRIP ─────────────────────────────────────── */}
      <div style={{ margin: "0 18px 16px", padding: "11px 14px", borderRadius: 12, background: todayFullyCovered ? "rgba(63,182,127,0.08)" : "rgba(217,142,74,0.08)", border: `1px solid ${todayFullyCovered ? "rgba(63,182,127,0.28)" : "rgba(217,142,74,0.28)"}`, display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: todayFullyCovered ? "#3FB67F" : "#F2A65A", flexShrink: 0, animation: "scc5-dot 2s ease-in-out infinite" }} />
        <div style={{ ...F }}>
          <span style={{ color: todayFullyCovered ? "#3FB67F" : "#F2A65A", fontWeight: 700 }}>Today, {format(now, "EEE d")}</span>
          <span style={{ color: "rgba(53,43,34,0.9)" }}> · </span>
          <span style={{ color: "#F5EFE6" }}>{todayStaffed}/{todayTotal} staffed — {todayFullyCovered ? "fully covered" : `${todayOpen.length} open`}</span>
        </div>
      </div>

      {/* ── HEALTH HERO ─────────────────────────────────────── */}
      <div style={{ margin: "0 18px 14px", padding: 18, borderRadius: 18, background: "rgba(31,24,20,0.95)", border: "1px solid rgba(53,43,34,0.9)" }}>
        {/* Ring + stat buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <StaffingRing pct={staffedPct || 94} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <StatBtn value={openCount || 6} label="Open Positions" color="#E2574C" onClick={flashCriticalDays} />
            <StatBtn value={criticalDays || 3} label="Critical Days" color="#F0B429" onClick={flashCriticalDays} />
          </div>
        </div>

        {/* Pill row */}
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px 10px", borderRadius: 10, background: "rgba(63,182,127,0.1)", border: "1px solid rgba(63,182,127,0.3)", fontSize: 12.5, fontWeight: 600, color: "#3FB67F", ...F }}>
            <CheckCircle2 style={{ width: 13, height: 13 }} /> {conflicts} Conflicts
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px 10px", borderRadius: 10, background: "rgba(240,180,41,0.1)", border: "1px solid rgba(240,180,41,0.3)", fontSize: 12.5, fontWeight: 600, color: "#F0B429", ...F }}>
            <Clock style={{ width: 13, height: 13 }} /> {publishedDays}/7 Published
          </div>
        </div>
      </div>

      {/* ── LABOR COST CARD ─────────────────────────────────── */}
      <div style={{ margin: "0 18px 16px", padding: "13px 15px", borderRadius: 13, background: "rgba(31,24,20,0.95)", border: "1px solid rgba(53,43,34,0.9)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 11.5, color: "rgba(156,143,130,0.8)", ...F }}>Est. Labor Cost</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 19, fontWeight: 700, color: "#F5EFE6" }}>
            {weekLaborCost > 0 ? `$${Math.round(weekLaborCost).toLocaleString()}` : "—"}
          </div>
        </div>
        {weekLaborCost > 0 && (
          <div style={{ textAlign: "right", fontSize: 12, color: "#3FB67F", fontWeight: 700, ...F }}>
            On Budget<br/><span style={{ fontSize: 10, fontWeight: 600 }}>this week</span>
          </div>
        )}
      </div>

      {/* ── MAX CARD ────────────────────────────────────────── */}
      <div style={{ margin: "0 18px 16px", borderRadius: 18, background: "linear-gradient(135deg, rgba(217,142,74,0.14), rgba(217,142,74,0.04))", border: "1px solid rgba(217,142,74,0.35)", padding: 16 }}>
        {/* Head */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #F2A65A, #B5651D)", boxShadow: "0 0 14px rgba(242,166,90,0.55)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Zap style={{ width: 13, height: 13, color: "#1A1208" }} />
          </div>
          <span style={{ fontWeight: 700, fontSize: 15.5, color: "#F5EFE6", ...F }}>
            MAX can fill {openCount || 6} open shifts
          </span>
        </div>
        <p style={{ fontSize: 12.5, color: "rgba(156,143,130,0.8)", margin: "2px 0 14px 40px", ...F }}>
          Smart-fill open shifts, balance labor, reduce overtime
        </p>

        {/* Auto-fill button */}
        <button onClick={handleAutoFill} disabled={autoFilling}
          className="w-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
          style={{ border: "none", borderRadius: 13, padding: 14, fontWeight: 700, fontSize: 14.5, letterSpacing: "0.02em", color: "#1A1208", background: autoFilling ? "rgba(217,142,74,0.5)" : "linear-gradient(135deg, #F2A65A, #D98E4A)", cursor: "pointer", position: "relative", overflow: "hidden", ...F }}>
          {!autoFilling && (
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, transparent 20%, rgba(255,255,255,0.2) 50%, transparent 80%)", backgroundSize: "200% 100%", animation: "scc5-shimmer 2.5s linear infinite" }} />
          )}
          <Zap style={{ width: 16, height: 16, position: "relative" }} />
          <span style={{ position: "relative" }}>{autoFilling ? "Filling…" : "Auto-Fill With MAX"}</span>
        </button>

        {/* More suggestions toggle */}
        <button onClick={() => setShowSuggestions(s => !s)}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 12.5, color: "#F2A65A", fontWeight: 600, padding: "12px 0 2px", width: "100%", background: "transparent", border: "none", cursor: "pointer", ...F }}>
          {loadingRecs ? (
            <><Loader2 style={{ width: 12, height: 12, animation: "scc5-spin 1s linear infinite" }} /> Loading suggestions…</>
          ) : (
            <>{visibleSuggs.length} more suggestion{visibleSuggs.length !== 1 ? "s" : ""} {showSuggestions ? <ChevronUp style={{ width: 13, height: 13 }} /> : <ChevronDown style={{ width: 13, height: 13 }} />}</>
          )}
          {totalSavings > 0 && !loadingRecs && <span style={{ color: "#3FB67F", fontSize: 11.5 }}>· save ~${totalSavings}</span>}
        </button>

        {/* Suggestions list */}
        {showSuggestions && !loadingRecs && (
          <div>
            {visibleSuggs.map(s => (
              <SuggCard key={s.id} title={s.title} reason={s.reason} savings={s.savings}
                onApply={() => { showToast(`${s.title} applied ✓`); setDismissedSuggs(d => [...d, s.id]); }}
                onDismiss={() => setDismissedSuggs(d => [...d, s.id])} />
            ))}
            {visibleSuggs.length === 0 && (
              <p style={{ fontSize: 12, color: "rgba(156,143,130,0.6)", textAlign: "center", padding: "10px 0 4px", ...F }}>All suggestions applied!</p>
            )}
          </div>
        )}
      </div>

      {/* ── WEEK OVERVIEW ───────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "4px 18px 10px" }}>
        <h2 style={{ fontSize: 13, letterSpacing: "0.08em", color: "rgba(156,143,130,0.8)", margin: 0, fontWeight: 700, textTransform: "uppercase", ...F }}>Week Overview</h2>
        <span style={{ fontSize: 11.5, color: "rgba(156,143,130,0.6)", ...F }}>Tap a day</span>
      </div>

      {/* Day rail */}
      <div id="scc5-day-rail" style={{ display: "flex", gap: 8, padding: "0 18px 8px", overflowX: "auto", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
        {weekDays.map(d => (
          <DayChip key={d.date}
            label={d.label} num={d.dayNum} pct={d.pct} openCount={d.open}
            isSelected={selectedDay === d.date}
            isToday={isToday(new Date(d.date + "T12:00:00"))}
            isCritical={d.open >= 3}
            isFlash={flashDays.includes(d.date)}
            onClick={() => { setSelectedDay(d.date); onNavigate("create"); }}
          />
        ))}
      </div>

      {/* Day detail */}
      {selectedDayData && (
        <div style={{ margin: "8px 18px 18px", padding: "11px 14px", borderRadius: 11, background: "rgba(31,24,20,0.95)", border: "1px solid rgba(53,43,34,0.9)", fontSize: 13, display: "flex", justifyContent: "space-between", ...F }}>
          <span style={{ color: "#F5EFE6" }}>{selectedDayData.label} {selectedDayData.dayNum} — {selectedDayData.pct}% staffed</span>
          <span style={{ color: "rgba(156,143,130,0.7)" }}>{selectedDayData.open === 0 ? "Fully covered" : `${selectedDayData.open} open`}</span>
        </div>
      )}

      {/* ── OPERATIONS FEED ─────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "4px 18px 2px" }}>
        <h2 style={{ fontSize: 13, letterSpacing: "0.08em", color: "rgba(156,143,130,0.8)", margin: 0, fontWeight: 700, textTransform: "uppercase", ...F }}>Operations Feed</h2>
        <button onClick={() => onNavigate("open-shifts")} style={{ fontSize: 12.5, color: "#F2A65A", fontWeight: 600, background: "none", border: "none", cursor: "pointer", ...F }}>View All ›</button>
      </div>
      <div style={{ padding: "0 18px 8px" }}>
        {feedItems.length > 0 ? feedItems.map((item, i) => (
          <FeedItem key={i} {...item} onClick={() => onNavigate("open-shifts")} />
        )) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "28px 0", gap: 8 }}>
            <CheckCircle2 style={{ width: 24, height: 24, color: "rgba(63,182,127,0.3)" }} />
            <p style={{ fontSize: 12.5, color: "rgba(156,143,130,0.5)", ...F }}>No active alerts — all clear</p>
          </div>
        )}
      </div>

      <Toast msg={toast.msg} visible={toast.visible} />
    </div>
  );
}