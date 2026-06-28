/**
 * THE PASS — Shift Keyboard & Touch Gesture Handler
 * ─────────────────────────────────────────────────────────────────────────────
 * useShiftKeyboardGestures({ shifts, selectedIds, onSelect, onCopy, onDelete, onNavigate })
 *
 * Implements:
 *   Keyboard shortcuts:
 *     Escape         — deselect all
 *     Delete / Backspace — delete selected
 *     Cmd/Ctrl+A     — select all visible
 *     Cmd/Ctrl+C     — copy selected
 *     Cmd/Ctrl+D     — duplicate selected (copy to next day)
 *     Arrow keys     — navigate to next/prev shift in list
 *     Enter / Space  — open selected shift detail
 *
 *   Multi-select:
 *     Click          — select single
 *     Cmd+Click      — add/remove from selection
 *     Shift+Click    — range select
 *
 *   Touch gestures (mobile):
 *     Long press     — enter selection mode + select
 *     Swipe right    — next day
 *     Swipe left     — prev day
 *
 * Returns:
 *   { getShiftProps }  — spread onto each shift card element
 *   { isSelected }     — (shiftId: string) => boolean
 *   { selectedCount }  — number of selected shifts
 *   { selectionMode }  — boolean (true when any shift selected)
 *   { clearSelection } — () => void
 *
 * PRODUCTION SAFETY
 * ─────────────────
 * - Pure UI logic. No entity reads or writes.
 * - Fully removable: delete import and spread, zero side effects.
 */

import { useState, useCallback, useRef, useEffect } from "react";

const LONG_PRESS_MS = 500;

export function useShiftKeyboardGestures({
  shifts = [],
  onSelect,       // (shift) => void — open detail panel
  onDelete,       // (shiftIds: string[]) => void
  onCopy,         // (shiftIds: string[]) => void
  onNavigateDay,  // ("prev" | "next") => void
}) {
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [lastSelectedId, setLastSelectedId] = useState(null);
  const selectionMode = selectedIds.size > 0;

  // ── Multi-select logic ────────────────────────────────────────────────────

  const isSelected = useCallback((id) => selectedIds.has(id), [selectedIds]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setLastSelectedId(null);
  }, []);

  function toggleSelect(id) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setLastSelectedId(id);
  }

  function rangeSelect(toId) {
    if (!lastSelectedId) { toggleSelect(toId); return; }
    const ids = shifts.map(s => s.id ?? s._raw_id);
    const fromIdx = ids.indexOf(lastSelectedId);
    const toIdx = ids.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) { toggleSelect(toId); return; }
    const [lo, hi] = fromIdx < toIdx ? [fromIdx, toIdx] : [toIdx, fromIdx];
    const range = ids.slice(lo, hi + 1);
    setSelectedIds(prev => new Set([...prev, ...range]));
    setLastSelectedId(toId);
  }

  // ── getShiftProps — spread onto each shift card ───────────────────────────

  const getShiftProps = useCallback((shift) => {
    const id = shift.id ?? shift._raw_id;

    // Long-press for mobile selection mode
    let pressTimer = null;
    let didLongPress = false;

    return {
      tabIndex: 0,
      "data-shift-id": id,

      onClick: (e) => {
        if (selectionMode || e.metaKey || e.ctrlKey) {
          e.preventDefault();
          toggleSelect(id);
        } else if (e.shiftKey && lastSelectedId) {
          e.preventDefault();
          rangeSelect(id);
        } else {
          onSelect?.(shift);
        }
      },

      onPointerDown: () => {
        didLongPress = false;
        pressTimer = setTimeout(() => {
          didLongPress = true;
          toggleSelect(id);
          // Haptic feedback if available
          if (navigator.vibrate) navigator.vibrate(40);
        }, LONG_PRESS_MS);
      },

      onPointerUp: () => clearTimeout(pressTimer),
      onPointerLeave: () => clearTimeout(pressTimer),

      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (selectionMode) toggleSelect(id);
          else onSelect?.(shift);
        }
      },

      style: {
        outline: isSelected(id) ? "2px solid #00E5FF" : "none",
        outlineOffset: 2,
      },
    };
  }, [selectionMode, selectedIds, lastSelectedId, onSelect, isSelected]);

  // ── Global keyboard shortcuts ─────────────────────────────────────────────

  useEffect(() => {
    function onKey(e) {
      // Don't intercept when typing in inputs
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target?.tagName)) return;

      if (e.key === "Escape") {
        clearSelection();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === "a") {
        e.preventDefault();
        setSelectedIds(new Set(shifts.map(s => s.id ?? s._raw_id)));
        return;
      }

      if ((e.metaKey || e.ctrlKey) && (e.key === "c" || e.key === "d")) {
        e.preventDefault();
        if (selectedIds.size > 0) {
          onCopy?.([...selectedIds]);
        }
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && selectionMode) {
        e.preventDefault();
        onDelete?.([...selectedIds]);
        clearSelection();
        return;
      }

      if (e.key === "ArrowLeft" && !e.metaKey) {
        e.preventDefault();
        onNavigateDay?.("prev");
        return;
      }

      if (e.key === "ArrowRight" && !e.metaKey) {
        e.preventDefault();
        onNavigateDay?.("next");
        return;
      }

      // Arrow up/down — navigate between shifts in the list
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const els = [...document.querySelectorAll("[data-shift-id]")];
        const focused = document.activeElement;
        const idx = els.indexOf(focused);
        const next = e.key === "ArrowDown"
          ? els[Math.min(idx + 1, els.length - 1)]
          : els[Math.max(idx - 1, 0)];
        next?.focus();
        return;
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shifts, selectedIds, selectionMode, clearSelection, onDelete, onCopy, onNavigateDay]);

  // ── Swipe gesture on content area ─────────────────────────────────────────

  const swipeTouchStart = useRef(null);

  const getSwipeProps = useCallback((containerEl) => ({
    onTouchStart: (e) => {
      swipeTouchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e) => {
      if (!swipeTouchStart.current) return;
      const dx = e.changedTouches[0].clientX - swipeTouchStart.current.x;
      const dy = Math.abs(e.changedTouches[0].clientY - swipeTouchStart.current.y);
      swipeTouchStart.current = null;
      if (Math.abs(dx) > 60 && dy < 40) {
        onNavigateDay?.(dx < 0 ? "next" : "prev");
      }
    },
  }), [onNavigateDay]);

  return {
    getShiftProps,
    getSwipeProps,
    isSelected,
    selectedIds,
    selectedCount: selectedIds.size,
    selectionMode,
    clearSelection,
  };
}