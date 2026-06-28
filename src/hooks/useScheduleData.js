/**
 * useScheduleData — Compatibility (Dual-Read) Hook
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of schedule data for the Schedule Builder.
 *
 * Supports three modes controlled by lib/scheduleMigrationConfig.js:
 *
 *   LEGACY — reads ScheduleShift only  (identical to current production)
 *   DUAL   — reads both ScheduleShift AND Shift+ShiftAssignment+SchedulePeriod,
 *             normalizes to the same shape, runs parity check, logs mismatches
 *   NEW    — reads Shift+ShiftAssignment+SchedulePeriod only
 *
 * The Schedule Builder consumes the returned `shifts` array and never knows
 * which backend produced the data.
 *
 * OUTPUT SHAPE (matches existing ScheduleShift fields consumed by the grid):
 * {
 *   id, date, week_start, start_time, end_time, break_minutes,
 *   employee_name, employee_id, position_name, position_id,
 *   department_name, department_id, location_id, location_name,
 *   hourly_rate, labor_cost, hours_scheduled,
 *   status, is_open_shift, color, notes,
 *   published_at, confirmed_at, notification_sent,
 *   _source: "legacy" | "new"   (internal, not used by grid)
 * }
 *
 * PARITY (DUAL mode only):
 *   Mismatches are console.warn'd with [PARITY] prefix AND persisted to
 *   the SchedulingParityLog entity (queryable/auditable, fire-and-forget).
 *   Never thrown, never shown to users, never interrupts scheduling.
 *
 * REGRESSION SAFETY:
 *   In LEGACY mode this hook is a pure pass-through of the same
 *   base44.entities.ScheduleShift.filter() calls that exist today.
 *   Zero behavioral difference.
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { SCHEDULE_MIGRATION_MODE, MIGRATION_MODES } from "@/lib/scheduleMigrationConfig";

const MODE = SCHEDULE_MIGRATION_MODE;

// ── Parity fields checked per-record ─────────────────────────────────────────
const PARITY_FIELDS = [
  // Assignment
  "employee_name",
  "position_name",
  "department_name",
  // Timing
  "start_time",
  "end_time",
  "date",
  "break_minutes",
  // Meta
  "color",
  "notes",
  // Status
  "status",       // covers published state + locked state
  "is_open_shift",
  // Pay
  "hourly_rate",
  "hours_scheduled",
  "labor_cost",
];

// ── Hours helper ──────────────────────────────────────────────────────────────
function calcHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60;
  return Math.max(0, mins / 60);
}

// ── Normalize a ScheduleShift record into the canonical shape ─────────────────
function normalizeLegacy(s) {
  const hours = s.hours_scheduled ?? calcHours(s.start_time, s.end_time);
  const rate  = s.hourly_rate ?? 0;
  return {
    // identity
    id:               s.id,
    _source:          "legacy",
    // time
    date:             s.date,
    week_start:       s.week_start,
    start_time:       s.start_time,
    end_time:         s.end_time,
    break_minutes:    s.break_minutes ?? 30,
    hours_scheduled:  hours,
    // employee
    employee_id:      s.employee_id   ?? null,
    employee_name:    s.employee_name ?? null,
    is_open_shift:    s.is_open_shift ?? (!s.employee_name),
    // position / dept / location
    position_id:      s.position_id   ?? null,
    position_name:    s.position_name ?? s.role ?? null,
    department_id:    s.department_id   ?? null,
    department_name:  s.department_name ?? null,
    location_id:      s.location_id   ?? "default",
    location_name:    s.location_name ?? null,
    // pay
    hourly_rate:      rate,
    labor_cost:       s.labor_cost ?? (hours * rate),
    // status
    status:           s.status ?? "draft",
    // meta
    color:            s.color   ?? null,
    notes:            s.notes   ?? null,
    template_id:      s.template_id ?? null,
    published_at:     s.published_at  ?? null,
    confirmed_at:     s.confirmed_at  ?? null,
    notification_sent: s.notification_sent ?? false,
  };
}

// ── Normalize a Shift + ShiftAssignment + supporting data into canonical shape ─
function normalizeNew(shift, assignment, employeeMap, positionMap, departmentMap, period) {
  const emp   = assignment ? (employeeMap[assignment.employee_id] ?? null) : null;
  const pos   = positionMap[shift.position_id]   ?? null;
  const dept  = departmentMap[shift.department_id] ?? null;

  const empName = emp
    ? (emp.display_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim())
    : null;

  const rate   = assignment?.hourly_rate ?? emp?.default_hourly_rate ?? 0;
  const hours  = calcHours(shift.start_time, shift.end_time);

  // Map new Shift.status ("open"/"filled"/"cancelled") to legacy grid status
  let gridStatus = "draft";
  if (period?.status === "published") gridStatus = "published";
  else if (shift.status === "cancelled")  gridStatus = "cancelled";

  return {
    id:               shift.id,
    _source:          "new",
    date:             shift.date,
    week_start:       period?.week_start ?? null,
    start_time:       shift.start_time,
    end_time:         shift.end_time,
    break_minutes:    shift.break_minutes ?? 30,
    hours_scheduled:  hours,
    employee_id:      assignment?.employee_id ?? null,
    employee_name:    empName,
    is_open_shift:    !empName,
    position_id:      shift.position_id  ?? null,
    position_name:    pos?.name          ?? null,
    department_id:    shift.department_id ?? null,
    department_name:  dept?.name         ?? null,
    location_id:      period?.venue_id   ?? "default",
    location_name:    null,
    hourly_rate:      rate,
    labor_cost:       hours * rate,
    status:           gridStatus,
    color:            shift.color  ?? null,
    notes:            shift.notes  ?? null,
    template_id:      shift.template_id ?? null,
    published_at:     period?.published_at ?? null,
    confirmed_at:     assignment?.confirmed_at ?? null,
    notification_sent: assignment?.notification_sent ?? false,
    // extra refs for the detail panel
    _shift_id:        shift.id,
    _assignment_id:   assignment?.id ?? null,
    _period_id:       shift.schedule_period_id ?? null,
  };
}

// ── Persist parity log entries (fire-and-forget, never throws) ───────────────
function persistParityLogs(entries) {
  if (!entries.length) return;
  base44.entities.SchedulingParityLog.bulkCreate(entries).catch(() => {});
}

// ── Aggregate helpers ─────────────────────────────────────────────────────────
function aggWeekTotals(shifts) {
  return shifts.reduce((acc, s) => {
    acc.count      += 1;
    acc.hours      += s.hours_scheduled ?? 0;
    acc.laborCost  += s.labor_cost      ?? 0;
    acc.openShifts += s.is_open_shift   ? 1 : 0;
    // OT: track hours per employee
    if (s.employee_name) acc.empHours[s.employee_name] = (acc.empHours[s.employee_name] || 0) + (s.hours_scheduled ?? 0);
    return acc;
  }, { count: 0, hours: 0, laborCost: 0, openShifts: 0, empHours: {} });
}

function aggByDate(shifts) {
  const m = {};
  shifts.forEach(s => {
    if (!m[s.date]) m[s.date] = { count: 0, hours: 0, laborCost: 0 };
    m[s.date].count     += 1;
    m[s.date].hours     += s.hours_scheduled ?? 0;
    m[s.date].laborCost += s.labor_cost      ?? 0;
  });
  return m;
}

function aggByDept(shifts) {
  const m = {};
  shifts.forEach(s => {
    const key = s.department_name || "unassigned";
    if (!m[key]) m[key] = { count: 0, hours: 0 };
    m[key].count += 1;
    m[key].hours += s.hours_scheduled ?? 0;
  });
  return m;
}

// ── Parity check (DUAL mode only) ─────────────────────────────────────────────
// Returns nothing; all mismatches are console.warn'd AND persisted to SchedulingParityLog.
function runParityCheck(legacyNormalized, newNormalized, weekStart) {
  const now = new Date().toISOString();
  const base = { detected_at: now, migration_mode: "DUAL", week_start: weekStart };
  const logs = [];

  function log(entry) {
    console.warn(`[PARITY] ${entry.aggregate_label || `id=${entry.source_shift_id} field="${entry.field_name}"`} — legacy: "${entry.legacy_value}" new: "${entry.new_value}"`);
    logs.push({ ...base, ...entry });
  }

  const legacyById = new Map(legacyNormalized.map(s => [s.id, s]));
  const newById    = new Map(newNormalized.map(s => [s.id, s]));

  // ── 1. Shift count ──────────────────────────────────────────────────────────
  if (legacyById.size !== newById.size) {
    log({ check_type: "count_mismatch", aggregate_label: "Shift count", legacy_value: String(legacyById.size), new_value: String(newById.size) });
  }

  // ── 2. Shifts in legacy but not in new ─────────────────────────────────────
  for (const [id, ls] of legacyById) {
    if (!newById.has(id)) {
      log({ check_type: "record_missing", source_shift_id: id, employee_name: ls.employee_name ?? null, shift_date: ls.date ?? null, aggregate_label: "Record missing in new arch", legacy_value: id, new_value: null });
    }
  }

  // ── 3. Shifts in new but not in legacy ─────────────────────────────────────
  for (const [id, ns] of newById) {
    if (!legacyById.has(id)) {
      log({ check_type: "record_extra", source_shift_id: id, employee_name: ns.employee_name ?? null, shift_date: ns.date ?? null, aggregate_label: "Extra record in new arch", legacy_value: null, new_value: id });
    }
  }

  // ── 4. Per-record field-level mismatches ────────────────────────────────────
  for (const [id, ls] of legacyById) {
    const ns = newById.get(id);
    if (!ns) continue;
    for (const field of PARITY_FIELDS) {
      const lv = ls[field] ?? null;
      const nv = ns[field] ?? null;
      const lvStr = typeof lv === "number" ? lv.toFixed(2) : String(lv);
      const nvStr = typeof nv === "number" ? nv.toFixed(2) : String(nv);
      if (lvStr !== nvStr) {
        log({ check_type: "field_mismatch", source_shift_id: id, field_name: field, employee_name: ls.employee_name ?? null, shift_date: ls.date ?? null, legacy_value: lvStr, new_value: nvStr });
      }
    }
  }

  // ── 5. Week totals ─────────────────────────────────────────────────────────
  const lWeek = aggWeekTotals(legacyNormalized);
  const nWeek = aggWeekTotals(newNormalized);
  if (lWeek.count !== nWeek.count)
    log({ check_type: "aggregate_mismatch", aggregate_label: "Week total shift count", legacy_value: String(lWeek.count), new_value: String(nWeek.count) });
  if (Math.abs(lWeek.hours - nWeek.hours) > 0.1)
    log({ check_type: "aggregate_mismatch", aggregate_label: "Week total hours", legacy_value: lWeek.hours.toFixed(1), new_value: nWeek.hours.toFixed(1) });
  if (Math.abs(lWeek.laborCost - nWeek.laborCost) > 1)
    log({ check_type: "aggregate_mismatch", aggregate_label: "Week labor cost", legacy_value: lWeek.laborCost.toFixed(2), new_value: nWeek.laborCost.toFixed(2) });
  if (lWeek.openShifts !== nWeek.openShifts)
    log({ check_type: "aggregate_mismatch", aggregate_label: "Week open shifts", legacy_value: String(lWeek.openShifts), new_value: String(nWeek.openShifts) });

  // ── 6. Overtime employees ──────────────────────────────────────────────────
  const lOT = Object.entries(lWeek.empHours).filter(([,h]) => h > 40).map(([n]) => n).sort();
  const nOT = Object.entries(nWeek.empHours).filter(([,h]) => h > 40).map(([n]) => n).sort();
  if (JSON.stringify(lOT) !== JSON.stringify(nOT))
    log({ check_type: "aggregate_mismatch", aggregate_label: "Overtime employees", legacy_value: lOT.join(", "), new_value: nOT.join(", ") });

  // ── 7. Daily totals ────────────────────────────────────────────────────────
  const lDays = aggByDate(legacyNormalized);
  const nDays = aggByDate(newNormalized);
  const allDates = new Set([...Object.keys(lDays), ...Object.keys(nDays)]);
  for (const date of allDates) {
    const ld = lDays[date] ?? { count: 0, hours: 0, laborCost: 0 };
    const nd = nDays[date] ?? { count: 0, hours: 0, laborCost: 0 };
    if (ld.count !== nd.count)
      log({ check_type: "aggregate_mismatch", aggregate_label: `Daily shift count ${date}`, shift_date: date, legacy_value: String(ld.count), new_value: String(nd.count) });
    if (Math.abs(ld.hours - nd.hours) > 0.1)
      log({ check_type: "aggregate_mismatch", aggregate_label: `Daily hours ${date}`, shift_date: date, legacy_value: ld.hours.toFixed(1), new_value: nd.hours.toFixed(1) });
    if (Math.abs(ld.laborCost - nd.laborCost) > 1)
      log({ check_type: "aggregate_mismatch", aggregate_label: `Daily labor cost ${date}`, shift_date: date, legacy_value: ld.laborCost.toFixed(2), new_value: nd.laborCost.toFixed(2) });
  }

  // ── 8. Department summaries ────────────────────────────────────────────────
  const lDepts = aggByDept(legacyNormalized);
  const nDepts = aggByDept(newNormalized);
  const allDepts = new Set([...Object.keys(lDepts), ...Object.keys(nDepts)]);
  for (const dept of allDepts) {
    const ld = lDepts[dept] ?? { count: 0, hours: 0 };
    const nd = nDepts[dept] ?? { count: 0, hours: 0 };
    if (ld.count !== nd.count)
      log({ check_type: "aggregate_mismatch", aggregate_label: `Dept "${dept}" shift count`, legacy_value: String(ld.count), new_value: String(nd.count) });
    if (Math.abs(ld.hours - nd.hours) > 0.1)
      log({ check_type: "aggregate_mismatch", aggregate_label: `Dept "${dept}" hours`, legacy_value: ld.hours.toFixed(1), new_value: nd.hours.toFixed(1) });
  }

  // ── Persist all collected mismatches (fire-and-forget) ─────────────────────
  persistParityLogs(logs);
}

// ── Main hook ─────────────────────────────────────────────────────────────────

export function useScheduleData({ weekStartStr, prevWeekStr, venueId = "default" }) {
  const isLegacy = MODE === MIGRATION_MODES.LEGACY;
  const isNew    = MODE === MIGRATION_MODES.NEW;
  const isDual   = MODE === MIGRATION_MODES.DUAL;

  // ── LEGACY queries (always fetched in LEGACY + DUAL) ─────────────────────
  const { data: legacyShifts = [], isLoading: legacyLoading } = useQuery({
    queryKey:  ["schedule-shifts", weekStartStr],
    queryFn:   () => base44.entities.ScheduleShift.filter({ week_start: weekStartStr }),
    staleTime: 60000,
    enabled:   isLegacy || isDual,
  });

  const { data: legacyPrev = [], isLoading: legacyPrevLoading } = useQuery({
    queryKey:  ["schedule-shifts", prevWeekStr],
    queryFn:   () => base44.entities.ScheduleShift.filter({ week_start: prevWeekStr }),
    staleTime: 300000,
    enabled:   isLegacy || isDual,
  });

  // ── NEW arch queries (always fetched in NEW + DUAL) ───────────────────────
  const { data: newShifts = [], isLoading: newShiftsLoading } = useQuery({
    queryKey:  ["shifts-new", weekStartStr],
    queryFn:   () => base44.entities.Shift.filter({ week_start: weekStartStr }).catch(() => []),
    staleTime: 60000,
    enabled:   isNew || isDual,
  });

  const { data: newAssignments = [] } = useQuery({
    queryKey:  ["shift-assignments", weekStartStr],
    queryFn:   async () => {
      // Fetch assignments for all shifts in the period
      const periods = await base44.entities.SchedulePeriod.filter({ venue_id: venueId, week_start: weekStartStr });
      if (!periods.length) return [];
      const periodShifts = await base44.entities.Shift.filter({ schedule_period_id: periods[0].id });
      if (!periodShifts.length) return [];
      // Fetch assignments for each shift (batch via filter)
      const shiftIds = periodShifts.map(s => s.id);
      // Filter by shift_id inclusion — fetch all and filter client-side to avoid
      // N+1 while staying within entity API constraints
      const all = await base44.entities.ShiftAssignment.filter({ assignment_status: "assigned" });
      return all.filter(a => shiftIds.includes(a.shift_id));
    },
    staleTime: 60000,
    enabled:   isNew || isDual,
  });

  const { data: schedulePeriods = [] } = useQuery({
    queryKey:  ["schedule-period", venueId, weekStartStr],
    queryFn:   () => base44.entities.SchedulePeriod.filter({ venue_id: venueId, week_start: weekStartStr }),
    staleTime: 120000,
    enabled:   isNew || isDual,
  });

  const { data: employees = [] } = useQuery({
    queryKey:  ["employees-active"],
    queryFn:   () => base44.entities.Employee.filter({ status: "active" }),
    staleTime: 300000,
    enabled:   isNew || isDual,
  });

  const { data: positions = [] } = useQuery({
    queryKey:  ["positions-active"],
    queryFn:   () => base44.entities.Position.filter({ is_archived: false }),
    staleTime: 300000,
    enabled:   isNew || isDual,
  });

  const { data: departments = [] } = useQuery({
    queryKey:  ["departments", "default"],
    queryFn:   () => base44.entities.Department.filter({ location_id: "default", is_active: true }),
    staleTime: 60000,
    enabled:   isNew || isDual,
  });

  // ── Lookup maps (NEW + DUAL) ──────────────────────────────────────────────
  const employeeMap   = useMemo(() => Object.fromEntries(employees.map(e => [e.id, e])),   [employees]);
  const positionMap   = useMemo(() => Object.fromEntries(positions.map(p => [p.id, p])),   [positions]);
  const departmentMap = useMemo(() => Object.fromEntries(departments.map(d => [d.id, d])), [departments]);
  const periodMap     = useMemo(() => Object.fromEntries(schedulePeriods.map(p => [p.id, p])), [schedulePeriods]);
  const assignmentByShift = useMemo(() => {
    const m = {};
    newAssignments.forEach(a => { m[a.shift_id] = a; });
    return m;
  }, [newAssignments]);

  const currentPeriod = schedulePeriods[0] ?? null;

  // ── Normalize new-arch shifts ─────────────────────────────────────────────
  const newNormalized = useMemo(() => {
    if (isLegacy) return [];
    return newShifts.map(s =>
      normalizeNew(s, assignmentByShift[s.id] ?? null, employeeMap, positionMap, departmentMap, periodMap[s.schedule_period_id] ?? currentPeriod)
    );
  }, [newShifts, assignmentByShift, employeeMap, positionMap, departmentMap, periodMap, currentPeriod, isLegacy]);

  // ── Normalize legacy shifts ───────────────────────────────────────────────
  const legacyNormalized = useMemo(() => {
    if (isNew) return [];
    return legacyShifts.map(normalizeLegacy);
  }, [legacyShifts, isNew]);

  // ── DUAL: run parity check (developer-only, no user impact) ──────────────
  useMemo(() => {
    if (!isDual || !legacyNormalized.length || !newNormalized.length) return;
    runParityCheck(legacyNormalized, newNormalized, weekStartStr);
  }, [isDual, legacyNormalized, newNormalized, weekStartStr]);

  // ── Final shift list returned to Schedule Builder ─────────────────────────
  const shifts = useMemo(() => {
    if (isLegacy) return legacyNormalized;
    if (isNew)    return newNormalized;
    // DUAL: primary source is legacy (authoritative), new is monitored in background
    return legacyNormalized;
  }, [isLegacy, isNew, isDual, legacyNormalized, newNormalized]);

  // ── Previous-week shifts (for "Copy Week" — legacy only for now) ──────────
  const prevShifts = useMemo(() => {
    if (isNew) return [];
    return legacyPrev.map(normalizeLegacy);
  }, [legacyPrev, isNew]);

  const isLoading =
    (isLegacy && legacyLoading) ||
    (isNew    && newShiftsLoading) ||
    (isDual   && (legacyLoading || newShiftsLoading));

  return {
    shifts,
    prevShifts,
    currentPeriod,
    currentSchedulePeriod: currentPeriod, // alias consumed by ScheduleBuilder
    isLoading,
    mode: MODE,
  };
}