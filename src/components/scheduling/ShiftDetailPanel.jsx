/**
 * ShiftDetailPanel — Complete Production Implementation
 * ─────────────────────────────────────────────────────────────────────────────
 * Desktop: ~420px right drawer (full backdrop behind it)
 * Mobile:  full-screen bottom sheet
 *
 * Supports all workflows:
 *   • View existing shift
 *   • Edit: employee, position, time, break, notes, color
 *   • Create new shift (when shift prop is null + createMode=true)
 *   • Delete with 5-second undo
 *   • Duplicate to same or any date
 *
 * Write path: Shift → ShiftAssignment → SchedulePeriod only.
 * Never touches ScheduleShift (legacy entity).
 *
 * Props:
 *   shift            — Shift record (or ScheduleShift compat shape). Null = create mode.
 *   assignment       — ShiftAssignment record (null = open/unassigned)
 *   employee         — Employee record for current assignment (null = open)
 *   employees        — Active Employee[]
 *   positions        — Position[]
 *   departments      — Department[]
 *   timeOffRequests  — TimeOffRequest[] (all — validation filters by status)
 *   availabilities   — EmployeeAvailability[]
 *   allShifts        — All Shift records for the week (conflict checks)
 *   schedulePeriod   — SchedulePeriod record (null = will be resolved on save)
 *   canEdit          — boolean (managers = true, employees = false)
 *   actor            — { id, name, role } — current user for audit logging
 *   venueId          — string — required for SchedulePeriod resolution
 *   departmentId     — string — required for creates
 *   defaultDate      — string "YYYY-MM-DD" — for create mode
 *   createMode       — boolean — true when adding a new shift
 *   onClose          — () => void
 *   onSaved          — ({ shiftId, changed, created, duplicated }) => void
 *   onDeleted        — ({ shiftId }) => void
 *
 * REGRESSION SAFETY
 * ─────────────────
 * This component only imports from hooks/useShiftWritePath, hooks/useShiftValidation,
 * lib/shiftAuditLogger, lib/shiftSchedulePeriod.
 * It does NOT import from or write to ScheduleShift or any legacy entity.
 */

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  X, AlertTriangle, CheckCircle2, Loader2, Trash2,
  RotateCcw, User, Clock, DollarSign, FileText, Users,
  ChevronDown, Moon, Shield, Copy, RefreshCw,
} from "lucide-react";
import { useShiftWritePath } from "@/hooks/useShiftWritePath";
import { useShiftValidation } from "@/hooks/useShiftValidation";
import { format } from "date-fns";

const F = { fontFamily: "Inter, sans-serif" };

// ── Helpers ───────────────────────────────────────────────────────────────────

function empName(e) {
  return e?.display_name || (e ? `${e.first_name || ""} ${e.last_name || ""}`.trim() : "");
}

function initials(name) {
  return (name || "?").split(" ").filter(Boolean).map(x => x[0]).join("").slice(0, 2).toUpperCase();
}

function toMin(t) {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function hoursFromTimes(s, e, overnight) {
  if (!s || !e) return 0;
  let mins = toMin(e) - toMin(s);
  if (mins <= 0 && overnight) mins += 24 * 60;
  return Math.max(0, mins / 60);
}

// ── State machine display ─────────────────────────────────────────────────────

const STATE_META = {
  clean:      { label: "Viewing",         color: "rgba(148,185,230,0.4)" },
  editing:    { label: "Editing",          color: "#00E5FF" },
  validating: { label: "Validating…",      color: "#F59E0B" },
  blocked:    { label: "Fix Issues",       color: "#EF4444" },
  ready:      { label: "Ready to Save",    color: "#22C55E" },
  saving:     { label: "Saving…",          color: "#00E5FF" },
  saved:      { label: "Saved ✓",          color: "#22C55E" },
  error:      { label: "Error",            color: "#EF4444" },
  offline:    { label: "Queued (Offline)", color: "#F59E0B" },
  deleted:    { label: "Deleted",          color: "#EF4444" },
  readonly:   { label: "View Only",        color: "rgba(148,185,230,0.3)" },
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function FieldLabel({ children }) {
  return (
    <label style={{
      fontSize: 10, color: "rgba(148,185,230,0.45)", textTransform: "uppercase",
      letterSpacing: "0.1em", display: "block", marginBottom: 5, ...F,
    }}>
      {children}
    </label>
  );
}

function StatePill({ state }) {
  const meta = STATE_META[state] ?? STATE_META.clean;
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 8px", borderRadius: 8,
      background: `${meta.color}14`, border: `1px solid ${meta.color}30`,
    }}>
      {state === "saving" && (
        <Loader2 style={{ width: 8, height: 8, color: meta.color, animation: "sbv9-spin 1s linear infinite", flexShrink: 0 }} />
      )}
      <span style={{ fontSize: 9.5, fontWeight: 700, color: meta.color, letterSpacing: "0.05em", ...F }}>
        {meta.label}
      </span>
    </div>
  );
}

function ConflictCard({ conflict, onResolution }) {
  const isBlocker = conflict.severity === "blocker";
  const tc = isBlocker ? "#EF4444" : "#F59E0B";
  const bg = isBlocker ? "rgba(239,68,68,0.06)" : "rgba(245,158,11,0.06)";
  const bd = isBlocker ? "rgba(239,68,68,0.3)" : "rgba(245,158,11,0.28)";
  return (
    <div style={{ background: bg, border: `1px solid ${bd}`, borderRadius: 10, padding: "10px 12px" }}>
      <div className="flex items-start gap-2 mb-1.5">
        <AlertTriangle style={{ width: 11, height: 11, color: tc, flexShrink: 0, marginTop: 1 }} />
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: tc, ...F }}>{conflict.title}</p>
          <p style={{ fontSize: 10.5, color: `${tc}bb`, marginTop: 1, lineHeight: 1.4, ...F }}>{conflict.detail}</p>
        </div>
      </div>
      {conflict.resolutions?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {conflict.resolutions.map((r, i) => (
            <button key={i} onClick={() => onResolution?.(r.action, conflict)}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
              style={{ background: `${tc}14`, border: `1px solid ${tc}28`, color: tc, ...F }}>
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Employee Picker ────────────────────────────────────────────────────────────

function EmployeePicker({
  value, onChange, employees, shift, formState,
  getEmployeeConflicts, weeklyHoursMap, disabled,
  positionId, positions,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const posRecord = positions?.find(p => p.id === positionId);

  const qualifiedIds = useMemo(() => {
    if (!positionId) return new Set();
    return new Set(
      employees
        .filter(e => Array.isArray(e.position_ids) && e.position_ids.includes(positionId))
        .map(e => e.id)
    );
  }, [employees, positionId]);

  const sorted = useMemo(() => {
    const q = search.toLowerCase();
    const filtered = employees.filter(e => {
      const n = empName(e).toLowerCase();
      return n.includes(q) || (e.role || "").toLowerCase().includes(q);
    }).slice(0, 40);
    return [...filtered].sort((a, b) => {
      const aQ = qualifiedIds.has(a.id) ? 0 : 1;
      const bQ = qualifiedIds.has(b.id) ? 0 : 1;
      return aQ - bQ;
    });
  }, [employees, search, qualifiedIds]);

  const getBlockerReason = useCallback((emp) => {
    if (!shift && !formState.date) return null;
    const cs = getEmployeeConflicts(emp, shift ?? { date: formState.date, department_id: formState.department_id }, formState);
    return cs.find(c => c.severity === "blocker")?.title ?? null;
  }, [getEmployeeConflicts, shift, formState]);

  const currentBlocker = value
    ? getBlockerReason(employees.find(e => empName(e) === value))
    : null;

  return (
    <div ref={ref} className="relative">
      <button disabled={disabled} onClick={() => !disabled && setOpen(o => !o)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left"
        style={{
          background: "rgba(0,229,255,0.05)",
          border: `1px solid ${currentBlocker ? "rgba(239,68,68,0.45)" : "rgba(0,229,255,0.15)"}`,
          opacity: disabled ? 0.55 : 1,
        }}>
        <User style={{ width: 13, height: 13, color: "rgba(148,185,230,0.5)", flexShrink: 0 }} />
        <span style={{
          flex: 1, fontSize: 13, fontWeight: value ? 600 : 400,
          color: value ? "#E2F0FF" : "rgba(148,185,230,0.35)", ...F,
        }}>
          {value || "Select employee…"}
        </span>
        {value && weeklyHoursMap?.[value] !== undefined && (
          <span style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", flexShrink: 0, ...F }}>
            {(weeklyHoursMap[value] ?? 0).toFixed(1)}h/wk
          </span>
        )}
        <ChevronDown style={{
          width: 12, height: 12, color: "rgba(148,185,230,0.3)", flexShrink: 0,
          transform: open ? "rotate(180deg)" : "none", transition: "0.15s",
        }} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 rounded-2xl overflow-hidden"
          style={{
            top: "calc(100% + 6px)", background: "#0D1B3E",
            border: "1px solid rgba(0,229,255,0.2)", boxShadow: "0 16px 50px rgba(0,0,0,0.85)",
            maxHeight: 310,
          }}>
          <div style={{ padding: "10px 12px 8px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search employees…" autoFocus
              className="w-full rounded-lg px-3 py-1.5 outline-none text-sm"
              style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.12)", color: "#E2F0FF", ...F }} />
            {posRecord && (
              <p style={{ fontSize: 9, color: "rgba(148,185,230,0.3)", marginTop: 4, ...F }}>
                ★ Qualified for {posRecord.name} shown first
              </p>
            )}
          </div>
          <div style={{ maxHeight: 240, overflowY: "auto", scrollbarWidth: "none" }}>
            {/* Open shift option */}
            <button onClick={() => { onChange("", null); setOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: !value ? "rgba(0,229,255,0.07)" : "transparent" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(0,229,255,0.05)"}
              onMouseLeave={e => e.currentTarget.style.background = !value ? "rgba(0,229,255,0.07)" : "transparent"}>
              <div style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(148,185,230,0.08)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Users style={{ width: 11, height: 11, color: "rgba(148,185,230,0.4)" }} />
              </div>
              <span style={{ fontSize: 12.5, color: "rgba(148,185,230,0.5)", fontStyle: "italic", ...F }}>Leave as Open Shift</span>
            </button>

            {sorted.map(emp => {
              const name = empName(emp);
              const wkHrs = weeklyHoursMap?.[name] ?? 0;
              const blockerReason = getBlockerReason(emp);
              const isQualified = qualifiedIds.has(emp.id);
              const isSelected = value === name;

              return (
                <button key={emp.id}
                  onClick={() => { onChange(name, emp.id); setOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: isSelected ? "rgba(0,229,255,0.07)" : "transparent" }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(0,229,255,0.05)"}
                  onMouseLeave={e => e.currentTarget.style.background = isSelected ? "rgba(0,229,255,0.07)" : "transparent"}>
                  <div style={{
                    width: 26, height: 26, borderRadius: "50%", flexShrink: 0,
                    background: blockerReason ? "linear-gradient(135deg,#7f1d1d,#991b1b)"
                      : isQualified ? "linear-gradient(135deg,#1d4ed8,#0891b2)"
                        : "linear-gradient(135deg,#374151,#4b5563)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 9, fontWeight: 700, color: "#fff",
                  }}>
                    {initials(name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p style={{ fontSize: 12.5, fontWeight: 600, color: blockerReason ? "rgba(239,68,68,0.8)" : "#E2F0FF", ...F }} className="truncate">
                        {name}
                      </p>
                      {isQualified && !blockerReason && (
                        <span style={{ fontSize: 8, color: "#22C55E", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 3, padding: "0 3px", flexShrink: 0, ...F }}>
                          Qualified
                        </span>
                      )}
                    </div>
                    {/* Always show reason — never silent */}
                    {blockerReason
                      ? <p style={{ fontSize: 10, color: "rgba(239,68,68,0.65)", ...F }}>⚠ {blockerReason}</p>
                      : <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>{wkHrs.toFixed(1)}h this week</p>
                    }
                  </div>
                </button>
              );
            })}
            {sorted.length === 0 && (
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.35)", padding: "14px 16px", textAlign: "center", ...F }}>
                No employees found
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN PANEL
// ═══════════════════════════════════════════════════════════════════════════════

export default function ShiftDetailPanel({
  shift             = null,
  assignment        = null,
  employee: assignedEmployee = null,
  employees         = [],
  positions         = [],
  departments       = [],
  timeOffRequests   = [],
  availabilities    = [],
  allShifts         = [],
  schedulePeriod    = null,
  canEdit           = false,
  actor             = null,
  venueId           = "default",
  departmentId      = null,
  defaultDate       = null,
  createMode        = false,
  onClose,
  onSaved,
  onDeleted,
}) {
  // ── Form state ──────────────────────────────────────────────────────────────
  const [form, setFormState] = useState(() => ({
    start_time:    shift?.start_time  ?? "09:00",
    end_time:      shift?.end_time    ?? "17:00",
    is_overnight:  false,
    break_minutes: shift?.break_minutes ?? 30,
    notes:         shift?.notes        ?? "",
    color:         shift?.color        ?? "",
    position_id:   shift?.position_id  ?? "",
    date:          shift?.date         ?? defaultDate ?? "",
    employee_name: assignedEmployee ? empName(assignedEmployee) : (shift?.employee_name ?? ""),
    employee_id:   assignment?.employee_id ?? assignedEmployee?.id ?? "",
    hourly_rate:   assignment?.hourly_rate ?? assignedEmployee?.default_hourly_rate ?? "",
  }));

  // Track original for diff / dirty detection
  const originalFormRef = useRef({ ...form });

  // Undo stack (last 10 states)
  const undoStack = useRef([]);
  const [canUndo, setCanUndo] = useState(false);

  // Delete UI stage
  const [deleteStage, setDeleteStage] = useState("idle");  // "idle" | "confirm"

  // Duplicate date picker
  const [showDupPicker, setShowDupPicker] = useState(false);
  const [dupDate, setDupDate] = useState(form.date);

  // ── Write path & validation ─────────────────────────────────────────────────
  const {
    panelState, lastError,
    create, save, deleteShift, undoDelete, undoCountdown, duplicate,
    markEditing, markBlocked, markReady, retry,
  } = useShiftWritePath({
    shift, canEdit, actor,
    onSaved: (payload) => onSaved?.(payload),
    onDeleted: (payload) => { onDeleted?.(payload); onClose?.(); },
  });

  const { validate, getEmployeeConflicts, getWeeklyHours } = useShiftValidation({
    employees, timeOffRequests, availabilities, allShifts,
    positions, departments, schedulePeriod,
  });

  // ── Derived ─────────────────────────────────────────────────────────────────
  const hrs  = hoursFromTimes(form.start_time, form.end_time, form.is_overnight);
  const rate = Number(form.hourly_rate) || assignedEmployee?.default_hourly_rate || 0;
  const laborCost = hrs * rate;

  const positionOptions = useMemo(() =>
    positions.filter(p => !p.department_id || p.department_id === (shift?.department_id ?? departmentId)),
    [positions, shift?.department_id, departmentId]
  );

  const weeklyHoursMap = useMemo(() => {
    const m = {};
    employees.forEach(e => {
      const name = empName(e);
      m[name] = getWeeklyHours(name, shift?.id ?? null);
    });
    return m;
  }, [employees, getWeeklyHours, shift?.id]);

  // ── Validation — rerun on every form change ──────────────────────────────────
  const { blockers, warnings, isValid } = useMemo(
    () => validate(form, shift),
    [form, shift, validate]
  );

  // Sync panel state chip with validation result
  useEffect(() => {
    if (!canEdit) return;
    const safe = ["saving", "saved", "deleted", "readonly", "error"];
    if (safe.includes(panelState)) return;
    const dirty = JSON.stringify(form) !== JSON.stringify(originalFormRef.current);
    if (!dirty) return;
    if (!isValid) markBlocked();
    else markReady();
  }, [isValid, form, canEdit]);

  // ── Form setter with undo push ───────────────────────────────────────────────
  function set(key, value) {
    setFormState(prev => {
      undoStack.current = [prev, ...undoStack.current].slice(0, 10);
      setCanUndo(true);
      const next = { ...prev, [key]: value };
      if (key === "is_open_shift" && value === true) {
        next.employee_name = "";
        next.employee_id   = "";
      }
      return next;
    });
    markEditing();
  }

  function undo() {
    if (!undoStack.current.length) return;
    const [prev, ...rest] = undoStack.current;
    undoStack.current = rest;
    setFormState(prev);
    setCanUndo(rest.length > 0);
  }

  // ── Save ─────────────────────────────────────────────────────────────────────
  async function handleSave() {
    if (!isValid || panelState === "saving") return;
    if (createMode || !shift?.id) {
      // CREATE
      await create({
        formData:     { ...form },
        venueId:      venueId,
        departmentId: departmentId ?? shift?.department_id,
      });
    } else {
      // UPDATE
      await save({
        original:           originalFormRef.current,
        current:            form,
        shiftId:            shift.id,
        assignmentId:       assignment?.id ?? null,
        venueId:            venueId,
        shiftSnapshot:      shift,
        assignmentSnapshot: assignment,
      });
      originalFormRef.current = { ...form };
    }
  }

  // Auto-save: 2 seconds after user stops making changes, only when state=ready
  const autoSaveRef = useRef(null);
  useEffect(() => {
    if (!canEdit || createMode) return;
    if (panelState !== "ready") return;
    clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(handleSave, 2000);
    return () => clearTimeout(autoSaveRef.current);
  }, [form, panelState]);

  // ── Delete ───────────────────────────────────────────────────────────────────
  function handleDeleteClick() {
    if (deleteStage === "idle") { setDeleteStage("confirm"); return; }
    setDeleteStage("idle");
    deleteShift({
      shiftId:            shift?.id,
      assignmentId:       assignment?.id ?? null,
      shiftSnapshot:      shift,
      assignmentSnapshot: assignment,
      venueId,
    });
  }

  // ── Duplicate ─────────────────────────────────────────────────────────────────
  async function handleDuplicate() {
    setShowDupPicker(false);
    await duplicate({
      shiftSnapshot:      shift,
      assignmentSnapshot: assignment,
      targetDate:         dupDate || form.date,
      venueId,
      departmentId:       shift?.department_id ?? departmentId,
    });
  }

  // ── Conflict resolution actions ──────────────────────────────────────────────
  function handleResolution(action) {
    if (action === "choose_employee") {
      set("employee_name", "");
      set("employee_id", "");
    } else if (action === "set_overnight") {
      set("is_overnight", true);
    }
  }

  // ── Keyboard shortcuts ───────────────────────────────────────────────────────
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === "z") { e.preventDefault(); undo(); }
      if (e.key === "Escape" && !showDupPicker) onClose?.();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canUndo, showDupPicker]);

  // ── Render guards ─────────────────────────────────────────────────────────────
  if (!shift && !createMode) return null;

  const isReadOnly  = !canEdit;
  const isDeleted   = panelState === "deleted";
  const isError     = panelState === "error";
  const isSaving    = panelState === "saving";
  const dirty       = JSON.stringify(form) !== JSON.stringify(originalFormRef.current);
  const canSave     = isValid && !isSaving && !isDeleted && (dirty || createMode);

  const dept     = departments.find(d => d.id === (shift?.department_id ?? departmentId));
  const position = positions.find(p => p.id === (form.position_id || shift?.position_id));

  const shiftDate = form.date || shift?.date;
  const dateLabel = shiftDate
    ? format(new Date(shiftDate + "T12:00:00"), "EEE, MMM d")
    : createMode ? "New Shift" : "";

  return (
    <>
      {/* Full backdrop — always dimmed */}
      <div className="fixed inset-0 z-[250]"
        style={{ background: "rgba(0,0,0,0.58)", backdropFilter: "blur(3px)" }}
        onClick={() => !isSaving && onClose?.()}
      />

      {/* Panel */}
      <div className="fixed z-[260] flex flex-col"
        style={{
          right: 0, top: 0, bottom: 0,
          width: "min(420px, 100vw)",
          background: "#060D22",
          borderLeft: "1px solid rgba(0,229,255,0.15)",
          boxShadow: "-24px 0 80px rgba(0,0,0,0.8)",
        }}>

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3.5 shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p style={{ fontSize: 15, fontWeight: 700, color: "#E2F0FF", ...F }}>
                {createMode ? "Add Shift" : position?.name || shift?.position_name || "Shift Detail"}
              </p>
              <StatePill state={panelState} />
            </div>
            <p style={{ fontSize: 10.5, color: "rgba(148,185,230,0.4)", marginTop: 1, ...F }}>
              {dept?.name || shift?.department_name || ""}
              {dateLabel ? ` · ${dateLabel}` : ""}
              {isReadOnly && (
                <span style={{ marginLeft: 6, color: "rgba(148,185,230,0.3)" }}>
                  · <Shield style={{ width: 9, height: 9, display: "inline", marginRight: 2 }} />View only
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {canEdit && canUndo && (
              <button onClick={undo} title="Undo (Cmd+Z)"
                className="w-7 h-7 flex items-center justify-center rounded-lg"
                style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.3)" }}>
                <RotateCcw style={{ width: 11, height: 11, color: "#818CF8" }} />
              </button>
            )}
            {canEdit && !createMode && shift?.id && (
              <button onClick={() => setShowDupPicker(v => !v)} title="Duplicate shift"
                className="w-7 h-7 flex items-center justify-center rounded-lg"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <Copy style={{ width: 11, height: 11, color: "rgba(148,185,230,0.5)" }} />
              </button>
            )}
            <button onClick={() => !isSaving && onClose?.()}
              className="w-7 h-7 flex items-center justify-center rounded-lg"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width: 11, height: 11, color: "rgba(148,185,230,0.5)" }} />
            </button>
          </div>
        </div>

        {/* ── Duplicate date picker (inline) ── */}
        {showDupPicker && (
          <div className="px-5 py-3 shrink-0"
            style={{ background: "rgba(0,229,255,0.04)", borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: "#00E5FF", marginBottom: 6, ...F }}>Duplicate to date:</p>
            <div className="flex gap-2">
              <input type="date" value={dupDate}
                onChange={e => setDupDate(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.2)", color: "#E2F0FF", colorScheme: "dark", ...F }} />
              <button onClick={handleDuplicate}
                className="px-4 py-2 rounded-xl font-bold text-sm active:scale-95"
                style={{ background: "linear-gradient(135deg,#2563eb,#4f46e5)", color: "#fff", ...F }}>
                {isSaving ? <Loader2 style={{ width: 13, height: 13, animation: "sbv9-spin 1s linear infinite" }} /> : "Duplicate"}
              </button>
              <button onClick={() => setShowDupPicker(false)}
                className="px-3 py-2 rounded-xl text-sm"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", ...F }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4" style={{ scrollbarWidth: "none" }}>

          {/* ── Deleted banner ── */}
          {isDeleted && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.35)" }}>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: "#EF4444", ...F }}>Shift deleted</p>
                <p style={{ fontSize: 11, color: "rgba(239,68,68,0.6)", ...F }}>Permanently deleting in {undoCountdown}s…</p>
              </div>
              <button onClick={undoDelete}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold active:scale-95"
                style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)", color: "#EF4444", ...F }}>
                <RotateCcw style={{ width: 11, height: 11 }} /> Undo
              </button>
            </div>
          )}

          {/* ── Error banner ── */}
          {isError && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl"
              style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <div className="min-w-0">
                <p style={{ fontSize: 12, fontWeight: 700, color: "#EF4444", ...F }}>Save Failed</p>
                <p style={{ fontSize: 11, color: "rgba(239,68,68,0.65)", ...F }}>{lastError || "Check connection and retry."}</p>
              </div>
              <button onClick={retry}
                className="flex items-center gap-1 px-3 py-2 rounded-xl font-semibold text-sm active:scale-95 shrink-0"
                style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#EF4444", ...F }}>
                <RefreshCw style={{ width: 11, height: 11 }} /> Retry
              </button>
            </div>
          )}

          {!isDeleted && (
            <>
              {/* ── Blockers ── */}
              {blockers.length > 0 && (
                <div className="space-y-2">
                  {blockers.map((c, i) => <ConflictCard key={i} conflict={c} onResolution={handleResolution} />)}
                </div>
              )}

              {/* ── Warnings ── */}
              {warnings.length > 0 && (
                <div className="space-y-2">
                  {warnings.map((c, i) => <ConflictCard key={i} conflict={c} onResolution={handleResolution} />)}
                </div>
              )}

              {/* ── KPI row (manager only) ── */}
              {!isReadOnly && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Hours", value: hrs > 0 ? `${hrs.toFixed(1)}h` : "—",          color: "#00E5FF" },
                    { label: "Rate",  value: rate ? `$${rate.toFixed(0)}/h` : "—",            color: "#4ADE80" },
                    { label: "Cost",  value: laborCost > 0 ? `$${laborCost.toFixed(0)}` : "—", color: "#A78BFA" },
                  ].map(k => (
                    <div key={k.label} className="flex flex-col items-center py-2.5 rounded-xl"
                      style={{ background: `${k.color}09`, border: `1px solid ${k.color}18` }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: k.color, lineHeight: 1, ...F }}>{k.value}</span>
                      <span style={{ fontSize: 9, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>{k.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* ── Date (create mode only) ── */}
              {createMode && (
                <div>
                  <FieldLabel>Date</FieldLabel>
                  <input type="date" value={form.date}
                    onChange={e => set("date", e.target.value)}
                    className="w-full px-4 rounded-xl outline-none text-sm font-medium"
                    style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", height: 44, colorScheme: "dark", ...F }} />
                </div>
              )}

              {/* ── Employee picker ── */}
              <div>
                <FieldLabel>Employee</FieldLabel>
                <EmployeePicker
                  value={form.employee_name}
                  onChange={(name, id) => { set("employee_name", name); set("employee_id", id ?? ""); }}
                  employees={employees}
                  shift={shift}
                  formState={form}
                  getEmployeeConflicts={getEmployeeConflicts}
                  weeklyHoursMap={weeklyHoursMap}
                  disabled={isReadOnly}
                  positionId={form.position_id || shift?.position_id}
                  positions={positions}
                />
              </div>

              {/* ── Position (manager only) ── */}
              {!isReadOnly && positionOptions.length > 0 && (
                <div>
                  <FieldLabel>Position</FieldLabel>
                  <select value={form.position_id}
                    onChange={e => {
                      const pos = positions.find(p => p.id === e.target.value);
                      set("position_id", e.target.value);
                      if (pos?.default_hourly_rate && !form.hourly_rate) {
                        set("hourly_rate", pos.default_hourly_rate);
                      }
                    }}
                    className="w-full px-4 rounded-xl outline-none text-sm font-medium"
                    style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: form.position_id ? "#E2F0FF" : "rgba(148,185,230,0.35)", height: 44, colorScheme: "dark", ...F }}>
                    <option value="">Select position…</option>
                    {positionOptions.map(p => (
                      <option key={p.id} value={p.id}>{p.name}{p.is_archived ? " (Archived)" : ""}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* ── Time range ── */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <FieldLabel>Time</FieldLabel>
                  {canEdit && (
                    <button onClick={() => set("is_overnight", !form.is_overnight)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold"
                      style={{
                        background: form.is_overnight ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.04)",
                        border: `1px solid ${form.is_overnight ? "rgba(99,102,241,0.4)" : "rgba(255,255,255,0.08)"}`,
                        color: form.is_overnight ? "#818CF8" : "rgba(148,185,230,0.4)", ...F,
                      }}>
                      <Moon style={{ width: 9, height: 9 }} />
                      Overnight
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[{ label: "Start", field: "start_time" }, { label: "End", field: "end_time" }].map(f => (
                    <div key={f.field}>
                      <p style={{ fontSize: 9, color: "rgba(148,185,230,0.35)", marginBottom: 3, ...F }}>{f.label}</p>
                      <input type="time" disabled={isReadOnly}
                        value={form[f.field]}
                        onChange={e => set(f.field, e.target.value)}
                        className="w-full px-3 rounded-xl outline-none text-sm font-medium"
                        style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", height: 44, colorScheme: "dark", opacity: isReadOnly ? 0.5 : 1, ...F }} />
                    </div>
                  ))}
                </div>
                {form.is_overnight && (
                  <p style={{ fontSize: 9.5, color: "rgba(99,102,241,0.65)", marginTop: 4, ...F }}>
                    Overnight — crosses midnight · {hrs.toFixed(1)}h total
                  </p>
                )}
              </div>

              {/* ── Break minutes ── */}
              <div>
                <FieldLabel>
                  <span className="flex items-center gap-1">
                    <Clock style={{ width: 8, height: 8 }} />Break (unpaid)
                  </span>
                </FieldLabel>
                <div className="flex gap-1.5">
                  {[0, 15, 30, 45, 60].map(mins => (
                    <button key={mins} disabled={isReadOnly}
                      onClick={() => set("break_minutes", mins)}
                      className="flex-1 py-2 rounded-xl font-semibold text-xs"
                      style={{
                        background: form.break_minutes === mins ? "rgba(0,229,255,0.15)" : "rgba(255,255,255,0.04)",
                        border: `1px solid ${form.break_minutes === mins ? "rgba(0,229,255,0.4)" : "rgba(255,255,255,0.07)"}`,
                        color: form.break_minutes === mins ? "#00E5FF" : "rgba(148,185,230,0.45)",
                        opacity: isReadOnly ? 0.5 : 1, ...F,
                      }}>
                      {mins === 0 ? "None" : `${mins}m`}
                    </button>
                  ))}
                </div>
              </div>

              {/* ── Hourly rate override (manager only) ── */}
              {!isReadOnly && (
                <div>
                  <FieldLabel>
                    <span className="flex items-center gap-1">
                      <DollarSign style={{ width: 8, height: 8 }} />Per-Shift Rate Override
                    </span>
                  </FieldLabel>
                  <input type="number" min="0" step="0.25"
                    value={form.hourly_rate}
                    onChange={e => set("hourly_rate", e.target.value)}
                    placeholder={assignedEmployee?.default_hourly_rate ? `Default: $${assignedEmployee.default_hourly_rate}/h` : "e.g. 18.00"}
                    className="w-full px-4 rounded-xl outline-none text-sm font-medium"
                    style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", height: 44, colorScheme: "dark", ...F }} />
                  <p style={{ fontSize: 9.5, color: "rgba(148,185,230,0.28)", marginTop: 3, ...F }}>
                    For this shift only — does not modify employee base rate
                  </p>
                </div>
              )}

              {/* ── Manager notes (manager only) ── */}
              {!isReadOnly && (
                <div>
                  <FieldLabel>
                    <span className="flex items-center gap-1">
                      <FileText style={{ width: 8, height: 8 }} />Notes
                    </span>
                  </FieldLabel>
                  <textarea value={form.notes}
                    onChange={e => set("notes", e.target.value)}
                    placeholder="Internal notes for this shift…"
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl outline-none text-sm resize-none"
                    style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", colorScheme: "dark", ...F }} />
                </div>
              )}

              {/* ── Color (manager only) ── */}
              {!isReadOnly && (
                <div>
                  <FieldLabel>Shift Color</FieldLabel>
                  <div className="flex gap-2">
                    {["", "#F97316", "#38BDF8", "#A78BFA", "#4ADE80", "#F43F5E", "#FACC15"].map(c => (
                      <button key={c} onClick={() => set("color", c)}
                        style={{
                          width: 24, height: 24, borderRadius: "50%", flexShrink: 0,
                          background: c || "rgba(255,255,255,0.08)",
                          border: form.color === c ? "2.5px solid #fff" : "2px solid rgba(255,255,255,0.12)",
                        }} />
                    ))}
                  </div>
                </div>
              )}

              {/* ── Employee read-only view ── */}
              {isReadOnly && (
                <div className="rounded-2xl px-4 py-3 space-y-1.5"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: "#E2F0FF", ...F }}>
                    {form.employee_name || "Open Shift"}
                  </p>
                  <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>
                    {shift?.start_time} – {shift?.end_time}
                    {form.break_minutes ? ` · ${form.break_minutes}m break` : ""}
                    {hrs > 0 ? ` · ${hrs.toFixed(1)}h` : ""}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Footer (manager only, not deleted) ── */}
        {!isReadOnly && !isDeleted && (
          <div className="px-5 py-3.5 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="flex gap-2">
              {/* Delete */}
              {!createMode && shift?.id && (
                <>
                  <button onClick={handleDeleteClick} disabled={isSaving}
                    className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-semibold text-sm disabled:opacity-40"
                    style={{
                      background: deleteStage === "confirm" ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${deleteStage === "confirm" ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.08)"}`,
                      color: deleteStage === "confirm" ? "#EF4444" : "rgba(148,185,230,0.5)", ...F,
                    }}>
                    <Trash2 style={{ width: 12, height: 12 }} />
                    {deleteStage === "confirm" ? "Confirm" : "Delete"}
                  </button>
                  {deleteStage === "confirm" && (
                    <button onClick={() => setDeleteStage("idle")}
                      className="px-3.5 py-2.5 rounded-xl text-sm font-semibold"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", ...F }}>
                      Cancel
                    </button>
                  )}
                </>
              )}

              {/* Save / Create */}
              <button onClick={handleSave}
                disabled={!canSave}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm disabled:opacity-30 active:scale-[0.98]"
                style={{
                  background: canSave ? "linear-gradient(135deg,#1d4ed8,#2563eb)" : "rgba(255,255,255,0.04)",
                  border: canSave ? "none" : "1px solid rgba(255,255,255,0.07)",
                  color: canSave ? "#fff" : "rgba(148,185,230,0.3)",
                  boxShadow: canSave ? "0 0 18px rgba(37,99,235,0.4)" : "none", ...F,
                }}>
                {isSaving
                  ? <Loader2 style={{ width: 13, height: 13, animation: "sbv9-spin 1s linear infinite" }} />
                  : panelState === "saved"
                    ? <CheckCircle2 style={{ width: 13, height: 13 }} />
                    : null
                }
                {isSaving ? "Saving…" : panelState === "saved" ? "Saved ✓" : createMode ? "Create Shift" : "Save"}
              </button>
            </div>

            {/* Footer hint */}
            {blockers.length > 0 && (
              <p style={{ fontSize: 10, color: "rgba(239,68,68,0.55)", marginTop: 6, textAlign: "center", ...F }}>
                Resolve {blockers.length} issue{blockers.length !== 1 ? "s" : ""} above to save
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}