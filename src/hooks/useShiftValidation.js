/**
 * useShiftValidation
 * ─────────────────────────────────────────────────────────────────────────────
 * Complete validation engine for the Shift Detail Panel.
 *
 * Validates before every write — no invalid data reaches the database.
 *
 * BLOCKING rules (save disabled until resolved):
 *   1. Missing required fields: date, start_time, end_time
 *   2. Invalid time range (end ≤ start, unless overnight flag set)
 *   3. Break minutes exceed shift duration
 *   4. Employee is inactive or terminated
 *   5. Employee has approved time off covering this date
 *   6. Employee is marked unavailable on this date
 *   7. Employee has an overlapping shift (double booking)
 *   8. Position is archived
 *   9. Position does not belong to this department
 *  10. Schedule period is locked or archived
 *  11. Date falls outside schedule period boundaries
 *
 * WARNING rules (advisory only — never blocks save):
 *   1. Overtime: employee would exceed max_hours_per_week
 *   2. Position not listed on employee's position_ids (soft qualification check)
 *   3. Department mismatch (employee not in this department — advisory)
 *
 * Each conflict shape:
 *   { type, severity, title, detail, resolutions: [{ label, action }] }
 */

import { useCallback } from "react";
import { useShiftConflictEngine } from "./useShiftConflictEngine";
import { isPeriodLocked } from "@/lib/shiftSchedulePeriod";

function toMin(t) {
  if (!t) return null;
  const parts = t.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function hoursFromTimes(s, e) {
  if (!s || !e) return 0;
  let mins = toMin(e) - toMin(s);
  if (mins < 0) mins += 24 * 60;
  return Math.max(0, mins / 60);
}

// ─────────────────────────────────────────────────────────────────────────────

export function useShiftValidation({
  employees     = [],
  timeOffRequests = [],
  availabilities  = [],
  allShifts     = [],
  positions     = [],
  departments   = [],
  schedulePeriod = null,   // current SchedulePeriod record (may be null)
}) {
  const { checkConflicts, getWeeklyHours } = useShiftConflictEngine({
    employees, timeOffRequests, availabilities, allShifts,
  });

  /**
   * Full validation pass.
   *
   * @param {object} formState   — current form values
   * @param {object} [shift]     — existing Shift record (null for creates)
   * @returns {{ blockers, warnings, isValid }}
   */
  const validate = useCallback((formState, shift) => {
    const blockers = [];
    const warnings = [];

    const {
      start_time,
      end_time,
      is_overnight,
      break_minutes,
      employee_id,
      employee_name,
      position_id,
      date,
    } = formState;

    const shiftId = shift?.id ?? null;

    // ── 1. Required fields ────────────────────────────────────────────────────
    if (!date) {
      blockers.push({
        type: "missing_date",
        severity: "blocker",
        title: "Date Required",
        detail: "A shift date is required.",
        resolutions: [],
      });
    }
    if (!start_time) {
      blockers.push({
        type: "missing_start_time",
        severity: "blocker",
        title: "Start Time Required",
        detail: "A start time is required.",
        resolutions: [],
      });
    }
    if (!end_time) {
      blockers.push({
        type: "missing_end_time",
        severity: "blocker",
        title: "End Time Required",
        detail: "An end time is required.",
        resolutions: [],
      });
    }

    // ── 2. Time range ─────────────────────────────────────────────────────────
    const startMin = toMin(start_time);
    const endMin   = toMin(end_time);

    if (startMin !== null && endMin !== null && !is_overnight && endMin <= startMin) {
      blockers.push({
        type: "time_range",
        severity: "blocker",
        title: "Invalid Time Range",
        detail: "End time must be after start time. Enable the overnight toggle if this shift crosses midnight.",
        resolutions: [{ label: "Enable overnight shift", action: "set_overnight" }],
      });
    }

    // ── 3. Break duration ─────────────────────────────────────────────────────
    const shiftHrs  = hoursFromTimes(start_time, end_time);
    const breakHrs  = (Number(break_minutes) || 0) / 60;
    if (shiftHrs > 0 && breakHrs >= shiftHrs) {
      blockers.push({
        type: "break_duration",
        severity: "blocker",
        title: "Break Exceeds Shift Duration",
        detail: `Break (${break_minutes}m) cannot equal or exceed the shift length (${(shiftHrs * 60).toFixed(0)}m).`,
        resolutions: [],
      });
    }

    // ── 4. Schedule period locked ──────────────────────────────────────────────
    if (schedulePeriod && isPeriodLocked(schedulePeriod)) {
      blockers.push({
        type: "period_locked",
        severity: "blocker",
        title: "Schedule Period Locked",
        detail: `This schedule period is ${schedulePeriod.status}. No edits are allowed.`,
        resolutions: [],
      });
    }

    // ── 5. Date within period boundaries ─────────────────────────────────────
    if (schedulePeriod && date) {
      const weekStart = schedulePeriod.week_start;
      if (weekStart) {
        const weekStartDate = new Date(weekStart + "T00:00:00");
        const weekEndDate   = new Date(weekStartDate);
        weekEndDate.setDate(weekEndDate.getDate() + 6);
        const shiftDate = new Date(date + "T00:00:00");
        if (shiftDate < weekStartDate || shiftDate > weekEndDate) {
          blockers.push({
            type: "date_out_of_period",
            severity: "blocker",
            title: "Date Outside Schedule Period",
            detail: `${date} is outside this schedule period (${weekStart} to ${weekStart} +6 days).`,
            resolutions: [],
          });
        }
      }
    }

    // ── 6. Position checks ────────────────────────────────────────────────────
    if (position_id) {
      const pos = positions.find(p => p.id === position_id);
      if (pos?.is_archived) {
        blockers.push({
          type: "position_archived",
          severity: "blocker",
          title: "Position is Archived",
          detail: `"${pos.name}" has been archived and cannot be scheduled.`,
          resolutions: [],
        });
      }
      if (pos && shift?.department_id && pos.department_id && pos.department_id !== shift.department_id) {
        blockers.push({
          type: "position_department",
          severity: "blocker",
          title: "Position Not in Department",
          detail: `"${pos.name}" belongs to a different department than this shift.`,
          resolutions: [],
        });
      }
    }

    // ── 7–11. Employee-specific checks ────────────────────────────────────────
    if (employee_name || employee_id) {
      const empIdOrName = employee_name || employee_id;

      // Employee status
      const empRecord = employees.find(e =>
        e.id === employee_id ||
        (e.display_name || `${e.first_name} ${e.last_name}`) === employee_name
      );
      if (empRecord && empRecord.status !== "active") {
        blockers.push({
          type: "employee_inactive",
          severity: "blocker",
          title: "Employee Not Active",
          detail: `${employee_name || "This employee"} is currently "${empRecord.status}" and cannot be scheduled.`,
          resolutions: [{ label: "Choose another employee", action: "choose_employee" }],
        });
      }

      // Run conflict engine checks
      const shiftForCheck = {
        ...shift,
        start_time,
        end_time,
        date,
        position_id: position_id || shift?.position_id,
        department_id: shift?.department_id,
      };
      const engineConflicts = checkConflicts(shiftForCheck, empIdOrName, { excludeShiftId: shiftId });

      for (const c of engineConflicts) {
        if (c.type === "overtime") {
          warnings.push({
            ...c,
            resolutions: [
              { label: "Continue anyway", action: "continue_anyway" },
              { label: "Choose another employee", action: "choose_employee" },
            ],
          });
        } else if (c.type === "position_qualification") {
          warnings.push({
            ...c,
            resolutions: [
              { label: "Assign anyway", action: "continue_anyway" },
              { label: "Choose another employee", action: "choose_employee" },
            ],
          });
        } else if (c.type === "department_validation") {
          warnings.push({
            ...c,
            resolutions: [
              { label: "Assign anyway", action: "continue_anyway" },
              { label: "Choose another employee", action: "choose_employee" },
            ],
          });
        } else {
          // availability, time_off, double_booking → blockers
          const resolutions = [];
          if (c.type === "availability") {
            resolutions.push({ label: "Choose another employee", action: "choose_employee" });
            resolutions.push({ label: "View availability", action: "view_availability" });
          } else if (c.type === "time_off") {
            resolutions.push({ label: "Choose another employee", action: "choose_employee" });
          } else if (c.type === "double_booking") {
            resolutions.push({ label: "Choose another employee", action: "choose_employee" });
          }
          blockers.push({ ...c, resolutions });
        }
      }
    }

    return { blockers, warnings, isValid: blockers.length === 0 };
  }, [checkConflicts, employees, positions, schedulePeriod]);

  /**
   * Per-employee conflict summary for the employee picker.
   * Returns only BLOCKER conflicts so we can show exactly why each candidate
   * is blocked (never silently greyed out).
   */
  const getEmployeeConflicts = useCallback((employee, shift, formState) => {
    if (!employee || !shift) return [];
    const name = employee.display_name || `${employee.first_name} ${employee.last_name}`;
    const shiftForCheck = {
      ...shift,
      start_time:    formState.start_time,
      end_time:      formState.end_time,
      date:          formState.date || shift.date,
      position_id:   formState.position_id || shift.position_id,
      department_id: shift.department_id,
    };
    return checkConflicts(shiftForCheck, name, { excludeShiftId: shift.id });
  }, [checkConflicts]);

  return { validate, getEmployeeConflicts, getWeeklyHours };
}