import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Users, CheckSquare, AlertTriangle, Clock, Sparkles,
  CheckCircle2, XCircle, Coffee, ChevronRight, Activity,
  UserCheck, UserX, Timer
} from "lucide-react";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl p-4 ${className}`}
      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.1)" }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, label, color }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-4 h-4" style={{ color }} />
      <span className="text-xs font-semibold uppercase tracking-widest" style={{ color, fontFamily: "Inter" }}>{label}</span>
    </div>
  );
}

function StatBadge({ value, label, color }) {
  return (
    <div className="flex flex-col items-center p-3 rounded-xl" style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
      <span className="text-2xl font-bold" style={{ color }}>{value}</span>
      <span className="text-[10px] text-center mt-0.5" style={{ color: "rgba(148,185,230,0.6)", fontFamily: "Inter" }}>{label}</span>
    </div>
  );
}

export default function SupervisorHome() {
  const [user, setUser] = useState(null);
  const today = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Today's scheduled shifts
  const { data: scheduledShifts = [] } = useQuery({
    queryKey: ["supervisor-shifts-today", today],
    queryFn: () => base44.entities.ScheduleShift.filter({ date: today }),
  });

  // Today's attendance/clock-in records
  const { data: attendance = [] } = useQuery({
    queryKey: ["supervisor-attendance-today", today],
    queryFn: () => base44.entities.Attendance.filter({ date: today }),
  });

  // Pending shift swap requests
  const { data: pendingSwaps = [] } = useQuery({
    queryKey: ["supervisor-swaps"],
    queryFn: () => base44.entities.ShiftSwapRequest.filter({ status: "pending" }),
  });

  // Today's tasks/checklists
  const { data: tasks = [] } = useQuery({
    queryKey: ["supervisor-tasks", today],
    queryFn: () => base44.entities.DailyChecklist.filter({ date: today }),
  });

  const firstName = user?.full_name?.split(" ")[0] || "Supervisor";

  // Derived metrics
  const totalScheduled = scheduledShifts.filter(s => s.status !== "cancelled").length;
  const clockedIn = attendance.filter(a => a.clock_in && !a.clock_out).length;
  const onBreak = attendance.filter(a => a.break_minutes > 0 && a.clock_in && !a.clock_out).length;
  const noShows = scheduledShifts.filter(s => {
    const hasAttendance = attendance.some(a => a.employee_id === s.employee_id);
    return !hasAttendance && s.employee_id;
  }).length;

  const completedTasks = tasks.filter(t => t.is_completed).length;
  const pendingTasks = tasks.filter(t => !t.is_completed).length;

  // Late employees: scheduled but no clock-in and shift start has passed
  const now = new Date();
  const lateEmployees = scheduledShifts.filter(s => {
    if (!s.start_time || !s.employee_id) return false;
    const [h, m] = s.start_time.split(":").map(Number);
    const shiftStart = new Date(today);
    shiftStart.setHours(h, m, 0, 0);
    const alreadyClockedIn = attendance.some(a => a.employee_id === s.employee_id && a.clock_in);
    return now > shiftStart && !alreadyClockedIn;
  });

  const maxPrompts = [
    "Who hasn't completed side work?",
    "Who's approaching overtime?",
    "What stations are understaffed?",
    "Who is missing from their shift?",
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-3xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <p className="text-sm text-muted-foreground mb-0.5" style={{ fontFamily: "Inter" }}>{format(new Date(), "EEEE, MMMM d · h:mm a")}</p>
        <h1 className="text-2xl font-bold" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>
          {getGreeting()}, {firstName} 👋
        </h1>
        <p className="text-sm mt-1" style={{ color: "rgba(148,185,230,0.5)" }}>Shift Command Center</p>
      </div>

      {/* Live Team Status stats */}
      <Card className="mb-4">
        <SectionTitle icon={Activity} label="Live Team Status" color="#38BDF8" />
        <div className="grid grid-cols-4 gap-2 mb-3">
          <StatBadge value={totalScheduled} label="Scheduled" color="#38BDF8" />
          <StatBadge value={clockedIn}      label="Clocked In" color="#4ADE80" />
          <StatBadge value={lateEmployees.length} label="Late" color="#FACC15" />
          <StatBadge value={noShows}        label="No Show" color="#FF4D7A" />
        </div>

        {lateEmployees.length > 0 && (
          <div className="rounded-xl p-3 mb-2" style={{ background: "rgba(250,204,21,0.06)", border: "1px solid rgba(250,204,21,0.15)" }}>
            <p className="text-xs font-semibold mb-2" style={{ color: "#FACC15" }}>⚠ Late Employees</p>
            <div className="space-y-1">
              {lateEmployees.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: "#E2F0FF" }}>{s.employee_name || "Unknown"}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded" style={{ background: "rgba(250,204,21,0.1)", color: "#FACC15" }}>
                    Shift: {s.start_time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <Link to="/clock-in">
          <button className="w-full text-xs py-2 rounded-lg transition-all" style={{ background: "rgba(56,189,248,0.08)", color: "#38BDF8", border: "1px solid rgba(56,189,248,0.15)" }}>
            View Full Time Clock →
          </button>
        </Link>
      </Card>

      {/* Today's Tasks */}
      <Card className="mb-4">
        <SectionTitle icon={CheckSquare} label="Today's Operations" color="#4ADE80" />
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.12)" }}>
            <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: "#4ADE80" }} />
            <div>
              <p className="text-lg font-bold leading-none" style={{ color: "#4ADE80" }}>{completedTasks}</p>
              <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.5)" }}>Completed</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl" style={{ background: "rgba(250,204,21,0.06)", border: "1px solid rgba(250,204,21,0.12)" }}>
            <XCircle className="w-5 h-5 shrink-0" style={{ color: "#FACC15" }} />
            <div>
              <p className="text-lg font-bold leading-none" style={{ color: "#FACC15" }}>{pendingTasks}</p>
              <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.5)" }}>Pending</p>
            </div>
          </div>
        </div>
        <Link to="/tasks-checklists">
          <button className="w-full text-xs py-2 rounded-lg" style={{ background: "rgba(74,222,128,0.08)", color: "#4ADE80", border: "1px solid rgba(74,222,128,0.15)" }}>
            Manage Tasks & Checklists →
          </button>
        </Link>
      </Card>

      {/* Pending Shift Swaps */}
      {pendingSwaps.length > 0 && (
        <Card className="mb-4">
          <SectionTitle icon={Users} label="Pending Approvals" color="#A78BFA" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold" style={{ color: "#A78BFA" }}>{pendingSwaps.length}</p>
              <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>shift swap {pendingSwaps.length === 1 ? "request" : "requests"} awaiting approval</p>
            </div>
            <Link to="/shift-swaps">
              <button className="flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg" style={{ background: "rgba(167,139,250,0.1)", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.2)" }}>
                Review <ChevronRight className="w-3 h-3" />
              </button>
            </Link>
          </div>
        </Card>
      )}

      {/* Quick Actions */}
      <Card className="mb-4">
        <SectionTitle icon={Timer} label="Quick Actions" color="#38BDF8" />
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Clock In / Out",     path: "/clock-in",          color: "#38BDF8" },
            { label: "View Full Schedule", path: "/scheduling",        color: "#38BDF8" },
            { label: "Assign Tasks",       path: "/tasks-checklists",  color: "#4ADE80" },
            { label: "Team Directory",     path: "/team",              color: "#A78BFA" },
            { label: "Shift Swaps",        path: "/shift-swaps",       color: "#A78BFA" },
            { label: "Manager Log",        path: "/manager-logbook",   color: "#FACC15" },
          ].map(({ label, path, color }) => (
            <Link key={path} to={path}>
              <div
                className="px-3 py-2.5 rounded-xl text-xs font-medium transition-all hover:opacity-80"
                style={{ background: `${color}0e`, color, border: `1px solid ${color}20`, fontFamily: "Inter" }}
              >
                {label}
              </div>
            </Link>
          ))}
        </div>
      </Card>

      {/* Max Shift Assistant */}
      <Card>
        <SectionTitle icon={Sparkles} label="Max Shift Assistant" color="#00E5FF" />
        <p className="text-xs mb-3" style={{ color: "rgba(148,185,230,0.5)" }}>Ask Max about your shift in real time.</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {maxPrompts.map((q) => (
            <Link key={q} to={`/ai-assistant?q=${encodeURIComponent(q)}`}>
              <span
                className="text-[10px] px-2.5 py-1.5 rounded-full cursor-pointer transition-all hover:opacity-80"
                style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.15)" }}
              >
                {q}
              </span>
            </Link>
          ))}
        </div>
        <Link to="/ai-assistant">
          <button className="w-full text-xs py-2.5 rounded-xl font-semibold" style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.15), rgba(56,189,248,0.1))", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.2)" }}>
            Open Max Assistant →
          </button>
        </Link>
      </Card>
    </div>
  );
}