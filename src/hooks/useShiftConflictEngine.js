/**
 * THE PASS — Shift Conflict Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * useShiftConflictEngine({ employees, timeOffRequests, availabilities, allShifts })
 *
 * Returns a single `checkConflicts(shift, employeeId, opts)` function that
 * runs all six conflict checks defined in the engineering spec:
 *
 *   1. Availability        — StaffAvailability.available === false
 *   2. Time Off            — approved TimeOffRequest covers this date
 *   3. Double Booking      — overlapping ScheduleShift same day
 *   4. Overtime            — employee would exceed max_hours_per_week
 *   5. Position Qual       — employee.position_ids doesn't include the shift's position
 *   6. Department Valid    — employee.department_ids doesn't include the shift's department
 *
 * CONFLICT SHAPE
 * ──────────────
 * {
 *   type:     "availability" | "time_off" | "double_booking" | "overtime"
 *           | "position_qualification" | "department_validation"
 *   severity: "blocker" | "warning"   — blockers require override; warnings are advisory
 *   title:    string
 *   detail:   string
 *   meta:     object   — raw data that caused the conflict (for display/override logging)
 * }
 *
 * PRODUCTION SAFETY
 * ─────────────────
 * - Read-only. Never writes to any entity.
 * - Works entirely from already-fetched data passed in as props.
 * - Falls back gracefully when data is missing (no crashes).
 * - Compatible with both legacy ScheduleShift records and normalized compat shapes.
 */

import { useMemo, useCallback } from "react";

// ── Time helpers ──────────────────────────────────────────────────────────────

function toMinutes(t) {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function hoursFromTimes(start, end) {
  if (!start || !end) return 0;
  let mins = toMinutes(end) - toMinutes(start);
  if (mins < 0) mins += 24 * 60;
  return mins / 60;
}

function rangesOverlap(s1Start, s1End, s2Start, s2End) {
  const a1 = toMinutes(s1Start);
  const a2 = toMinutes(s1End) || toMinutes(s1End) + 24 * 60;
  const b1 = toMinutes(s2Start);
  const b2 = toMinutes(s2End) || toMinutes(s2End) + 24 * 60;
  const end1 = a2 <= a1 ? a2 + 24 * 60 : a2;
  const end2 = b2 <= b1 ? b2 + 24 * 60 : b2;
  return a1 < end2 && b1 < end1;
}

// ── Main Hook ─────────────────────────────────────────────────────────────────

/**
 * @param {object} opts
 * @param {Array}  opts.employees         — active Employee records
 * @param {Array}  opts.timeOffRequests   — TimeOffRequest records (status=approved)
 * @param {Array}  opts.availabilities    — StaffAvailability records
 * @param {Array}  opts.allShifts         — all ScheduleShift records for the week
 */
export function useShiftConflictEngine({ employees = [], timeOffRequests = [], availabilities = [], allShifts = [] }) {

  // Build lookup maps once per data change — not per call
  const employeeMap = useMemo(() =>
    Object.fromEntries(employees.map(e => [e.id, e])),
    [employees]
  );

  const employeeByName = useMemo(() => {
    const m = {};
    employees.forEach(e => {
      const name = e.display_name || `${e.first_name} ${e.last_name}`;
      m[name] = e;
    });
    return m;
  }, [employees]);

  /**
   * Run all conflict checks for assigning `employeeId` (or employeeName) to `shift`.
   *
   * @param {object} shift           — The shift being created or edited (normalized or raw legacy shape)
   * @param {string} employeeIdOrName — Employee id OR display name
   * @param {object} [opts]
   * @param {string} [opts.excludeShiftId] — Shift id to exclude from double-booking check (the shift being edited)
   * @returns {Array<ConflictShape>}  — empty = no conflicts
   */
  const checkConflicts = useCallback((shift, employeeIdOrName, opts = {}) => {
    const conflicts = [];
    if (!employeeIdOrName || !shift?.date) return conflicts;

    // Resolve employee record — accept either id or name
    let employee = employeeMap[employeeIdOrName] ?? employeeByName[employeeIdOrName] ?? null;
    const employeeName = employee
      ? (employee.display_name || `${employee.first_name} ${employee.last_name}`)
      : employeeIdOrName;
    const employeeId = employee?.id ?? null;

    const date = shift.date;
    const startTime = shift.start_time;
    const endTime = shift.end_time;
    const positionId = shift.position_id ?? null;
    const departmentId = shift.department_id ?? null;
    const excludeId = opts.excludeShiftId ?? null;

    // ── 1. Availability ────────────────────────────────────────────────────────
    const unavail = availabilities.find(a =>
      (a.employee_name === employeeName || (employeeId && a.employee_id === employeeId)) &&
      a.date === date &&
      a.available === false
    );
    if (unavail) {
      conflicts.push({
        type: "availability",
        severity: "blocker",
        title: "Marked Unavailable",
        detail: `${employeeName} is unavailable on ${date}${unavail.unavailable_reason ? `: ${unavail.unavailable_reason}` : ""}.`,
        meta: unavail,
      });
    }

    // ── 2. Time Off ────────────────────────────────────────────────────────────
    const pto = timeOffRequests.filter(r =>
      r.status === "approved" &&
      (r.employee_name === employeeName || (employeeId && r.employee_id === employeeId)) &&
      r.start_date <= date &&
      r.end_date >= date
    );
    if (pto.length > 0) {
      conflicts.push({
        type: "time_off",
        severity: "blocker",
        title: "Approved Time Off",
        detail: `${employeeName} has approved ${pto[0].request_type} from ${pto[0].start_date} to ${pto[0].end_date}.`,
        meta: pto[0],
      });
    }

    // ── 3. Double Booking ──────────────────────────────────────────────────────
    const sameDay = allShifts.filter(s =>
      s.id !== excludeId &&
      s._raw_id !== excludeId &&
      (s.employee_name === employeeName || (employeeId && s.employee_id === employeeId)) &&
      s.date === date
    );
    for (const existing of sameDay) {
      if (rangesOverlap(startTime, endTime, existing.start_time, existing.end_time)) {
        conflicts.push({
          type: "double_booking",
          severity: "blocker",
          title: "Scheduling Conflict",
          detail: `${employeeName} already has an overlapping shift: ${existing.start_time}–${existing.end_time}.`,
          meta: existing,
        });
        break; // one is enough
      }
    }

    // ── 4. Overtime ────────────────────────────────────────────────────────────
    const maxHours = employee?.max_hours_per_week ?? 40;
    const shiftHrs = hoursFromTimes(startTime, endTime);
    const scheduledHrs = allShifts
      .filter(s =>
        s.id !== excludeId &&
        s._raw_id !== excludeId &&
        (s.employee_name === employeeName || (employeeId && s.employee_id === employeeId))
      )
      .reduce((sum, s) => sum + hoursFromTimes(s.start_time, s.end_time), 0);

    const projectedHrs = scheduledHrs + shiftHrs;
    if (projectedHrs > maxHours) {
      conflicts.push({
        type: "overtime",
        severity: "warning",
        title: "Overtime Risk",
        detail: `${employeeName} would have ${projectedHrs.toFixed(1)}h this week (max ${maxHours}h). ${(projectedHrs - maxHours).toFixed(1)}h overtime.`,
        meta: { scheduledHrs, shiftHrs, projectedHrs, maxHours },
      });
    }

    // ── 5. Position Qualification ──────────────────────────────────────────────
    if (positionId && employee && Array.isArray(employee.position_ids) && employee.position_ids.length > 0) {
      if (!employee.position_ids.includes(positionId)) {
        conflicts.push({
          type: "position_qualification",
          severity: "warning",
          title: "Position Not Qualified",
          detail: `${employeeName} is not listed for this position. Verify qualifications before assigning.`,
          meta: { positionId, employeePositions: employee.position_ids },
        });
      }
    }

    // ── 6. Department Validation ───────────────────────────────────────────────
    if (departmentId && employee && Array.isArray(employee.department_ids) && employee.department_ids.length > 0) {
      if (!employee.department_ids.includes(departmentId)) {
        conflicts.push({
          type: "department_validation",
          severity: "warning",
          title: "Department Mismatch",
          detail: `${employeeName} is not assigned to this department. Cross-department scheduling detected.`,
          meta: { departmentId, employeeDepts: employee.department_ids },
        });
      }
    }

    return conflicts;
  }, [employeeMap, employeeByName, timeOffRequests, availabilities, allShifts]);

  /**
   * Quick check — returns true if there are any BLOCKER-severity conflicts.
   */
  const hasBlockers = useCallback((shift, employeeIdOrName, opts = {}) => {
    return checkConflicts(shift, employeeIdOrName, opts).some(c => c.severity === "blocker");
  }, [checkConflicts]);

  /**
   * Returns weekly hours already scheduled for an employee (excluding a given shift id).
   */
  const getWeeklyHours = useCallback((employeeIdOrName, excludeShiftId = null) => {
    const employee = employeeMap[employeeIdOrName] ?? employeeByName[employeeIdOrName] ?? null;
    const employeeName = employee
      ? (employee.display_name || `${employee.first_name} ${employee.last_name}`)
      : employeeIdOrName;
    const employeeId = employee?.id ?? null;

    return allShifts
      .filter(s =>
        s.id !== excludeShiftId &&
        s._raw_id !== excludeShiftId &&
        (s.employee_name === employeeName || (employeeId && s.employee_id === employeeId))
      )
      .reduce((sum, s) => sum + hoursFromTimes(s.start_time, s.end_time), 0);
  }, [employeeMap, employeeByName, allShifts]);

  return { checkConflicts, hasBlockers, getWeeklyHours };
}