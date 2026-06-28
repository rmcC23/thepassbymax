/**
 * useShiftWritePath
 * ─────────────────────────────────────────────────────────────────────────────
 * Complete production write path for the Shift Detail Panel.
 * Writes ONLY to: Shift, ShiftAssignment, SchedulePeriod.
 * Never touches ScheduleShift or any other legacy entity.
 *
 * Supported operations:
 *   save()       — create or update Shift + ShiftAssignment (diff-only on edit)
 *   deleteShift() — reversible delete with 5-second undo window
 *   duplicate()  — clone a shift to the same or another date
 *
 * State machine:
 *   "clean"      — no unsaved changes
 *   "editing"    — field changed, not yet validated/saved
 *   "validating" — async check in progress (auto-save blocked)
 *   "blocked"    — validation found blockers (save button disabled)
 *   "ready"      — passes validation, save enabled
 *   "saving"     — write in flight (duplicate save guard active)
 *   "saved"      — last write succeeded
 *   "error"      — unrecoverable failure (shown inline, retry available)
 *   "offline"    — queued for when connection returns
 *   "deleted"    — undo countdown active
 *   "readonly"   — canEdit is false
 *
 * Audit logging: every successful write calls logShiftAction().
 * SchedulePeriod: resolved/created automatically before every write.
 *
 * REGRESSION SAFETY: zero imports from or writes to legacy ScheduleShift.
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { logShiftAction } from "@/lib/shiftAuditLogger";
import { resolveSchedulePeriod, isPeriodLocked, getWeekStart } from "@/lib/shiftSchedulePeriod";

const UNDO_WINDOW_MS = 5000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1200;

// Fields that belong on the Shift entity (demand slot)
const SHIFT_FIELDS = new Set([
  "start_time", "end_time", "break_minutes", "notes",
  "color", "status", "date", "min_staff", "position_id",
]);

// Fields that belong on ShiftAssignment
const ASSIGNMENT_FIELDS = new Set(["employee_id", "hourly_rate"]);

// ── Helpers ───────────────────────────────────────────────────────────────────

function diffFields(original = {}, current = {}) {
  const changed = {};
  for (const key of Object.keys(current)) {
    const a = original[key] ?? null;
    const b = current[key] ?? null;
    if (String(a) !== String(b)) changed[key] = b;
  }
  return changed;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function withRetry(fn, retries = MAX_RETRIES) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      // Don't retry validation/conflict errors (4xx)
      const status = err?.status ?? err?.statusCode ?? 0;
      if (status >= 400 && status < 500) throw err;
      if (i < retries) await sleep(RETRY_DELAY_MS * Math.pow(2, i));
    }
  }
  throw lastErr;
}

// ── Main hook ─────────────────────────────────────────────────────────────────

export function useShiftWritePath({ shift, canEdit, actor, onSaved, onDeleted }) {
  const [panelState, setPanelState] = useState(canEdit ? "clean" : "readonly");
  const [lastError, setLastError] = useState(null);
  const [undoCountdown, setUndoCountdown] = useState(0);

  const isSavingRef = useRef(false);
  const undoTimerRef = useRef(null);
  const undoIntervalRef = useRef(null);
  const deletedSnapshotRef = useRef(null);

  // ── Internal helpers ────────────────────────────────────────────────────────

  async function getOrCreatePeriod(venueId, dateStr) {
    if (!venueId || !dateStr) return { period: null, isLocked: false };
    return resolveSchedulePeriod(venueId, dateStr);
  }

  async function writeShiftFields(shiftId, changedFields) {
    const toWrite = {};
    for (const k of Object.keys(changedFields)) {
      if (SHIFT_FIELDS.has(k)) toWrite[k] = changedFields[k];
    }
    if (Object.keys(toWrite).length === 0) return;
    await withRetry(() => base44.entities.Shift.update(shiftId, toWrite));
  }

  async function upsertAssignment({ shiftId, employeeId, hourlyRate, assignmentId, assignedBy }) {
    const now = new Date().toISOString();
    if (!employeeId) {
      if (assignmentId) {
        await withRetry(() =>
          base44.entities.ShiftAssignment.update(assignmentId, { assignment_status: "swapped_out" })
        );
      }
      return null;
    }
    if (assignmentId) {
      const patch = {};
      if (employeeId) patch.employee_id = employeeId;
      if (hourlyRate !== null && hourlyRate !== undefined && hourlyRate !== "") {
        patch.hourly_rate = Number(hourlyRate);
      }
      return withRetry(() => base44.entities.ShiftAssignment.update(assignmentId, patch));
    }
    return withRetry(() =>
      base44.entities.ShiftAssignment.create({
        shift_id: shiftId,
        employee_id: employeeId,
        hourly_rate: hourlyRate ? Number(hourlyRate) : null,
        assignment_status: "assigned",
        assigned_at: now,
        assigned_by: assignedBy ?? null,
        source: "manager",
        notification_sent: false,
      })
    );
  }

  // ── CREATE (new Shift + optional ShiftAssignment) ────────────────────────────

  const create = useCallback(async ({
    formData,          // { start_time, end_time, break_minutes, notes, color, position_id, date, employee_id, hourly_rate }
    venueId,
    departmentId,
  }) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setLastError(null);
    setPanelState("saving");

    try {
      // 1. Resolve SchedulePeriod
      const { period, isLocked } = await getOrCreatePeriod(venueId, formData.date);
      if (isLocked) throw new Error("Schedule period is locked. No edits allowed.");
      if (!period) throw new Error("Could not create a schedule period for this week.");

      // 2. Create Shift demand slot
      const shiftPayload = {
        schedule_period_id: period.id,
        department_id:      departmentId,
        position_id:        formData.position_id || null,
        date:               formData.date,
        start_time:         formData.start_time,
        end_time:           formData.end_time,
        break_minutes:      Number(formData.break_minutes) || 30,
        notes:              formData.notes || null,
        color:              formData.color || null,
        status:             formData.employee_id ? "filled" : "open",
      };
      const newShift = await withRetry(() => base44.entities.Shift.create(shiftPayload));

      // 3. Create ShiftAssignment if employee provided
      let newAssignment = null;
      if (formData.employee_id) {
        newAssignment = await upsertAssignment({
          shiftId:     newShift.id,
          employeeId:  formData.employee_id,
          hourlyRate:  formData.hourly_rate,
          assignmentId: null,
          assignedBy:  actor?.id,
        });
      }

      // 4. Audit log
      await logShiftAction({
        action:     "create",
        entityType: "Shift",
        entityId:   newShift.id,
        actor,
        previous:   {},
        next:       shiftPayload,
        description: `Created shift: ${formData.start_time}–${formData.end_time} on ${formData.date}`,
        metadata:   { schedule_period_id: period.id, assignment_id: newAssignment?.id },
      });

      setPanelState("saved");
      onSaved?.({ shiftId: newShift.id, shift: newShift, assignment: newAssignment, created: true });
      setTimeout(() => setPanelState("clean"), 1500);
      return { shift: newShift, assignment: newAssignment };
    } catch (err) {
      const msg = err?.message ?? "Create failed";
      setLastError(msg);
      setPanelState("error");
      console.error("[useShiftWritePath] create failed:", err);
    } finally {
      isSavingRef.current = false;
    }
  }, [actor, onSaved]);

  // ── SAVE / UPDATE (existing Shift, diff-only) ────────────────────────────────

  const save = useCallback(async ({
    original,       // original form values at panel open
    current,        // current form values
    shiftId,
    assignmentId,
    venueId,
    shiftSnapshot,  // full Shift entity record (for audit previous values)
    assignmentSnapshot,
  }) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setLastError(null);
    setPanelState("saving");

    try {
      // 1. Check period is not locked
      const dateStr = current.date || shiftSnapshot?.date;
      const { period, isLocked } = await getOrCreatePeriod(venueId, dateStr);
      if (isLocked) throw new Error("Schedule period is locked. No edits allowed.");

      // 2. Compute diff
      const changed = diffFields(original, current);
      if (Object.keys(changed).length === 0) {
        setPanelState("saved");
        setTimeout(() => setPanelState("clean"), 1200);
        isSavingRef.current = false;
        return;
      }

      // 3. Write Shift fields
      await writeShiftFields(shiftId, changed);

      // 4. Upsert assignment if employee or rate changed
      const assignmentChanged =
        "employee_id" in changed ||
        "hourly_rate" in changed ||
        "employee_name" in changed;

      if (assignmentChanged) {
        await upsertAssignment({
          shiftId,
          employeeId:   current.employee_id || null,
          hourlyRate:   current.hourly_rate,
          assignmentId: assignmentId ?? null,
          assignedBy:   actor?.id,
        });
      }

      // 5. Audit log
      await logShiftAction({
        action:     "update",
        entityType: "Shift",
        entityId:   shiftId,
        actor,
        previous:   shiftSnapshot ?? original,
        next:       current,
        description: `Updated shift on ${dateStr}`,
        metadata:   { changed_fields: Object.keys(changed), schedule_period_id: period?.id },
      });

      setPanelState("saved");
      onSaved?.({ shiftId, changed });
      setTimeout(() => setPanelState("clean"), 1500);
    } catch (err) {
      const msg = err?.message ?? "Save failed";
      setLastError(msg);
      setPanelState("error");
      console.error("[useShiftWritePath] save failed:", err);
    } finally {
      isSavingRef.current = false;
    }
  }, [actor, onSaved]);

  // ── DELETE with 5-second undo ────────────────────────────────────────────────

  const deleteShift = useCallback(({ shiftId, assignmentId, shiftSnapshot, assignmentSnapshot, venueId }) => {
    // Capture for undo
    deletedSnapshotRef.current = { shiftId, assignmentId, shiftSnapshot, assignmentSnapshot, venueId };
    setPanelState("deleted");

    let secondsLeft = Math.ceil(UNDO_WINDOW_MS / 1000);
    setUndoCountdown(secondsLeft);

    undoIntervalRef.current = setInterval(() => {
      secondsLeft -= 1;
      setUndoCountdown(Math.max(0, secondsLeft));
    }, 1000);

    undoTimerRef.current = setTimeout(async () => {
      clearInterval(undoIntervalRef.current);
      try {
        // Check period not locked
        if (venueId && shiftSnapshot?.date) {
          const { isLocked } = await getOrCreatePeriod(venueId, shiftSnapshot.date);
          if (isLocked) {
            setLastError("Schedule period is locked — cannot delete.");
            setPanelState("error");
            return;
          }
        }

        if (assignmentId) {
          await withRetry(() => base44.entities.ShiftAssignment.delete(assignmentId));
        }
        await withRetry(() => base44.entities.Shift.delete(shiftId));

        // Audit log
        await logShiftAction({
          action:     "delete",
          entityType: "Shift",
          entityId:   shiftId,
          actor,
          previous:   shiftSnapshot ?? {},
          next:       {},
          description: `Deleted shift on ${shiftSnapshot?.date ?? "unknown date"}`,
          metadata:   { assignment_id: assignmentId },
        });

        deletedSnapshotRef.current = null;
        onDeleted?.({ shiftId });
      } catch (err) {
        console.error("[useShiftWritePath] delete failed:", err);
        setLastError(err?.message ?? "Delete failed");
        setPanelState("error");
      }
    }, UNDO_WINDOW_MS);
  }, [actor, onDeleted]);

  const undoDelete = useCallback(() => {
    clearTimeout(undoTimerRef.current);
    clearInterval(undoIntervalRef.current);
    deletedSnapshotRef.current = null;
    setUndoCountdown(0);
    setPanelState("clean");
  }, []);

  // ── DUPLICATE ────────────────────────────────────────────────────────────────

  const duplicate = useCallback(async ({
    shiftSnapshot,
    assignmentSnapshot,
    targetDate,
    venueId,
    departmentId,
  }) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setLastError(null);
    setPanelState("saving");

    try {
      const date = targetDate || shiftSnapshot?.date;
      const { period, isLocked } = await getOrCreatePeriod(venueId, date);
      if (isLocked) throw new Error("Target schedule period is locked.");

      const { id: _id, created_date: _c, updated_date: _u, schedule_period_id: _sp, ...shiftBase } = shiftSnapshot ?? {};

      const newShift = await withRetry(() =>
        base44.entities.Shift.create({
          ...shiftBase,
          date,
          schedule_period_id: period?.id,
          status: "open",
        })
      );

      // Duplicate assignment if one existed
      let newAssignment = null;
      if (assignmentSnapshot?.employee_id) {
        newAssignment = await withRetry(() =>
          base44.entities.ShiftAssignment.create({
            shift_id:          newShift.id,
            employee_id:       assignmentSnapshot.employee_id,
            hourly_rate:       assignmentSnapshot.hourly_rate ?? null,
            assignment_status: "assigned",
            assigned_at:       new Date().toISOString(),
            assigned_by:       actor?.id ?? null,
            source:            "manager",
            notification_sent: false,
          })
        );
      }

      await logShiftAction({
        action:     "create",
        entityType: "Shift",
        entityId:   newShift.id,
        actor,
        previous:   {},
        next:       newShift,
        description: `Duplicated shift to ${date}`,
        metadata:   { duplicated_from: shiftSnapshot?.id, schedule_period_id: period?.id },
      });

      setPanelState("saved");
      onSaved?.({ shiftId: newShift.id, shift: newShift, assignment: newAssignment, duplicated: true });
      setTimeout(() => setPanelState("clean"), 1500);
      return { shift: newShift, assignment: newAssignment };
    } catch (err) {
      const msg = err?.message ?? "Duplicate failed";
      setLastError(msg);
      setPanelState("error");
      console.error("[useShiftWritePath] duplicate failed:", err);
    } finally {
      isSavingRef.current = false;
    }
  }, [actor, onSaved]);

  // ── State transition helpers ─────────────────────────────────────────────────

  const markEditing = useCallback(() => {
    setPanelState(s => (s === "clean" || s === "saved") ? "editing" : s);
  }, []);

  const markBlocked  = useCallback(() => setPanelState("blocked"), []);
  const markReady    = useCallback(() => setPanelState("ready"), []);
  const markValidating = useCallback(() => setPanelState("validating"), []);

  const retry = useCallback(() => {
    setLastError(null);
    setPanelState("clean");
  }, []);

  // Cleanup on unmount
  useEffect(() => () => {
    clearTimeout(undoTimerRef.current);
    clearInterval(undoIntervalRef.current);
  }, []);

  return {
    panelState,
    lastError,
    undoCountdown,
    // Operations
    create,
    save,
    deleteShift,
    undoDelete,
    duplicate,
    // State transitions
    markEditing,
    markBlocked,
    markReady,
    markValidating,
    retry,
  };
}