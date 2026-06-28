import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import {
  Clock, LogIn, LogOut, Loader2, CheckCircle, XCircle,
  Wifi, WifiOff, Gamepad2, Zap, Flame, GripVertical
} from "lucide-react";

// ── Inline Clock-In/Out widget ─────────────────────────────────
function ClockInTile({ user }) {
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [clientIp, setClientIp] = useState(null);
  const [venue, setVenue] = useState(null);
  const [todaySchedule, setTodaySchedule] = useState(null);
  const [activeEntry, setActiveEntry] = useState(null);
  const [status, setStatus] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [now, setNow] = useState(new Date());
  const todayStr = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(init, 800);
    return () => clearTimeout(timer);
  }, [user?.id]);

  async function init() {
    setLoading(true);
    if (!user) { setLoading(false); return; }
    const [ipRes, venues, schedules, entries] = await Promise.all([
      base44.functions.invoke("getClientIp", {}).catch(() => ({ data: { ip: "unknown" } })),
      base44.entities.Venue.filter({ is_active: true }),
      base44.entities.Schedule.filter({ date: todayStr, employee_name: user.full_name }),
      base44.entities.TimeEntry.filter({ date: todayStr, employee_id: user.id }),
    ]);
    setClientIp(ipRes.data?.ip || "unknown");
    const v = venues.find(v => v.allowed_wifi_ip) || venues[0] || null;
    setVenue(v);
    setTodaySchedule(schedules.filter(s => !s.is_archived)[0] || null);
    setActiveEntry(entries.find(e => e.clock_in && !e.clock_out) || null);
    setLoading(false);
  }

  const isOnWifi = venue?.allowed_wifi_ip ? clientIp === venue.allowed_wifi_ip : true;
  const isScheduled = !!todaySchedule;

  async function handleClockIn() {
    if (!isOnWifi) { setStatus("error"); setStatusMsg("Must be on business WiFi."); return; }
    if (!isScheduled) { setStatus("error"); setStatusMsg("Not scheduled today."); return; }
    setChecking(true);
    const timeStr = format(now, "HH:mm");
    const entry = await base44.entities.TimeEntry.create({
      employee_name: user?.full_name, employee_id: user?.id,
      role: todaySchedule.role || "", date: todayStr, clock_in: timeStr,
      schedule_id: todaySchedule.id, clock_in_ip: clientIp,
      hourly_rate: todaySchedule.hourly_rate || 0,
    });
    setActiveEntry(entry);
    setStatus("success");
    setStatusMsg(`Clocked in at ${timeStr}`);
    setChecking(false);
  }

  async function handleClockOut() {
    setChecking(true);
    const timeStr = format(now, "HH:mm");
    const [inH, inM] = activeEntry.clock_in.split(":").map(Number);
    const [outH, outM] = timeStr.split(":").map(Number);
    const hoursWorked = Math.round(((outH * 60 + outM) - (inH * 60 + inM)) / 60 * 100) / 100;
    await base44.entities.TimeEntry.update(activeEntry.id, {
      clock_out: timeStr, clock_out_ip: clientIp, hours_worked: hoursWorked,
    });
    setActiveEntry(null);
    setStatus("success");
    setStatusMsg(`Clocked out — ${hoursWorked}h worked`);
    setChecking(false);
  }

  return (
    <div className="rounded-2xl p-4 space-y-3" style={{
      background: "linear-gradient(135deg, rgba(0,229,255,0.1) 0%, rgba(56,189,248,0.06) 100%)",
      border: "1px solid rgba(0,229,255,0.2)"
    }}>
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4" style={{ color: "#00E5FF" }} />
        <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#00E5FF" }}>Clock In / Out</span>
      </div>
      {loading ? (
        <div className="flex justify-center py-3">
          <Loader2 className="w-5 h-5 animate-spin" style={{ color: "#00E5FF" }} />
        </div>
      ) : (
        <>
          <div className="text-center">
            <p className="font-mono text-3xl font-bold tabular-nums" style={{ color: "#E2F0FF" }}>
              {format(now, "hh:mm")}
              <span className="text-xl" style={{ color: "#00E5FF" }}>{format(now, ":ss")}</span>
              <span className="text-xs ml-1" style={{ color: "rgba(148,185,230,0.5)" }}>{format(now, "a")}</span>
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <span className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border ${isOnWifi ? "border-green-500/30 text-green-400" : "border-red-500/30 text-red-400"}`}
              style={{ background: isOnWifi ? "rgba(74,222,128,0.08)" : "rgba(255,77,122,0.08)" }}>
              {isOnWifi ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
              {isOnWifi ? "WiFi OK" : "No WiFi"}
            </span>
            {activeEntry && (
              <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border border-amber-500/30 text-amber-400"
                style={{ background: "rgba(251,191,36,0.08)" }}>
                <CheckCircle className="w-2.5 h-2.5" /> In since {activeEntry.clock_in}
              </span>
            )}
            {isScheduled && !activeEntry && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-cyan-500/30 text-cyan-400"
                style={{ background: "rgba(0,229,255,0.06)" }}>
                Shift: {todaySchedule.start_time}–{todaySchedule.end_time}
              </span>
            )}
          </div>
          {status && (
            <div className={`flex items-center gap-2 text-xs rounded-lg p-2 ${status === "success" ? "text-green-400" : "text-red-400"}`}
              style={{ background: status === "success" ? "rgba(74,222,128,0.08)" : "rgba(255,77,122,0.08)" }}>
              {status === "success" ? <CheckCircle className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
              {statusMsg}
            </div>
          )}
          {!activeEntry ? (
            <button onClick={handleClockIn} disabled={checking || !isScheduled || !isOnWifi}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #00E5FF, #38BDF8)", color: "#0a0f1e", boxShadow: "0 0 16px rgba(0,229,255,0.25)" }}>
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              Clock In
            </button>
          ) : (
            <button onClick={handleClockOut} disabled={checking}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #FF4D7A, #ef4444)", color: "#fff", boxShadow: "0 0 16px rgba(255,77,122,0.25)" }}>
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
              Clock Out
            </button>
          )}
          <Link to="/clock-in" className="block text-center text-[10px] hover:underline" style={{ color: "rgba(0,229,255,0.5)" }}>
            Open full page →
          </Link>
        </>
      )}
    </div>
  );
}

// ── Arcade tile ────────────────────────────────────────────────
function ArcadeTile({ user }) {
  const [xp, setXp] = useState(null);
  const [streak, setStreak] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    const timer = setTimeout(() => {
      base44.entities.ArcadeProfile.filter({ user_id: user.id })
        .then(r => { if (r[0]) { setXp(r[0].xp || 0); setStreak(r[0].streak || 0); } })
        .catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [user?.id]);

  return (
    <Link to="/max-arcade">
      <div className="rounded-2xl p-5 relative overflow-hidden transition-all hover:scale-[1.01] active:scale-[0.99]"
        style={{
          background: "linear-gradient(135deg, rgba(250,204,21,0.1) 0%, rgba(167,139,250,0.08) 100%)",
          border: "1px solid rgba(250,204,21,0.2)",
        }}>
        <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full blur-3xl opacity-20"
          style={{ background: "#FACC15" }} />
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(250,204,21,0.15)", border: "1px solid rgba(250,204,21,0.25)" }}>
              <Gamepad2 className="w-5 h-5" style={{ color: "#FACC15" }} />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#FACC15" }}>Max Arcade</span>
              <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>Daily challenges · Rewards</p>
            </div>
          </div>
          {streak > 0 && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full"
              style={{ background: "rgba(255,77,122,0.12)", border: "1px solid rgba(255,77,122,0.2)" }}>
              <Flame className="w-3 h-3" style={{ color: "#FF4D7A" }} />
              <span className="text-[10px] font-bold" style={{ color: "#FF4D7A" }}>{streak}d</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          {xp !== null && (
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4" style={{ color: "#FACC15" }} />
              <span className="text-lg font-bold" style={{ color: "#FACC15" }}>{xp.toLocaleString()}</span>
              <span className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>XP</span>
            </div>
          )}
          <span className="text-sm" style={{ color: "rgba(148,185,230,0.5)" }}>Play today's challenge →</span>
        </div>
      </div>
    </Link>
  );
}

// ── Draggable tile list — persisted to DB ─────────────────────
const DEFAULT_ORDER = ["clock", "arcade"];

export default function DraggableTiles({ user }) {
  const [order, setOrder] = useState(DEFAULT_ORDER);
  const [profileId, setProfileId] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  // ── Touch drag state ──
  const touchIdx = useRef(null);
  const touchOverIdx = useRef(null);
  const longPressTimer = useRef(null);
  const itemRefs = useRef([]);

  // Load order from DB on mount
  useEffect(() => {
    if (!user?.id) return;
    const timer = setTimeout(async () => {
      try {
        const profiles = await base44.entities.ArcadeProfile.filter({ user_id: user.id });
        if (profiles[0]) {
          setProfileId(profiles[0].id);
          const saved = profiles[0].tile_order;
          if (Array.isArray(saved) && saved.length > 0) {
            // Merge: keep saved order, add any new tiles not yet in saved
            const merged = [...saved, ...DEFAULT_ORDER.filter(id => !saved.includes(id))];
            setOrder(merged);
          }
        }
      } catch {}
    }, 1000);
    return () => clearTimeout(timer);
  }, [user?.id]);

  async function saveOrder(newOrder) {
    setOrder(newOrder);
    // Persist to localStorage immediately
    localStorage.setItem("emp_tile_order_v3", JSON.stringify(newOrder));
    // Persist to DB
    if (profileId) {
      base44.entities.ArcadeProfile.update(profileId, { tile_order: newOrder }).catch(() => {});
    } else if (user?.id) {
      // Profile might not exist yet — try to find and save
      base44.entities.ArcadeProfile.filter({ user_id: user.id }).then(profiles => {
        if (profiles[0]) {
          base44.entities.ArcadeProfile.update(profiles[0].id, { tile_order: newOrder }).catch(() => {});
          setProfileId(profiles[0].id);
        }
      }).catch(() => {});
    }
  }

  function moveItem(fromIdx, toIdx) {
    if (fromIdx === toIdx) return;
    const next = [...order];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    saveOrder(next);
  }

  // ── Desktop drag handlers ──
  function onDragStart(i) { setDragging(i); }
  function onDragOver(e, i) { e.preventDefault(); setDragOver(i); }
  function onDrop(i) {
    if (dragging !== null) moveItem(dragging, i);
    setDragging(null);
    setDragOver(null);
  }
  function onDragEnd() { setDragging(null); setDragOver(null); }

  // ── Touch handlers (long-press to activate, then drag) ──
  function onTouchStart(e, i) {
    longPressTimer.current = setTimeout(() => {
      // Vibrate if supported
      if (navigator.vibrate) navigator.vibrate(40);
      touchIdx.current = i;
      setDragging(i);
    }, 350);
  }

  function onTouchMove(e) {
    clearTimeout(longPressTimer.current);
    if (touchIdx.current === null) return;
    e.preventDefault();
    const y = e.touches[0].clientY;
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (y >= rect.top && y <= rect.bottom && i !== touchIdx.current) {
        touchOverIdx.current = i;
        setDragOver(i);
      }
    });
  }

  function onTouchEnd() {
    clearTimeout(longPressTimer.current);
    if (touchIdx.current !== null && touchOverIdx.current !== null) {
      moveItem(touchIdx.current, touchOverIdx.current);
    }
    touchIdx.current = null;
    touchOverIdx.current = null;
    setDragging(null);
    setDragOver(null);
  }

  function onTouchCancel() {
    clearTimeout(longPressTimer.current);
    touchIdx.current = null;
    touchOverIdx.current = null;
    setDragging(null);
    setDragOver(null);
  }

  // ── Simple up/down buttons for edit mode (most reliable on mobile) ──
  function moveUp(i) { if (i > 0) { moveItem(i, i - 1); } }
  function moveDown(i) { if (i < order.length - 1) { moveItem(i, i + 1); } }

  function renderTile(id) {
    if (id === "clock") return <ClockInTile user={user} />;
    if (id === "arcade") return <ArcadeTile user={user} />;
    return null;
  }

  return (
    <div className="space-y-3">
      {/* Header row */}
      <div className="flex items-center justify-between px-1">
        <p className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: "rgba(148,185,230,0.3)" }}>
          Quick Access
        </p>
        <button
          onClick={() => setEditMode(e => !e)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all"
          style={{
            background: editMode ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.04)",
            color: editMode ? "#00E5FF" : "rgba(148,185,230,0.4)",
            border: editMode ? "1px solid rgba(0,229,255,0.2)" : "1px solid rgba(56,189,248,0.08)",
          }}
        >
          <GripVertical className="w-3 h-3" />
          {editMode ? "Done" : "Reorder"}
        </button>
      </div>

      {order.map((id, i) => (
        <div
          key={id}
          ref={el => itemRefs.current[i] = el}
          draggable={editMode}
          onDragStart={() => editMode && onDragStart(i)}
          onDragOver={e => editMode && onDragOver(e, i)}
          onDrop={() => editMode && onDrop(i)}
          onDragEnd={onDragEnd}
          onTouchStart={e => editMode && onTouchStart(e, i)}
          onTouchMove={e => editMode && onTouchMove(e)}
          onTouchEnd={() => editMode && onTouchEnd()}
          onTouchCancel={() => editMode && onTouchCancel()}
          className="relative select-none"
          style={{
            opacity: dragging === i ? 0.45 : 1,
            transform: dragOver === i && dragging !== i ? "translateY(-4px) scale(1.01)" : "none",
            transition: "transform 0.15s, opacity 0.15s",
            touchAction: editMode ? "none" : "auto",
          }}
        >
          {/* Edit-mode overlay controls */}
          {editMode && (
            <div className="absolute left-0 top-0 bottom-0 z-20 flex flex-col items-center justify-center gap-1 pl-2 pr-1"
              style={{ background: "linear-gradient(90deg, rgba(0,229,255,0.08) 0%, transparent 100%)" }}>
              <button
                onClick={() => moveUp(i)}
                disabled={i === 0}
                className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-20 transition-all active:scale-90"
                style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.2)" }}
              >
                <span style={{ color: "#00E5FF", fontSize: 14, lineHeight: 1 }}>↑</span>
              </button>
              <button
                onClick={() => moveDown(i)}
                disabled={i === order.length - 1}
                className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-20 transition-all active:scale-90"
                style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.2)" }}
              >
                <span style={{ color: "#00E5FF", fontSize: 14, lineHeight: 1 }}>↓</span>
              </button>
            </div>
          )}

          {/* Tile content — shift right in edit mode */}
          <div style={{
            marginLeft: editMode ? 44 : 0,
            transition: "margin-left 0.2s",
            pointerEvents: editMode ? "none" : "auto",
          }}>
            {renderTile(id)}
          </div>

          {/* Drag grip indicator (right side) */}
          {editMode && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 opacity-40">
              <GripVertical className="w-4 h-4" style={{ color: "#00E5FF" }} />
            </div>
          )}
        </div>
      ))}

      {editMode && (
        <p className="text-center text-[10px] py-1" style={{ color: "rgba(148,185,230,0.25)" }}>
          Tap ↑↓ to reorder · Layout saved to your account
        </p>
      )}
    </div>
  );
}