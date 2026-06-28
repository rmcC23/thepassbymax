import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays, startOfWeek, endOfWeek, parseISO } from "date-fns";
import {
  CalendarDays, ChevronLeft, ChevronRight, Clock, Check,
  ArrowLeftRight, Umbrella, MapPin, Gift, X, Send,
  AlertCircle, Loader2, Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const F = { fontFamily: "Inter, sans-serif" };
const DAY_NAMES = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function hoursFromTimes(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

// ── Status pill
function StatusPill({ status }) {
  const map = {
    draft:     { color: "#FACC15", label: "Draft" },
    published: { color: "#4ADE80", label: "Confirmed" },
    confirmed: { color: "#00E5FF", label: "Confirmed ✓" },
    completed: { color: "#94A3B8", label: "Completed" },
    cancelled: { color: "#FF4D7A", label: "Cancelled" },
  };
  const s = map[status] || map.draft;
  return (
    <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", padding: "2px 7px",
      borderRadius: 99, background: `${s.color}18`, color: s.color, border: `1px solid ${s.color}30`, ...F }}>
      {s.label.toUpperCase()}
    </span>
  );
}

// ── Give Away bottom sheet
function GiveAwaySheet({ shift, user, onClose, onSuccess }) {
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    await base44.entities.ShiftSwapRequest.create({
      requesting_employee_name: user?.full_name || "",
      requesting_employee_id: user?.id || "",
      shift_id: shift.id,
      shift_date: shift.date,
      shift_start: shift.start_time,
      shift_end: shift.end_time,
      role: shift.position_name || "",
      reason: note,
      swap_type: "give_away",
      status: "pending_cover",
    });
    setSubmitting(false);
    setDone(true);
    setTimeout(() => { onSuccess(); onClose(); }, 1600);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl overflow-hidden flex flex-col"
        style={{ background: "#070F24", border: "1px solid rgba(255,77,122,0.25)", maxHeight: "85vh" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(148,185,230,0.3)" }} />
        </div>

        <div className="px-5 pb-6 flex-1 overflow-y-auto space-y-4 pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(255,77,122,0.12)", border: "1px solid rgba(255,77,122,0.25)" }}>
                <Gift style={{ width: 18, height: 18, color: "#FF4D7A" }} />
              </div>
              <div>
                <p style={{ fontSize: 16, fontWeight: 700, color: "#E2F0FF", ...F }}>Give Away Shift</p>
                <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>Post for teammates to claim</p>
              </div>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width: 15, height: 15, color: "rgba(148,185,230,0.4)" }} />
            </button>
          </div>

          {/* Shift summary */}
          <div className="rounded-2xl px-4 py-3 flex items-center gap-3"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.15)" }}>
            <div className="w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0"
              style={{ background: "rgba(56,189,248,0.1)" }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: "#38BDF8", textTransform: "uppercase", ...F }}>
                {format(parseISO(shift.date), "EEE")}
              </span>
              <span style={{ fontSize: 14, fontWeight: 800, color: "#E2F0FF", lineHeight: 1, ...F }}>
                {format(parseISO(shift.date), "d")}
              </span>
            </div>
            <div>
              <p style={{ fontSize: 15, fontWeight: 700, color: "#E2F0FF", ...F }}>{shift.start_time} – {shift.end_time}</p>
              {shift.position_name && <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>{shift.position_name}</p>}
              <p style={{ fontSize: 11, color: "rgba(74,222,128,0.7)", ...F }}>
                {hoursFromTimes(shift.start_time, shift.end_time).toFixed(1)} hrs
              </p>
            </div>
          </div>

          {/* What happens next */}
          <div className="rounded-2xl p-3 space-y-2"
            style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.1)" }}>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "#00E5FF", textTransform: "uppercase", ...F }}>What happens next</p>
            {[
              "Your shift is posted on the Shift Board",
              "Teammates can claim it immediately",
              "Manager reviews & approves the claim",
              "You get notified when it's covered ✓",
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-2">
                <span style={{ fontSize: 10, fontWeight: 700, color: "rgba(0,229,255,0.5)", minWidth: 16, ...F }}>{i+1}.</span>
                <p style={{ fontSize: 12, color: "rgba(148,185,230,0.65)", ...F }}>{step}</p>
              </div>
            ))}
          </div>

          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>
              Reason (optional)
            </label>
            <textarea value={note} onChange={e => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. Family emergency, appointment…"
              className="w-full mt-2 outline-none resize-none rounded-xl px-4 py-3 text-sm"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,77,122,0.15)",
                color: "#E2F0FF", ...F }} />
          </div>

          {done ? (
            <div className="flex items-center justify-center gap-3 py-4 rounded-2xl"
              style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.25)" }}>
              <Check style={{ width: 20, height: 20, color: "#4ADE80" }} />
              <p style={{ fontSize: 14, fontWeight: 700, color: "#4ADE80", ...F }}>Posted! Teammates can now claim it.</p>
            </div>
          ) : (
            <button onClick={handleSubmit} disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-2xl font-bold transition-all active:scale-95 disabled:opacity-50"
              style={{ background: "#FF4D7A", color: "#fff", height: 52, fontSize: 15, ...F }}>
              {submitting ? <Loader2 style={{ width: 18, height: 18, animation: "spin 1s linear infinite" }} /> : <Send style={{ width: 16, height: 16 }} />}
              {submitting ? "Posting…" : "Post for Grabs"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Shift card
function ShiftCard({ shift, user, onRefresh }) {
  const isToday = shift.date === format(new Date(), "yyyy-MM-dd");
  const isPast = shift.date < format(new Date(), "yyyy-MM-dd");
  const [expanded, setExpanded] = useState(isToday);
  const [showGiveAway, setShowGiveAway] = useState(false);
  const [postedForGrabs, setPostedForGrabs] = useState(false);
  const hrs = hoursFromTimes(shift.start_time, shift.end_time);

  return (
    <>
      <div className="rounded-2xl overflow-hidden transition-all"
        style={{
          background: isToday
            ? "linear-gradient(135deg, rgba(0,229,255,0.1), rgba(56,189,248,0.05))"
            : "rgba(255,255,255,0.04)",
          border: `1px solid ${isToday ? "rgba(0,229,255,0.3)" : isPast ? "rgba(74,222,128,0.12)" : "rgba(56,189,248,0.1)"}`,
          opacity: isPast && !isToday ? 0.75 : 1,
        }}>
        <button className="w-full text-left px-4 py-4 flex items-center gap-3"
          style={{ minHeight: 64 }}
          onClick={() => setExpanded(e => !e)}>
          {/* Day badge */}
          <div className="w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0"
            style={{ background: isToday ? "rgba(0,229,255,0.15)" : "rgba(56,189,248,0.08)" }}>
            <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", color: isToday ? "#00E5FF" : "#38BDF8", ...F }}>
              {format(parseISO(shift.date), "EEE")}
            </span>
            <span style={{ fontSize: 16, fontWeight: 800, color: isToday ? "#00E5FF" : "#E2F0FF", lineHeight: 1, ...F }}>
              {format(parseISO(shift.date), "d")}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>
                {shift.start_time} – {shift.end_time}
              </p>
              {isToday && (
                <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 99,
                  background: "rgba(0,229,255,0.15)", color: "#00E5FF", letterSpacing: "0.1em", ...F }}>
                  TODAY
                </span>
              )}
              {postedForGrabs && (
                <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 99,
                  background: "rgba(255,77,122,0.15)", color: "#FF4D7A", letterSpacing: "0.1em", ...F }}>
                  UP FOR GRABS
                </span>
              )}
              {shift.status && !postedForGrabs && <StatusPill status={shift.status} />}
            </div>
            <div className="flex items-center gap-3 mt-0.5 flex-wrap">
              {shift.position_name && (
                <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{shift.position_name}</p>
              )}
              <p style={{ fontSize: 11, color: "rgba(74,222,128,0.6)", ...F }}>{hrs.toFixed(1)}h</p>
            </div>
          </div>

          <ChevronLeft style={{ width: 16, height: 16, color: "rgba(148,185,230,0.3)",
            transform: expanded ? "rotate(-90deg)" : "rotate(180deg)", transition: "transform 0.2s", flexShrink: 0 }} />
        </button>

        {expanded && (
          <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(56,189,248,0.08)" }}>
            <div className="pt-3 flex flex-wrap gap-3">
              {shift.location_name && (
                <div className="flex items-center gap-1.5">
                  <MapPin style={{ width: 13, height: 13, color: "rgba(148,185,230,0.4)" }} />
                  <span style={{ fontSize: 12, color: "rgba(148,185,230,0.6)", ...F }}>{shift.location_name}</span>
                </div>
              )}
              {shift.hourly_rate > 0 && (
                <div className="flex items-center gap-1.5">
                  <span style={{ fontSize: 12, color: "rgba(74,222,128,0.7)", ...F }}>
                    ${shift.hourly_rate}/hr · ~${(hrs * shift.hourly_rate).toFixed(0)}
                  </span>
                </div>
              )}
            </div>

            {shift.notes && (
              <div className="px-3 py-2 rounded-xl"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <p style={{ fontSize: 12, color: "rgba(148,185,230,0.6)", ...F }}>{shift.notes}</p>
              </div>
            )}

            {/* Actions — only for future shifts not already posted */}
            {!isPast && !postedForGrabs && (
              <button onClick={() => setShowGiveAway(true)}
                className="w-full flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-95"
                style={{ background: "rgba(255,77,122,0.08)", color: "#FF4D7A",
                  border: "1px solid rgba(255,77,122,0.2)", height: 44, fontSize: 13, ...F }}>
                <Gift style={{ width: 14, height: 14 }} />
                Give Away This Shift
              </button>
            )}

            {postedForGrabs && (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                <Check style={{ width: 14, height: 14, color: "#4ADE80" }} />
                <p style={{ fontSize: 13, color: "#4ADE80", fontWeight: 600, ...F }}>
                  Posted — manager will notify you when covered
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {showGiveAway && (
        <GiveAwaySheet
          shift={shift}
          user={user}
          onClose={() => setShowGiveAway(false)}
          onSuccess={() => { setPostedForGrabs(true); setShowGiveAway(false); onRefresh?.(); }}
        />
      )}
    </>
  );
}

export default function MySchedule() {
  const [user, setUser] = useState(null);
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 0 }));
  const qc = useQueryClient();

  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 0 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = format(new Date(), "yyyy-MM-dd");
  const isCurrentWeek = weekStartStr === format(startOfWeek(new Date(), { weekStartsOn: 0 }), "yyyy-MM-dd");

  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const { data: shifts = [], isLoading } = useQuery({
    queryKey: ["my-schedule-shifts", weekStartStr, user?.id],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: weekStartStr, employee_id: user.id }),
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
  });

  // Pending actions for this employee
  const { data: mySwapRequests = [] } = useQuery({
    queryKey: ["my-swap-requests", user?.id],
    queryFn: () => base44.entities.ShiftSwapRequest.filter({ requesting_employee_id: user.id }),
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  });

  const { data: myTimeOffRequests = [] } = useQuery({
    queryKey: ["my-time-off", user?.id],
    queryFn: () => base44.entities.TimeOffRequest.list("-created_date", 10),
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  });

  const pendingSwaps = mySwapRequests.filter(r => r.status === "pending_approval" || r.status === "pending_cover");
  const pendingTimeOff = myTimeOffRequests.filter(r => r.status === "pending" || r.status === "Pending");

  const totalHours = shifts.reduce((acc, s) => acc + hoursFromTimes(s.start_time, s.end_time), 0);
  const sortedShifts = [...shifts].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="min-h-screen pb-24 max-w-lg mx-auto px-4 py-5 space-y-4" style={{ ...F }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#E2F0FF", ...F }}>My Schedule</h1>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, marginTop: 2 }}>
            {format(weekStart, "MMM d")} – {format(weekEnd, "MMM d, yyyy")}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setWeekStart(w => addDays(w, -7))}
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ border: "1px solid rgba(56,189,248,0.15)", background: "rgba(255,255,255,0.03)" }}>
            <ChevronLeft style={{ width: 16, height: 16, color: "#38BDF8" }} />
          </button>
          {!isCurrentWeek && (
            <button onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }))}
              className="px-3 h-10 rounded-xl text-xs font-bold"
              style={{ background: "rgba(0,229,255,0.1)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.2)" }}>
              Today
            </button>
          )}
          <button onClick={() => setWeekStart(w => addDays(w, 7))}
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ border: "1px solid rgba(56,189,248,0.15)", background: "rgba(255,255,255,0.03)" }}>
            <ChevronRight style={{ width: 16, height: 16, color: "#38BDF8" }} />
          </button>
        </div>
      </div>

      {/* Week strip */}
      <div className="flex gap-1.5">
        {days.map(day => {
          const ds = format(day, "yyyy-MM-dd");
          const hasShift = shifts.some(s => s.date === ds);
          const isToday = ds === today;
          const isPast = ds < today;
          return (
            <div key={ds} className="flex-1 flex flex-col items-center gap-1">
              <span style={{ fontSize: 9, textTransform: "uppercase", color: "rgba(148,185,230,0.35)", ...F }}>
                {DAY_NAMES[day.getDay()]}
              </span>
              <div className={`w-full h-9 rounded-xl flex items-center justify-center text-xs font-bold ${isToday ? "ring-2 ring-cyan-400" : ""}`}
                style={{
                  background: hasShift ? isToday ? "rgba(0,229,255,0.2)" : isPast ? "rgba(74,222,128,0.12)" : "rgba(56,189,248,0.1)" : "rgba(255,255,255,0.03)",
                  color: hasShift ? isToday ? "#00E5FF" : isPast ? "#4ADE80" : "#38BDF8" : "rgba(148,185,230,0.2)",
                }}>
                {format(day, "d")}
              </div>
              {hasShift && (
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: isToday ? "#00E5FF" : isPast ? "#4ADE80" : "#38BDF8" }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Week summary pill */}
      {shifts.length > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.08)" }}>
          <CalendarDays style={{ width: 16, height: 16, color: "#38BDF8" }} />
          <p style={{ fontSize: 13, color: "rgba(148,185,230,0.7)", ...F }}>
            <span style={{ fontWeight: 700, color: "#E2F0FF" }}>{shifts.length} shift{shifts.length !== 1 ? "s" : ""}</span>
            {" "}this week
            {totalHours > 0 && <> · <span style={{ fontWeight: 700, color: "#4ADE80" }}>{totalHours.toFixed(1)}h</span> total</>}
          </p>
        </div>
      )}

      {/* Pending action banners */}
      {pendingSwaps.length > 0 && (
        <Link to="/shift-swaps">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl transition-all active:scale-[0.98]"
            style={{ background: "rgba(250,204,21,0.08)", border: "1px solid rgba(250,204,21,0.25)" }}>
            <AlertCircle style={{ width: 16, height: 16, color: "#FACC15", flexShrink: 0 }} />
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 13, fontWeight: 600, color: "#FACC15", ...F }}>
                {pendingSwaps.length} swap request{pendingSwaps.length > 1 ? "s" : ""} pending
              </p>
              <p style={{ fontSize: 11, color: "rgba(250,204,21,0.6)", ...F }}>Tap to check status →</p>
            </div>
          </div>
        </Link>
      )}

      {pendingTimeOff.length > 0 && (
        <Link to="/time-off">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl transition-all active:scale-[0.98]"
            style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.2)" }}>
            <Clock style={{ width: 16, height: 16, color: "#A78BFA", flexShrink: 0 }} />
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 13, fontWeight: 600, color: "#A78BFA", ...F }}>
                {pendingTimeOff.length} time off request{pendingTimeOff.length > 1 ? "s" : ""} awaiting review
              </p>
              <p style={{ fontSize: 11, color: "rgba(167,139,250,0.6)", ...F }}>Tap to see status →</p>
            </div>
          </div>
        </Link>
      )}

      {/* Shift list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="h-16 rounded-2xl animate-pulse" style={{ background: "rgba(56,189,248,0.05)" }} />
          ))}
        </div>
      ) : sortedShifts.length === 0 ? (
        <div className="py-14 text-center space-y-3 rounded-3xl"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(56,189,248,0.1)" }}>
          <Sparkles style={{ width: 36, height: 36, color: "rgba(56,189,248,0.2)", margin: "0 auto" }} />
          <p style={{ fontSize: 16, fontWeight: 700, color: "rgba(148,185,230,0.5)", ...F }}>No shifts this week</p>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.3)", ...F }}>Enjoy the time off ☀️</p>
          <Link to="/scheduling">
            <button className="mt-1 px-4 rounded-xl text-xs font-semibold"
              style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.15)", height: 36 }}>
              Check Shift Board
            </button>
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedShifts.map(shift => (
            <ShiftCard key={shift.id} shift={shift} user={user}
              onRefresh={() => qc.invalidateQueries({ queryKey: ["my-schedule-shifts"] })} />
          ))}
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <Link to="/time-off">
          <div className="rounded-2xl p-4 flex items-center gap-3 transition-all active:scale-[0.97]"
            style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.15)" }}>
            <Umbrella style={{ width: 18, height: 18, color: "#4ADE80", flexShrink: 0 }} />
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#E2F0FF", ...F }}>Time Off</p>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Submit a request</p>
            </div>
          </div>
        </Link>
        <Link to="/scheduling">
          <div className="rounded-2xl p-4 flex items-center gap-3 transition-all active:scale-[0.97]"
            style={{ background: "rgba(56,189,248,0.06)", border: "1px solid rgba(56,189,248,0.15)" }}>
            <ArrowLeftRight style={{ width: 18, height: 18, color: "#38BDF8", flexShrink: 0 }} />
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#E2F0FF", ...F }}>Shift Board</p>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Pick up open shifts</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}