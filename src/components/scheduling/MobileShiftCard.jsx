/**
 * MobileShiftCard — Touch-first shift card
 * Tap = View details
 * Long Press = Action menu
 * Swipe Left = Edit / Duplicate
 * Swipe Right = Delete
 */
import { useState, useRef, useCallback } from "react";
import { Pencil, Trash2, Copy, Eye, X, Check, Clock, DollarSign } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const ROLE_COLORS = {
  server:    { bg: "rgba(56,189,248,0.25)",  border: "rgba(56,189,248,0.7)",  text: "#7DD3FC" },
  bartender: { bg: "rgba(167,139,250,0.25)", border: "rgba(167,139,250,0.7)", text: "#C4B5FD" },
  host:      { bg: "rgba(74,222,128,0.25)",  border: "rgba(74,222,128,0.7)",  text: "#86EFAC" },
  cook:      { bg: "rgba(251,146,60,0.25)",  border: "rgba(251,146,60,0.7)",  text: "#FCA5A5" },
  manager:   { bg: "rgba(250,204,21,0.25)",  border: "rgba(250,204,21,0.7)",  text: "#FDE68A" },
  default:   { bg: "rgba(100,116,139,0.2)",  border: "rgba(100,116,139,0.5)", text: "#94A3B8" },
};

function roleColor(role) {
  const key = (role || "").toLowerCase().split(" ")[0];
  return ROLE_COLORS[key] || ROLE_COLORS.default;
}

function hoursFromTimes(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

function fmtTime(t) { return t?.slice(0, 5) || ""; }

/* ─── Shift Detail Sheet ─────────────────────────────────────────── */
function ShiftDetailSheet({ shift, onClose, onEdit, onDuplicate, onDelete, isManager }) {
  const rc = roleColor(shift.role);
  const hrs = hoursFromTimes(shift.start_time, shift.end_time);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl overflow-hidden"
        style={{ background: "#070F24", border: "1px solid rgba(0,229,255,0.15)" }}>

        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(148,185,230,0.3)" }} />
        </div>

        {/* Shift info */}
        <div className="px-5 py-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-3 h-10 rounded-full shrink-0" style={{ background: rc.text }} />
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 18, fontWeight: 800, color: "#E2F0FF", ...F }}>{shift.employee_name || "Open Shift"}</p>
              {shift.role && <p style={{ fontSize: 13, color: rc.text, ...F }}>{shift.role}</p>}
            </div>
            <button onClick={onClose} className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width: 16, height: 16, color: "rgba(148,185,230,0.5)" }} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="rounded-xl p-3 text-center" style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.12)" }}>
              <p style={{ fontSize: 14, fontWeight: 800, color: "#00E5FF", ...F }}>{fmtTime(shift.start_time)}</p>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", ...F }}>Start</p>
            </div>
            <div className="rounded-xl p-3 text-center" style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.12)" }}>
              <p style={{ fontSize: 14, fontWeight: 800, color: "#00E5FF", ...F }}>{fmtTime(shift.end_time)}</p>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", ...F }}>End</p>
            </div>
            <div className="rounded-xl p-3 text-center" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.15)" }}>
              <p style={{ fontSize: 14, fontWeight: 800, color: "#4ADE80", ...F }}>{hrs.toFixed(1)}h</p>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", ...F }}>Hours</p>
            </div>
          </div>

          {shift.hourly_rate > 0 && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl mb-4"
              style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.12)" }}>
              <DollarSign style={{ width: 14, height: 14, color: "#4ADE80" }} />
              <span style={{ fontSize: 13, color: "#4ADE80", fontWeight: 700, ...F }}>
                ${shift.hourly_rate}/hr · ${(hrs * shift.hourly_rate).toFixed(0)} est.
              </span>
            </div>
          )}

          {shift.notes && (
            <div className="px-3 py-2.5 rounded-xl mb-4"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.65)", ...F }}>{shift.notes}</p>
            </div>
          )}

          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ background: shift.status === "published" ? "#4ADE80" : shift.status === "confirmed" ? "#00E5FF" : "#FACC15" }} />
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>
              {shift.status || "draft"}
            </span>
          </div>
        </div>

        {/* Actions */}
        {isManager && (
          <div className="px-5 pb-6 pt-2 grid grid-cols-3 gap-3"
            style={{ borderTop: "1px solid rgba(0,229,255,0.08)" }}>
            <button onClick={() => { onEdit(shift); onClose(); }}
              className="flex flex-col items-center gap-1.5 py-3.5 rounded-2xl transition-all active:scale-95"
              style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.2)" }}>
              <Pencil style={{ width: 20, height: 20, color: "#00E5FF" }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: "#00E5FF", ...F }}>Edit</span>
            </button>
            <button onClick={() => { onDuplicate(shift); onClose(); }}
              className="flex flex-col items-center gap-1.5 py-3.5 rounded-2xl transition-all active:scale-95"
              style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.2)" }}>
              <Copy style={{ width: 20, height: 20, color: "#C4B5FD" }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: "#C4B5FD", ...F }}>Duplicate</span>
            </button>
            <button onClick={() => { if (window.confirm("Delete this shift?")) { onDelete(shift.id); onClose(); } }}
              className="flex flex-col items-center gap-1.5 py-3.5 rounded-2xl transition-all active:scale-95"
              style={{ background: "rgba(255,77,122,0.08)", border: "1px solid rgba(255,77,122,0.2)" }}>
              <Trash2 style={{ width: 20, height: 20, color: "#FF4D7A" }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: "#FF4D7A", ...F }}>Delete</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Main MobileShiftCard ───────────────────────────────────────── */
export default function MobileShiftCard({
  shift, isDragging, isManager,
  onEdit, onDelete, onDuplicate,
  selected, onToggleSelect
}) {
  const rc = roleColor(shift.role);
  const hrs = hoursFromTimes(shift.start_time, shift.end_time);

  const [showDetail, setShowDetail] = useState(false);
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const [swipeAction, setSwipeAction] = useState(null); // "left"|"right"|null

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const longPressTimer = useRef(null);
  const didLongPress = useRef(false);
  const didSwipe = useRef(false);

  const LONG_PRESS_MS = 500;
  const SWIPE_THRESHOLD = 60;
  const SWIPE_MAX = 120;

  // ── Touch handlers ──────────────────────────────────────────────
  const onTouchStart = useCallback((e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    didLongPress.current = false;
    didSwipe.current = false;
    setSwipeAction(null);

    if (!isManager) return;
    longPressTimer.current = setTimeout(() => {
      didLongPress.current = true;
      setShowDetail(true);
      // haptic feedback if supported
      if (navigator.vibrate) navigator.vibrate(40);
    }, LONG_PRESS_MS);
  }, [isManager]);

  const onTouchMove = useCallback((e) => {
    if (!touchStartX.current) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;

    // Cancel long press if significant movement
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      clearTimeout(longPressTimer.current);
    }

    // Only process horizontal swipe if clearly horizontal
    if (Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > 10) {
      didSwipe.current = true;
      setSwiping(true);
      const clampedX = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, dx));
      setSwipeX(clampedX);

      if (clampedX < -SWIPE_THRESHOLD) setSwipeAction("left");
      else if (clampedX > SWIPE_THRESHOLD) setSwipeAction("right");
      else setSwipeAction(null);

      // Prevent page scroll during swipe
      e.preventDefault();
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    clearTimeout(longPressTimer.current);

    if (didSwipe.current && isManager) {
      if (swipeAction === "left") {
        // Swipe left = Edit
        onEdit?.(shift);
      } else if (swipeAction === "right") {
        // Swipe right = Duplicate
        onDuplicate?.(shift);
      }
    }

    // Reset swipe state
    setSwipeX(0);
    setSwiping(false);
    setSwipeAction(null);
    didSwipe.current = false;
  }, [swipeAction, shift, onEdit, onDuplicate, isManager]);

  const handleTap = useCallback((e) => {
    e.stopPropagation();
    if (didLongPress.current || didSwipe.current) return;
    // On mobile: tap opens detail. On desktop: toggle select (manager) or view.
    const isMobile = window.matchMedia("(pointer: coarse)").matches;
    if (isMobile) {
      setShowDetail(true);
    } else if (isManager) {
      onToggleSelect?.();
    }
  }, [isManager, onToggleSelect]);

  // ── Swipe reveal backgrounds ────────────────────────────────────
  const showLeftReveal = swipeX < -20;
  const showRightReveal = swipeX > 20;

  return (
    <>
      <div className="relative mb-1.5 rounded-xl overflow-hidden select-none"
        style={{ touchAction: "pan-y" }}>

        {/* Swipe-left reveal: Edit */}
        {showLeftReveal && (
          <div className="absolute inset-0 rounded-xl flex items-center justify-end pr-4"
            style={{
              background: swipeAction === "left" ? "rgba(0,229,255,0.25)" : "rgba(0,229,255,0.1)",
              border: "1px solid rgba(0,229,255,0.3)",
              transition: "background 0.1s",
            }}>
            <div className="flex flex-col items-center gap-1">
              <Pencil style={{ width: 18, height: 18, color: "#00E5FF" }} />
              <span style={{ fontSize: 10, color: "#00E5FF", fontWeight: 700, ...F }}>Edit</span>
            </div>
          </div>
        )}

        {/* Swipe-right reveal: Duplicate */}
        {showRightReveal && (
          <div className="absolute inset-0 rounded-xl flex items-center justify-start pl-4"
            style={{
              background: swipeAction === "right" ? "rgba(167,139,250,0.25)" : "rgba(167,139,250,0.1)",
              border: "1px solid rgba(167,139,250,0.3)",
              transition: "background 0.1s",
            }}>
            <div className="flex flex-col items-center gap-1">
              <Copy style={{ width: 18, height: 18, color: "#C4B5FD" }} />
              <span style={{ fontSize: 10, color: "#C4B5FD", fontWeight: 700, ...F }}>Copy</span>
            </div>
          </div>
        )}

        {/* Main card */}
        <div
          className="relative rounded-xl cursor-pointer"
          style={{
            background: selected ? `${rc.text}22` : rc.bg,
            border: `1px solid ${selected ? rc.text : rc.border}`,
            boxShadow: isDragging
              ? `0 8px 24px rgba(0,0,0,0.5), 0 0 0 2px ${rc.text}`
              : selected ? `0 0 0 2px ${rc.text}60` : "none",
            transform: `translateX(${swipeX}px) ${isDragging ? "scale(1.04) rotate(1deg)" : ""}`,
            transition: swiping ? "none" : "transform 0.25s cubic-bezier(0.25,0.46,0.45,0.94)",
            opacity: isDragging ? 0.9 : 1,
            // Ensure minimum 44px touch target height
            minHeight: 52,
            padding: "8px 10px",
          }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onClick={handleTap}>

          {/* Selection indicator (desktop) */}
          {isManager && selected && (
            <div className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full flex items-center justify-center z-10"
              style={{ background: rc.text, border: "2px solid #050B1E" }}>
              <Check style={{ width: 10, height: 10, color: "#050B1E" }} />
            </div>
          )}

          <div className="flex items-center justify-between gap-1">
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 11, fontWeight: 700, color: "#E2F0FF", lineHeight: 1.3, ...F }}>
                {fmtTime(shift.start_time)}–{fmtTime(shift.end_time)}
              </p>
              {shift.role && (
                <p style={{ fontSize: 10, color: rc.text, lineHeight: 1.2, ...F }} className="truncate">{shift.role}</p>
              )}
              <p style={{ fontSize: 9, color: "rgba(148,185,230,0.5)", ...F }}>
                {hrs.toFixed(1)}h{shift.hourly_rate ? ` · $${(hrs * shift.hourly_rate).toFixed(0)}` : ""}
              </p>
            </div>

            {/* Desktop-only hover actions (hidden on touch) */}
            {isManager && (
              <div className="hidden md:flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => { e.stopPropagation(); onDuplicate?.(shift); }}
                  className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/40 transition-colors"
                  title="Duplicate">
                  <Copy style={{ width: 10, height: 10, color: "#94A3B8" }} />
                </button>
                <button
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => { e.stopPropagation(); onEdit?.(shift); }}
                  className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/40 transition-colors"
                  title="Edit">
                  <Pencil style={{ width: 10, height: 10, color: "#94A3B8" }} />
                </button>
                <button
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => { e.stopPropagation(); if (window.confirm("Delete this shift?")) onDelete?.(shift.id); }}
                  className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/40 transition-colors"
                  title="Delete">
                  <Trash2 style={{ width: 10, height: 10, color: "#FF4D7A" }} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detail bottom sheet */}
      {showDetail && (
        <ShiftDetailSheet
          shift={shift}
          onClose={() => setShowDetail(false)}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          isManager={isManager}
        />
      )}
    </>
  );
}