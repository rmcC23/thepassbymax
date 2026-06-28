/**
 * THE PASS — Shift Auto-Save Hook
 * ─────────────────────────────────────────────────────────────────────────────
 * useShiftAutoSave({ onSave, debounceMs })
 *
 * Provides debounced auto-save with:
 *   - Optimistic state updates (UI updates instantly)
 *   - Offline queue (changes queued when navigator.onLine is false)
 *   - Retry with exponential backoff (up to 3 attempts)
 *   - Conflict handling (server returns 409 → surface to caller)
 *   - Full rollback (revert optimistic state on unrecoverable failure)
 *
 * USAGE
 * ─────
 * const { saveShift, saveStatus, pendingCount, flushQueue } = useShiftAutoSave({
 *   onSave: async (shiftId, data) => base44.entities.ScheduleShift.update(shiftId, data),
 *   debounceMs: 800,
 * });
 *
 * // Trigger auto-save after any field change:
 * saveShift(shift.id, updatedFields);
 *
 * SAVE STATUS
 * ───────────
 * "idle"    — no pending saves
 * "pending" — debounce timer active
 * "saving"  — network request in flight
 * "saved"   — last save succeeded
 * "error"   — last save failed after all retries
 * "offline" — queued, waiting for connection
 *
 * PRODUCTION SAFETY
 * ─────────────────
 * - Only writes to the entity passed via onSave — no hardcoded entity calls.
 * - Rollback data is kept in state; caller receives it via onRollback callback.
 * - All queued operations are flushed on reconnect automatically.
 */

import { useState, useRef, useCallback, useEffect } from "react";

const MAX_RETRIES = 3;
const RETRY_BASE_MS = 1000; // doubles each attempt: 1s, 2s, 4s

// ── Offline queue (module-level, survives component re-renders) ───────────────
// Keyed by shiftId — only the latest change per shift is queued
const offlineQueue = new Map();

export function useShiftAutoSave({ onSave, onRollback, debounceMs = 800 }) {
  const [saveStatus, setSaveStatus] = useState("idle");
  const [pendingCount, setPendingCount] = useState(0);

  // Track optimistic state snapshots for rollback
  // { [shiftId]: { optimistic: data, original: data } }
  const optimisticRef = useRef({});

  // Debounce timers per shift
  const timers = useRef({});

  // In-flight request tracker
  const inFlight = useRef(new Set());

  // ── Queue management ────────────────────────────────────────────────────────

  function enqueueOffline(shiftId, data) {
    offlineQueue.set(shiftId, data);
    setPendingCount(offlineQueue.size);
    setSaveStatus("offline");
  }

  async function flushQueue() {
    if (offlineQueue.size === 0) return;
    setSaveStatus("saving");
    const entries = [...offlineQueue.entries()];
    offlineQueue.clear();
    setPendingCount(0);

    for (const [shiftId, data] of entries) {
      await attemptSave(shiftId, data, 0);
    }
  }

  // ── Retry logic ─────────────────────────────────────────────────────────────

  async function attemptSave(shiftId, data, attempt) {
    inFlight.current.add(shiftId);
    setSaveStatus("saving");

    try {
      await onSave(shiftId, data);
      // Success — clear optimistic snapshot
      delete optimisticRef.current[shiftId];
      inFlight.current.delete(shiftId);

      if (inFlight.current.size === 0 && offlineQueue.size === 0) {
        setSaveStatus("saved");
        // Reset to idle after brief "saved" indicator
        setTimeout(() => setSaveStatus("idle"), 1500);
      }
    } catch (err) {
      inFlight.current.delete(shiftId);

      const isConflict = err?.status === 409 || err?.message?.includes("conflict");
      const shouldRetry = !isConflict && attempt < MAX_RETRIES - 1;

      if (shouldRetry) {
        const delay = RETRY_BASE_MS * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delay));
        return attemptSave(shiftId, data, attempt + 1);
      }

      // Unrecoverable — rollback optimistic state
      setSaveStatus("error");
      const snapshot = optimisticRef.current[shiftId];
      if (snapshot && onRollback) {
        onRollback(shiftId, snapshot.original, {
          isConflict,
          error: err?.message ?? "Save failed",
        });
      }
      delete optimisticRef.current[shiftId];
    }
  }

  // ── Main save function ──────────────────────────────────────────────────────

  /**
   * Schedule an auto-save for a shift.
   * @param {string} shiftId
   * @param {object} data          — fields to update
   * @param {object} [originalData] — pre-change snapshot for rollback (provide on first edit)
   */
  const saveShift = useCallback((shiftId, data, originalData = null) => {
    // Store original for rollback if not already stored
    if (originalData && !optimisticRef.current[shiftId]) {
      optimisticRef.current[shiftId] = { original: originalData, optimistic: data };
    }

    // Cancel any existing debounce for this shift
    if (timers.current[shiftId]) {
      clearTimeout(timers.current[shiftId]);
    }

    setSaveStatus("pending");

    timers.current[shiftId] = setTimeout(async () => {
      delete timers.current[shiftId];

      if (!navigator.onLine) {
        enqueueOffline(shiftId, data);
        return;
      }

      await attemptSave(shiftId, data, 0);
    }, debounceMs);
  }, [onSave, debounceMs]);

  /**
   * Force-flush all pending debounced saves immediately (e.g. on panel close).
   */
  const flushPending = useCallback(() => {
    Object.entries(timers.current).forEach(([shiftId, timer]) => {
      clearTimeout(timer);
      delete timers.current[shiftId];
      const snapshot = optimisticRef.current[shiftId];
      if (snapshot && navigator.onLine) {
        attemptSave(shiftId, snapshot.optimistic, 0);
      } else if (snapshot) {
        enqueueOffline(shiftId, snapshot.optimistic);
      }
    });
  }, []);

  // ── Online/offline listeners ────────────────────────────────────────────────

  useEffect(() => {
    const handleOnline = () => {
      if (offlineQueue.size > 0) flushQueue();
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, []);

  // ── Cleanup on unmount ──────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      Object.values(timers.current).forEach(clearTimeout);
    };
  }, []);

  return {
    saveShift,
    flushPending,
    flushQueue,
    saveStatus,
    pendingCount,
  };
}