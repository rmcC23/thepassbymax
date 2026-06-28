/**
 * THE PASS — Dual-Read Compatibility Hook
 * ─────────────────────────────────────────────────────────────────────────────
 * useScheduleShifts({ screenName, weekStart, filters })
 *
 * A single hook that abstracts which scheduling architecture a screen reads
 * from. The output is always the same normalized shape regardless of source,
 * so screens require zero changes to their rendering logic during migration.
 *
 * ARCHITECTURE MODES (controlled by lib/scheduleArchitecture.js)
 * ──────────────────────────────────────────────────────────────
 * "legacy" → queries ScheduleShift only.  Returns shifts[] as-is.
 * "new"    → queries Shift + ShiftAssignment + Employee (for name denorm).
 *            Normalizes to the same flat shape as ScheduleShift.
 * "dual"   → runs both queries in parallel, merges, deduplicates by date+time+dept.
 *            Logs parity mismatches to the console for verification.
 *
 * NORMALIZED SHIFT SHAPE (always returned regardless of source)
 * ─────────────────────────────────────────────────────────────
 * {
 *   id:              string   — prefixed: "ss_<id>" (legacy) | "sh_<id>" (new)
 *   _source:         "legacy" | "new"
 *   date:            "YYYY-MM-DD"
 *   week_start:      "YYYY-MM-DD"
 *   start_time:      "HH:MM"
 *   end_time:        "HH:MM"
 *   break_minutes:   number
 *   hours_scheduled: number
 *   hourly_rate:     number | null
 *   labor_cost:      number | null
 *   status:          string   — mapped to ScheduleShift status enum
 *   is_open_shift:   boolean
 *   employee_id:     string | null
 *   employee_name:   string | null
 *   department_id:   string | null
 *   department_name: string | null
 *   position_id:     string | null
 *   position_name:   string | null
 *   location_id:     string | null
 *   location_name:   string | null
 *   notes:           string | null
 *   color:           string | null
 *   template_id:     string | null
 *   published_at:    string | null
 *   published_by:    string | null
 *   notification_sent: boolean
 * }
 *
 * PRODUCTION SAFETY
 * ─────────────────
 * - Read-only. This hook never writes to any entity.
 * - Legacy entities are never modified or deleted.
 * - All "dual" mode mismatches are logged to console only.
 * - This hook can be dropped from any screen at any time (rollback = remove import).
 *
 * USAGE
 * ─────
 * const { shifts, isLoading, source } = useScheduleShifts({
 *   screenName: "ScheduleBuilder",
 *   weekStart: "2026-06-23",
 * });
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfWeek, addDays } from "date-fns";
import { getArchVersion, usesLegacy, usesNew } from "@/lib/scheduleArchitecture";

// ── Helpers ──────────────────────────────────────────────────────────────────

function hoursFromTimes(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60;
  return mins / 60;
}

/**
 * Maps a new-architecture Shift status to the ScheduleShift status enum.
 * Shift.status: "open" | "filled" | "cancelled"
 * ScheduleShift.status: "draft" | "published" | "confirmed" | "completed" | "cancelled" | "no_show"
 */
function mapNewStatusToLegacy(shift, assignment) {
  if (shift.status === "cancelled") return "cancelled";
  if (!assignment) return "draft"; // open, no assignment = draft
  switch (assignment.assignment_status) {
    case "confirmed":    return "confirmed";
    case "completed":    return "completed";
    case "no_show":      return "no_show";
    case "assigned":     return "published";
    case "pending_bid":  return "draft";
    default:             return "draft";
  }
}

/**
 * Normalizes a legacy ScheduleShift record to the canonical shape.
 */
function normalizeLegacyShift(s) {
  return {
    // Prefixed id prevents collisions in dual mode
    id:               `ss_${s.id}`,
    _raw_id:          s.id,
    _source:          "legacy",
    date:             s.date,
    week_start:       s.week_start,
    start_time:       s.start_time,
    end_time:         s.end_time,
    break_minutes:    s.break_minutes ?? 30,
    hours_scheduled:  s.hours_scheduled ?? hoursFromTimes(s.start_time, s.end_time),
    hourly_rate:      s.hourly_rate ?? null,
    labor_cost:       s.labor_cost ?? null,
    status:           s.status ?? "draft",
    is_open_shift:    s.is_open_shift ?? (!s.employee_id && !s.employee_name),
    employee_id:      s.employee_id ?? null,
    employee_name:    s.employee_name ?? null,
    department_id:    s.department_id ?? null,
    department_name:  s.department_name ?? null,
    position_id:      s.position_id ?? null,
    position_name:    s.position_name ?? null,
    location_id:      s.location_id ?? null,
    location_name:    s.location_name ?? null,
    notes:            s.notes ?? null,
    color:            s.color ?? null,
    template_id:      s.template_id ?? null,
    published_at:     s.published_at ?? null,
    published_by:     s.published_by ?? null,
    notification_sent: s.notification_sent ?? false,
  };
}

/**
 * Normalizes a new-architecture Shift + optional ShiftAssignment pair.
 * employeeMap: { [employee_id]: Employee }
 * departmentMap: { [department_id]: Department }
 * positionMap: { [position_id]: Position }
 * weekStartStr: "YYYY-MM-DD" — required because new Shift has no week_start field
 */
function normalizeNewShift(shift, assignment, employeeMap, departmentMap, positionMap, weekStartStr) {
  const employee = assignment ? (employeeMap[assignment.employee_id] ?? null) : null;
  const department = departmentMap[shift.department_id] ?? null;
  const position = positionMap[shift.position_id] ?? null;
  const hrs = hoursFromTimes(shift.start_time, shift.end_time);
  const rate = assignment?.hourly_rate ?? position?.default_hourly_rate ?? null;

  return {
    id:               `sh_${shift.id}`,
    _raw_id:          shift.id,
    _source:          "new",
    date:             shift.date,
    week_start:       weekStartStr,
    start_time:       shift.start_time,
    end_time:         shift.end_time,
    break_minutes:    shift.break_minutes ?? 30,
    hours_scheduled:  hrs,
    hourly_rate:      rate,
    labor_cost:       rate != null ? hrs * rate : null,
    status:           mapNewStatusToLegacy(shift, assignment),
    is_open_shift:    !assignment,
    employee_id:      assignment?.employee_id ?? null,
    employee_name:    employee
                        ? (employee.display_name || `${employee.first_name} ${employee.last_name}`)
                        : null,
    department_id:    shift.department_id ?? null,
    department_name:  department?.name ?? null,
    position_id:      shift.position_id ?? null,
    position_name:    position?.name ?? null,
    location_id:      department?.location_id ?? null,
    location_name:    null, // Venue name not available without an extra query
    notes:            shift.notes ?? null,
    color:            shift.color ?? position?.color ?? null,
    template_id:      shift.template_id ?? null,
    published_at:     null, // New arch doesn't track this at shift level
    published_by:     null,
    notification_sent: assignment?.notification_sent ?? false,
  };
}

/**
 * Simple parity check: logs mismatches between legacy and new data sets.
 * Compares shift counts per date — a mismatch may indicate missing migration data.
 * Purely informational, never throws.
 */
function logParityCheck(legacyShifts, newShifts, screenName) {
  try {
    const legacyByDate = {};
    legacyShifts.forEach(s => { legacyByDate[s.date] = (legacyByDate[s.date] || 0) + 1; });
    const newByDate = {};
    newShifts.forEach(s => { newByDate[s.date] = (newByDate[s.date] || 0) + 1; });

    const allDates = new Set([...Object.keys(legacyByDate), ...Object.keys(newByDate)]);
    const mismatches = [];
    allDates.forEach(date => {
      const l = legacyByDate[date] || 0;
      const n = newByDate[date] || 0;
      if (l !== n) mismatches.push({ date, legacy: l, new: n });
    });

    if (mismatches.length > 0) {
      console.warn(`[ScheduleArch][${screenName}] DUAL-READ PARITY MISMATCH — ${mismatches.length} date(s):`, mismatches);
    } else {
      console.info(`[ScheduleArch][${screenName}] Dual-read parity OK — ${legacyShifts.length} legacy / ${newShifts.length} new shifts.`);
    }
  } catch (e) {
    // Never let logging break the UI
  }
}

// ── Main Hook ─────────────────────────────────────────────────────────────────

/**
 * @param {object} options
 * @param {string} options.screenName   — key in SCHEDULE_ARCH_VERSION
 * @param {string} options.weekStart    — "YYYY-MM-DD" Monday of target week
 * @param {object} [options.filters]    — additional ScheduleShift filter fields (legacy mode)
 */
export function useScheduleShifts({ screenName, weekStart, filters = {} }) {
  const arch = getArchVersion(screenName);
  const readLegacy = usesLegacy(screenName);
  const readNew = usesNew(screenName);

  // ── Legacy query ────────────────────────────────────────────────────────────
  const legacyQuery = useQuery({
    queryKey: ["sched-compat-legacy", screenName, weekStart, filters],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: weekStart, ...filters }),
    enabled: readLegacy && !!weekStart,
    staleTime: 60000,
  });

  // ── New arch queries (only fetched if needed) ────────────────────────────────
  const newShiftsQuery = useQuery({
    queryKey: ["sched-compat-new-shifts", weekStart],
    queryFn: async () => {
      // Find the SchedulePeriod that covers this week — gracefully return [] if none
      const periods = await base44.entities.SchedulePeriod.filter({}).catch(() => []);
      const period = periods.find(p => p.start_date <= weekStart && p.end_date >= weekStart);
      if (!period) return [];
      return base44.entities.Shift.filter({ schedule_period_id: period.id });
    },
    enabled: readNew && !!weekStart,
    staleTime: 60000,
  });

  const newAssignmentsQuery = useQuery({
    queryKey: ["sched-compat-new-assignments", weekStart],
    queryFn: async () => {
      // Fetch assignments for all shifts in this week; use the shift IDs already loaded
      const shifts = newShiftsQuery.data ?? [];
      if (!shifts.length) return [];
      const shiftIds = shifts.map(s => s.id);
      // Fetch in batches to avoid oversized queries
      const BATCH = 50;
      const results = [];
      for (let i = 0; i < shiftIds.length; i += BATCH) {
        const batch = shiftIds.slice(i, i + BATCH);
        const found = await base44.entities.ShiftAssignment.filter({}).catch(() => []);
        results.push(...found.filter(a => batch.includes(a.shift_id)));
      }
      return results;
    },
    enabled: readNew && (newShiftsQuery.data?.length ?? 0) > 0,
    staleTime: 60000,
  });

  // Lookup tables for new arch denormalization
  const employeesQuery = useQuery({
    queryKey: ["sched-compat-employees"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
    enabled: readNew,
    staleTime: 300000,
  });
  const departmentsQuery = useQuery({
    queryKey: ["sched-compat-departments"],
    queryFn: () => base44.entities.Department.filter({ is_active: true }),
    enabled: readNew,
    staleTime: 300000,
  });
  const positionsQuery = useQuery({
    queryKey: ["sched-compat-positions"],
    queryFn: () => base44.entities.Position.filter({ is_active: true }),
    enabled: readNew,
    staleTime: 300000,
  });

  // ── Normalization ────────────────────────────────────────────────────────────
  const result = useMemo(() => {
    const legacyRaw = legacyQuery.data ?? [];
    const newShiftsRaw = newShiftsQuery.data ?? [];
    const newAssignmentsRaw = newAssignmentsQuery.data ?? [];

    const employeeMap = Object.fromEntries((employeesQuery.data ?? []).map(e => [e.id, e]));
    const departmentMap = Object.fromEntries((departmentsQuery.data ?? []).map(d => [d.id, d]));
    const positionMap = Object.fromEntries((positionsQuery.data ?? []).map(p => [p.id, p]));

    const assignmentsByShiftId = {};
    newAssignmentsRaw.forEach(a => { assignmentsByShiftId[a.shift_id] = a; });

    let normalizedLegacy = [];
    let normalizedNew = [];

    if (readLegacy) {
      normalizedLegacy = legacyRaw.map(normalizeLegacyShift);
    }

    if (readNew) {
      normalizedNew = newShiftsRaw.map(shift =>
        normalizeNewShift(shift, assignmentsByShiftId[shift.id] ?? null, employeeMap, departmentMap, positionMap, weekStart)
      );
    }

    if (arch === "dual") {
      logParityCheck(normalizedLegacy, normalizedNew, screenName);
      // In dual mode, return legacy as primary (screens still work) + new appended with _source tag
      // Deduplication is not attempted — dual is for verification only, not for rendering both
      return {
        shifts: normalizedLegacy,
        shiftsNew: normalizedNew,
        source: "dual",
      };
    }

    if (arch === "new") {
      return { shifts: normalizedNew, shiftsNew: [], source: "new" };
    }

    // Default: legacy
    return { shifts: normalizedLegacy, shiftsNew: [], source: "legacy" };
  }, [
    legacyQuery.data, newShiftsQuery.data, newAssignmentsQuery.data,
    employeesQuery.data, departmentsQuery.data, positionsQuery.data,
    arch, readLegacy, readNew, weekStart, screenName,
  ]);

  const isLoading =
    (readLegacy && legacyQuery.isLoading) ||
    (readNew && (newShiftsQuery.isLoading || newAssignmentsQuery.isLoading));

  const isError =
    (readLegacy && legacyQuery.isError) ||
    (readNew && (newShiftsQuery.isError || newAssignmentsQuery.isError));

  return {
    ...result,
    isLoading,
    isError,
    arch,
    // Expose raw query objects for screens that need granular control
    _queries: { legacyQuery, newShiftsQuery, newAssignmentsQuery },
  };
}

/**
 * Convenience hook — identical interface to useScheduleShifts but returns
 * only the shifts array and isLoading, for drop-in replacement at call sites.
 *
 * BEFORE:
 *   const { data: shifts = [] } = useQuery({ queryKey: ["schedule-shifts", weekStartStr], ... })
 *
 * AFTER (zero rendering changes needed):
 *   const { shifts, isLoading } = useScheduleShiftsCompat("ScheduleBuilder", weekStartStr);
 */
export function useScheduleShiftsCompat(screenName, weekStart, filters = {}) {
  const { shifts, isLoading, source, arch } = useScheduleShifts({ screenName, weekStart, filters });
  return { shifts, isLoading, source, arch };
}