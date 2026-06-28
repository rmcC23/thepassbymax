import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { format, addDays, startOfWeek } from "date-fns";
import {
  CalendarDays, CheckSquare,
  PlayCircle, Bell, DollarSign, Users, Flame, Trophy,
  ArrowRight, Sparkles
} from "lucide-react";
import confetti from "canvas-confetti";
import MaxCommandCenter from "@/components/home/MaxCommandCenter";
import AvatarPicker from "@/components/home/AvatarPicker";
import DraggableTiles from "@/components/employee/DraggableTiles";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

function Card({ children, className = "", style = {} }) {
  return (
    <div className={`rounded-2xl p-4 ${className}`} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.1)", ...style }}>
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, label, color }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-4 h-4" style={{ color }} />
      <span className="text-xs font-semibold uppercase tracking-widest" style={{ color }}>{label}</span>
    </div>
  );
}

// Live countdown timer hook
function useCountdown(targetTime) {
  const [diff, setDiff] = useState(null);
  useEffect(() => {
    if (!targetTime) return;
    const tick = () => {
      const [h, m] = targetTime.split(":").map(Number);
      const target = new Date();
      target.setHours(h, m, 0, 0);
      const now = new Date();
      const diffMs = target - now;
      setDiff(diffMs);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetTime]);
  return diff;
}

function formatDuration(ms) {
  if (ms === null) return null;
  const abs = Math.abs(ms);
  const h = Math.floor(abs / 3600000);
  const m = Math.floor((abs % 3600000) / 60000);
  const s = Math.floor((abs % 60000) / 1000);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// 7-day week strip component
function WeekStrip({ shifts, weekDays }) {
  const today = format(new Date(), "yyyy-MM-dd");
  return (
    <div className="flex gap-1.5">
      {weekDays.map(day => {
        const hasShift = shifts.some(s => s.date === day.date);
        const isToday = day.date === today;
        const isPast = day.date < today;
        return (
          <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
            <span className="text-[9px] uppercase" style={{ color: "rgba(148,185,230,0.4)" }}>{day.label}</span>
            <div
              className={`w-full h-8 rounded-lg flex items-center justify-center text-[10px] font-bold transition-all ${isToday ? "ring-2 ring-cyan-400" : ""}`}
              style={{
                background: hasShift
                  ? isToday ? "rgba(0,229,255,0.25)" : isPast ? "rgba(74,222,128,0.15)" : "rgba(56,189,248,0.15)"
                  : "rgba(255,255,255,0.03)",
                color: hasShift
                  ? isToday ? "#00E5FF" : isPast ? "#4ADE80" : "#38BDF8"
                  : "rgba(148,185,230,0.2)",
              }}
            >
              {day.display}
            </div>
            {hasShift && (
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: isToday ? "#00E5FF" : isPast ? "#4ADE80" : "#38BDF8" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function EmployeeHome() {
  const [user, setUser] = useState(null);
  const [allTasksDone, setAllTasksDone] = useState(false);
  const confettiFired = useRef(false);
  const [avatarId, setAvatarId] = useState(() => localStorage.getItem("maxAvatarId") || "neo");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  function handleSelectAvatar(id) {
    setSavingAvatar(true);
    setAvatarId(id);
    localStorage.setItem("maxAvatarId", id);
    setTimeout(() => { setSavingAvatar(false); setPickerOpen(false); }, 400);
  }
  const today = format(new Date(), "yyyy-MM-dd");
  const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 0 }), "yyyy-MM-dd");

  // Load user once, then enable dependent queries
  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: todayShifts = [] } = useQuery({
    queryKey: ["employee-today-shifts", today, user?.id],
    queryFn: () => base44.entities.ScheduleShift.filter({ date: today, employee_id: user.id }),
    enabled: !!user?.id,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  const { data: weekShifts = [] } = useQuery({
    queryKey: ["employee-week-shifts", weekStart, user?.id],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: weekStart, employee_id: user.id }),
    enabled: !!user?.id,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  const { data: myTasks = [] } = useQuery({
    queryKey: ["employee-tasks", today, user?.id],
    queryFn: () => base44.entities.DailyChecklist.filter({ date: today }),
    enabled: !!user?.id,
    staleTime: 15 * 60 * 1000,
    retry: 1,
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["employee-announcements"],
    queryFn: () => base44.entities.Announcement.list("-created_date", 5),
    enabled: !!user?.id,
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

  // Co-workers today — merged from todayShifts to avoid an extra query
  const todayAllShifts = todayShifts;

  const todayShift = todayShifts[0];
  const pendingTasks = myTasks.filter(t => !t.is_completed).length;
  const completedTasks = myTasks.filter(t => t.is_completed).length;
  const firstName = user?.full_name?.split(" ")[0] || "there";

  // Week hours & pay estimate
  const weekHours = weekShifts.reduce((acc, s) => {
    const [sh, sm] = (s.start_time || "0:0").split(":").map(Number);
    const [eh, em] = (s.end_time || "0:0").split(":").map(Number);
    return acc + Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
  }, 0);
  const hourlyRate = weekShifts[0]?.hourly_rate || 0;
  const weekPay = weekHours * hourlyRate;

  // Shift countdown
  const shiftStartDiff = useCountdown(todayShift?.start_time);
  const shiftEndDiff = useCountdown(todayShift?.end_time);

  const shiftStarted = shiftStartDiff !== null && shiftStartDiff < 0;
  const shiftEnded = shiftEndDiff !== null && shiftEndDiff < 0;

  // Confetti when all tasks done
  useEffect(() => {
    if (myTasks.length > 0 && pendingTasks === 0 && !confettiFired.current) {
      confettiFired.current = true;
      setAllTasksDone(true);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, colors: ["#00E5FF", "#4ADE80", "#FACC15"] });
    }
  }, [pendingTasks, myTasks.length]);

  // Week strip days
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(startOfWeek(new Date(), { weekStartsOn: 0 }), i);
    return { label: format(d, "EEE").slice(0, 2), date: format(d, "yyyy-MM-dd"), display: format(d, "d") };
  });

  // Co-workers — removed separate query to reduce API calls; skip this section
  const coworkers = [];

  // Streak (simple: count consecutive days with shifts up to today)
  const streak = weekShifts.filter(s => s.date <= today).length;

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-2xl mx-auto space-y-4">

      {/* Greeting */}
      <div className="mb-2">
        <p className="text-sm text-muted-foreground mb-0.5">{format(new Date(), "EEEE, MMMM d")}</p>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>
            {getGreeting()}, {firstName} 👋
          </h1>
          {streak >= 2 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: "rgba(250,204,21,0.1)", border: "1px solid rgba(250,204,21,0.25)" }}>
              <Flame className="w-3.5 h-3.5" style={{ color: "#FACC15" }} />
              <span className="text-xs font-bold" style={{ color: "#FACC15" }}>{streak}-day streak</span>
            </div>
          )}
        </div>
      </div>

      {/* Max Command Center */}
      <MaxCommandCenter
        avatarId={avatarId}
        onOpenPicker={() => setPickerOpen(true)}
        firstName={firstName}
      />

      {pickerOpen && (
        <AvatarPicker
          avatarId={avatarId}
          onSelect={handleSelectAvatar}
          onClose={() => setPickerOpen(false)}
          saving={savingAvatar}
        />
      )}

      {/* HERO: Clock-In Card */}
      <div className="rounded-2xl p-5 relative overflow-hidden" style={{
        background: "linear-gradient(135deg, rgba(0,229,255,0.12) 0%, rgba(56,189,248,0.08) 100%)",
        border: "1px solid rgba(0,229,255,0.25)"
      }}>
        {/* Glow */}
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-10 blur-3xl" style={{ background: "#00E5FF" }} />

        {todayShift ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "rgba(0,229,255,0.7)" }}>Today's Shift</p>
                <p className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>{todayShift.start_time} – {todayShift.end_time}</p>
                {todayShift.position_name && <p className="text-sm mt-0.5" style={{ color: "rgba(148,185,230,0.6)" }}>{todayShift.position_name}</p>}
              </div>
              <div className="text-right">
                {!shiftStarted && shiftStartDiff !== null && (
                  <>
                    <p className="text-[10px] uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.5)" }}>Starts in</p>
                    <p className="text-lg font-bold font-mono" style={{ color: "#00E5FF" }}>{formatDuration(shiftStartDiff)}</p>
                  </>
                )}
                {shiftStarted && !shiftEnded && shiftEndDiff !== null && (
                  <>
                    <p className="text-[10px] uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.5)" }}>Time left</p>
                    <p className="text-lg font-bold font-mono" style={{ color: "#4ADE80" }}>{formatDuration(shiftEndDiff)}</p>
                  </>
                )}
                {shiftEnded && (
                  <span className="text-xs px-2 py-1 rounded-full" style={{ background: "rgba(74,222,128,0.15)", color: "#4ADE80" }}>Complete</span>
                )}
              </div>
            </div>

            <Link to="/clock-in">
              <button className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: shiftStarted && !shiftEnded
                    ? "linear-gradient(135deg, #4ADE80, #22c55e)"
                    : "linear-gradient(135deg, #00E5FF, #38BDF8)",
                  color: "#0a0f1e",
                  boxShadow: shiftStarted ? "0 0 20px rgba(74,222,128,0.3)" : "0 0 20px rgba(0,229,255,0.3)"
                }}>
                <PlayCircle className="w-4 h-4" />
                {shiftStarted && !shiftEnded ? "You're On — Clock Out" : shiftEnded ? "Shift Complete ✓" : "Clock In Now"}
              </button>
            </Link>
          </div>
        ) : (
          <div className="text-center py-2">
            <p className="text-lg font-semibold" style={{ color: "#E2F0FF" }}>No shift today ☀️</p>
            <p className="text-sm mt-1" style={{ color: "rgba(148,185,230,0.5)" }}>Enjoy your time off!</p>
            <Link to="/time-off">
              <button className="mt-3 text-xs px-4 py-2 rounded-lg" style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.15)" }}>
                Request Time Off
              </button>
            </Link>
          </div>
        )}
      </div>

      {/* Pay estimate */}
      <Card>
        <SectionTitle icon={DollarSign} label="Pay Estimate" color="#4ADE80" />
        {hourlyRate > 0 ? (
          <>
            <p className="text-2xl font-bold" style={{ color: "#4ADE80" }}>${weekPay.toFixed(0)}</p>
            <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>This week · {weekHours.toFixed(1)} hrs × ${hourlyRate}/hr</p>
            <div className="mt-3 rounded-full h-1.5 bg-white/5 overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (weekHours / 40) * 100)}%`, background: "linear-gradient(90deg, #4ADE80, #22c55e)" }} />
            </div>
            <p className="text-[10px] mt-1" style={{ color: "rgba(148,185,230,0.3)" }}>{weekHours.toFixed(1)} / 40 hrs</p>
          </>
        ) : (
          <>
            <p className="text-2xl font-bold" style={{ color: "#4ADE80" }}>{weekHours.toFixed(1)} hrs</p>
            <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>scheduled this week</p>
            <div className="mt-3 rounded-full h-1.5 bg-white/5 overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (weekHours / 40) * 100)}%`, background: "linear-gradient(90deg, #4ADE80, #22c55e)" }} />
            </div>
          </>
        )}
      </Card>

      {/* Tasks with gamification */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <SectionTitle icon={CheckSquare} label="My Tasks" color="#4ADE80" />
          {allTasksDone && myTasks.length > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.25)" }}>
              <Trophy className="w-3 h-3" style={{ color: "#FACC15" }} />
              <span className="text-[10px] font-bold" style={{ color: "#4ADE80" }}>All done!</span>
            </div>
          )}
        </div>
        {myTasks.length > 0 ? (
          <>
            {/* Progress bar */}
            <div className="mb-3">
              <div className="flex justify-between text-[10px] mb-1" style={{ color: "rgba(148,185,230,0.5)" }}>
                <span>{completedTasks} of {myTasks.length} complete</span>
                <span>{Math.round((completedTasks / myTasks.length) * 100)}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${(completedTasks / myTasks.length) * 100}%`, background: completedTasks === myTasks.length ? "linear-gradient(90deg, #4ADE80, #22c55e)" : "linear-gradient(90deg, #38BDF8, #00E5FF)" }}
                />
              </div>
            </div>

          </>
        ) : (
          <p className="text-sm" style={{ color: "rgba(148,185,230,0.5)" }}>No tasks assigned today.</p>
        )}
      </Card>

      {/* Who's working today */}
      {coworkers.length > 0 && (
        <Card>
          <SectionTitle icon={Users} label="Team Today" color="#A78BFA" />
          <div className="flex flex-wrap gap-2">
            {coworkers.map((s, i) => {
              const initials = s.employee_name?.split(" ").map(n => n[0]).join("").slice(0, 2) || "?";
              const colors = ["#38BDF8", "#4ADE80", "#FACC15", "#A78BFA", "#FF4D7A", "#00E5FF"];
              const color = colors[i % colors.length];
              return (
                <div key={s.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl" style={{ background: `${color}10`, border: `1px solid ${color}20` }}>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold" style={{ background: `${color}25`, color }}>
                    {initials}
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold" style={{ color: "#E2F0FF" }}>{s.employee_name?.split(" ")[0]}</p>
                    <p className="text-[9px]" style={{ color: "rgba(148,185,230,0.4)" }}>{s.start_time}–{s.end_time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Quick Actions — draggable */}
      <DraggableTiles user={user} />

      {/* Announcements */}
      {announcements.length > 0 && (
        <Card>
          <SectionTitle icon={Bell} label="Announcements" color="#A78BFA" />
          <div className="space-y-2">
            {announcements.slice(0, 3).map((a) => (
              <div key={a.id} className="py-2 border-b last:border-0" style={{ borderColor: "rgba(56,189,248,0.07)" }}>
                <p className="text-xs font-medium" style={{ color: "#E2F0FF" }}>{a.title || a.message?.slice(0, 60)}</p>
                <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>
                  {a.created_date ? format(new Date(a.created_date), "MMM d") : ""}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}


    </div>
  );
}