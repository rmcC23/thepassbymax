import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  TrendingUp, Users, Package, CheckSquare, Sparkles,
  DollarSign, AlertTriangle, ChevronRight, Activity,
  Clock, BarChart2, Shield, Eye
} from "lucide-react";
import MaxCommandCenter from "@/components/home/MaxCommandCenter";
import MaxSettingsModal from "@/components/home/MaxSettingsModal";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl p-4 ${className}`} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.1)" }}>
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

function KPITile({ label, value, sub, color }) {
  return (
    <div className="rounded-xl p-3" style={{ background: `${color}0e`, border: `1px solid ${color}20` }}>
      <p className="text-[10px] uppercase tracking-wide mb-1" style={{ color: "rgba(148,185,230,0.5)", fontFamily: "Inter" }}>{label}</p>
      <p className="text-xl font-bold leading-none" style={{ color }}>{value}</p>
      {sub && <p className="text-[10px] mt-1" style={{ color: "rgba(148,185,230,0.4)" }}>{sub}</p>}
    </div>
  );
}

export default function ManagerHome() {
  const [user, setUser] = useState(null);
  const [avatarId, setAvatarId] = useState(() => localStorage.getItem("maxAvatar") || "enterprise");
  const [showSettings, setShowSettings] = useState(false);
  const today = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: todaySales = [] } = useQuery({
    queryKey: ["mgr-sales", today],
    queryFn: () => base44.entities.DailySales.filter({ date: today }),
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ["mgr-shifts", today],
    queryFn: () => base44.entities.ScheduleShift.filter({ date: today }),
  });

  const { data: attendance = [] } = useQuery({
    queryKey: ["mgr-attendance", today],
    queryFn: () => base44.entities.Attendance.filter({ date: today }),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["mgr-tasks", today],
    queryFn: () => base44.entities.DailyChecklist.filter({ date: today }),
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ["mgr-lowstock"],
    queryFn: async () => {
      const all = await base44.entities.Ingredient.list();
      return all.filter(i => i.quantity !== undefined && i.low_stock_threshold && i.quantity <= i.low_stock_threshold);
    },
  });

  const firstName = user?.full_name?.split(" ")[0] || "Manager";
  const totalSales = todaySales.reduce((s, r) => s + (r.total_sales || 0), 0);
  const scheduledCount = shifts.filter(s => s.status !== "cancelled" && s.employee_id).length;
  const clockedIn = attendance.filter(a => a.clock_in && !a.clock_out).length;
  const pendingTasks = tasks.filter(t => !t.is_completed).length;
  const completedTasks = tasks.filter(t => t.is_completed).length;

  const laborCost = attendance.reduce((s, a) => s + (a.total_pay || 0), 0);
  const laborPct = totalSales > 0 ? ((laborCost / totalSales) * 100).toFixed(1) : null;
  const checklistPct = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : null;

  const maxPrompts = [
    "Build next week's schedule",
    "Analyze today's labor",
    "Review inventory levels",
    "Generate manager notes",
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-3xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <p className="text-sm text-muted-foreground mb-0.5" style={{ fontFamily: "Inter" }}>{format(new Date(), "EEEE, MMMM d")}</p>
        <h1 className="text-2xl font-bold" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>
          {getGreeting()}, {firstName} 👋
        </h1>
        <p className="text-sm mt-1" style={{ color: "rgba(148,185,230,0.5)" }}>Here's today's snapshot.</p>
      </div>

      {/* Today's Snapshot KPIs */}
      <Card className="mb-4">
        <SectionTitle icon={BarChart2} label="Today's Snapshot" color="#00E5FF" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <KPITile label="Sales" value={`$${totalSales.toLocaleString()}`} color="#4ADE80" />
          <KPITile label="Labor %" value={laborPct ? `${laborPct}%` : "—"} color={laborPct > 35 ? "#FF4D7A" : "#38BDF8"} />
          <KPITile label="Clocked In" value={`${clockedIn}/${scheduledCount}`} color="#A78BFA" />
          <KPITile
            label="Checklists"
            value={checklistPct !== null ? `${checklistPct}%` : `${completedTasks}/${tasks.length}`}
            sub={checklistPct !== null ? `${completedTasks} of ${tasks.length} done` : undefined}
            color={checklistPct !== null && checklistPct < 50 ? "#FF4D7A" : "#FACC15"}
          />
        </div>
      </Card>

      {/* AI Insights */}
      <Card className="mb-4">
        <SectionTitle icon={Sparkles} label="AI Insights" color="#00E5FF" />
        <div className="space-y-2">
          {laborPct > 35 && (
            <div className="flex items-start gap-2.5 p-2.5 rounded-xl" style={{ background: "rgba(255,77,122,0.06)", border: "1px solid rgba(255,77,122,0.15)" }}>
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} />
              <p className="text-xs" style={{ color: "#E2F0FF" }}>Labor is at <strong style={{ color: "#FF4D7A" }}>{laborPct}%</strong> — above the 35% target. Consider adjusting staffing.</p>
            </div>
          )}
          {lowStock.length > 0 && (
            <div className="flex items-start gap-2.5 p-2.5 rounded-xl" style={{ background: "rgba(250,204,21,0.06)", border: "1px solid rgba(250,204,21,0.15)" }}>
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#FACC15" }} />
              <p className="text-xs" style={{ color: "#E2F0FF" }}><strong style={{ color: "#FACC15" }}>{lowStock.length} items</strong> are below par level. Review inventory.</p>
            </div>
          )}
          {pendingTasks > 0 && (
            <div className="flex items-start gap-2.5 p-2.5 rounded-xl" style={{ background: "rgba(56,189,248,0.06)", border: "1px solid rgba(56,189,248,0.12)" }}>
              <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#38BDF8" }} />
              <p className="text-xs" style={{ color: "#E2F0FF" }}><strong style={{ color: "#38BDF8" }}>{pendingTasks} tasks</strong> still pending today.</p>
            </div>
          )}
          {!laborPct && lowStock.length === 0 && pendingTasks === 0 && (
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>No alerts right now. Operations look good.</p>
          )}
        </div>
      </Card>

      {/* Restaurant Health */}
      <Card className="mb-4">
        <SectionTitle icon={Activity} label="Restaurant Health" color="#4ADE80" />
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Food Cost", path: "/food-cost-dashboard", color: "#4ADE80" },
            { label: "Labor Cost", path: "/labor-dashboard",    color: "#38BDF8" },
            { label: "Inventory",  path: "/inventory",          color: "#FACC15" },
            { label: "Scheduling", path: "/scheduling",         color: "#A78BFA" },
            { label: "Sales",      path: "/daily-sales",        color: "#4ADE80" },
            { label: "Reports",    path: "/reports",            color: "#00E5FF" },
          ].map(({ label, path, color }) => (
            <Link key={path} to={path}>
              <div className="px-3 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between transition-all hover:opacity-80"
                style={{ background: `${color}0e`, color, border: `1px solid ${color}20`, fontFamily: "Inter" }}>
                {label}
                <ChevronRight className="w-3 h-3 opacity-60" />
              </div>
            </Link>
          ))}
        </div>
      </Card>

      {/* Max Command Center */}
      <div className="mb-4">
        <MaxCommandCenter avatarId={avatarId} onOpenPicker={() => setShowSettings(true)} firstName={firstName} />
      </div>

      {showSettings && (
        <MaxSettingsModal
          avatarId={avatarId}
          voiceId={localStorage.getItem("maxVoice") || "el_adam"}
          onSave={(newAvatar, newVoice, newEmotion) => {
            setAvatarId(newAvatar);
            localStorage.setItem("maxAvatar", newAvatar);
            localStorage.setItem("maxVoice", newVoice);
            if (newEmotion) localStorage.setItem("maxEmotion", newEmotion);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Max Manager */}
      <Card>
        <SectionTitle icon={Sparkles} label="Max Manager" color="#00E5FF" />
        <p className="text-xs mb-3" style={{ color: "rgba(148,185,230,0.5)" }}>Let Max help you run the restaurant.</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {maxPrompts.map((q) => (
            <Link key={q} to={`/ai-assistant?q=${encodeURIComponent(q)}`}>
              <span className="text-[10px] px-2.5 py-1.5 rounded-full cursor-pointer hover:opacity-80 transition-all"
                style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.15)" }}>
                {q}
              </span>
            </Link>
          ))}
        </div>
        <Link to="/ai-assistant">
          <button className="w-full text-xs py-2.5 rounded-xl font-semibold"
            style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.15), rgba(56,189,248,0.1))", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.2)" }}>
            Open Max Assistant →
          </button>
        </Link>
      </Card>
    </div>
  );
}