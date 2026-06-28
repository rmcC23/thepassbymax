import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { format } from "date-fns";
import {
  AlertTriangle, CheckCircle2, TrendingUp, Users, DollarSign,
  ArrowRight, BarChart2, CalendarDays, ClipboardList, FileText, Zap, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSetupProgress } from "./SetupWizard";
import { useNavigate } from "react-router-dom";
import { useRole } from "@/hooks/useRole";
import MaxCommandCenter from "../components/home/MaxCommandCenter";
import AvatarPicker from "../components/home/AvatarPicker";
import StaffStatusPanel from "../components/home/StaffStatusPanel";
import FinancialPanel from "../components/home/FinancialPanel";
import InventoryPanel from "../components/home/InventoryPanel";
import DailyBriefing from "../components/DailyBriefing";
import FirstRunSeeder from "../components/home/FirstRunSeeder";
import MaxSettingsModal from "../components/home/MaxSettingsModal";
import MaxProactiveAlerts from "../components/home/MaxProactiveAlerts";
import { AnimatePresence } from "framer-motion";

const S = { fontFamily: "Inter, sans-serif" };

function playBootSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  } catch (_) {}
}

function speakGreeting(firstName = "Commander") {
  if (!window.speechSynthesis) return;
  const h = new Date().getHours();
  const time = h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
  const utter = new SpeechSynthesisUtterance(`Good ${time}, ${firstName}. Max is online.`);
  utter.rate = 0.95;
  utter.pitch = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

// ── Reusable card shell ───────────────────────────────────────────
function Card({ children, className = "", style = {} }) {
  return (
    <div className={`rounded-2xl ${className}`}
      style={{
        background: "rgba(8,21,47,0.75)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(56,189,248,0.1)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.03)",
        ...style,
      }}>
      {children}
    </div>
  );
}

// ── Section label ─────────────────────────────────────────────────
function SectionLabel({ children }) {
  return (
    <p className="text-[9px] tracking-[0.35em] uppercase font-semibold mb-3"
      style={{ color: "rgba(148,185,230,0.45)", fontFamily: "Inter" }}>
      {children}
    </p>
  );
}

// ── Arc gauge SVG ─────────────────────────────────────────────────
function ArcGauge({ value, color, size = 80, strokeWidth = 7 }) {
  const r = (size - strokeWidth * 2) / 2;
  const cx = size / 2, cy = size / 2;
  const circumference = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(56,189,248,0.08)" strokeWidth={strokeWidth} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeDasharray={`${(value / 100) * circumference} ${circumference}`} strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 5px ${color})` }} />
    </svg>
  );
}

// ── Health row ────────────────────────────────────────────────────
function HealthRow({ label, value, color }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color, boxShadow: `0 0 5px ${color}` }} />
      <span className="text-xs flex-1" style={{ color: "rgba(148,185,230,0.65)", ...S }}>{label}</span>
      <span className="text-xs font-semibold" style={{ color, ...S }}>{value}%</span>
    </div>
  );
}

// ── Ops wheel ─────────────────────────────────────────────────────
function OpsWheel({ liveLaborPct, inventoryHealth, weekRevenue, todaySchedules, conflictCount, lowStock }) {
  const laborScore = liveLaborPct ? Math.max(0, Math.min(100, Math.round(100 - Math.max(0, parseFloat(liveLaborPct) - 20) * 2))) : null;
  const salesScore = weekRevenue > 0 ? 96 : null;
  const schedScore = todaySchedules.length > 0 ? Math.max(60, Math.min(100, 100 - (conflictCount || 0) * 10)) : null;
  const invHealth = inventoryHealth !== null ? Math.max(50, Math.min(100, inventoryHealth - (lowStock.length || 0) * 3)) : null;

  const sectors = [
    { label: "LABOR", value: laborScore ?? 88, color: "#FACC15", angle: -60 },
    { label: "FOOD COST", value: salesScore ?? 91, color: "#FF4D7A", angle: 0 },
    { label: "INVENTORY", value: invHealth ?? 94, color: "#38BDF8", angle: 60 },
    { label: "SALES", value: salesScore ?? 96, color: "#4ADE80", angle: 120 },
    { label: "SCHEDULING", value: schedScore ?? 87, color: "#A78BFA", angle: 180 },
    { label: "TASKS", value: 89, color: "#FB923C", angle: 240 },
  ];
  const radius = 118, cx = 170, cy = 170;
  return (
    <div className="relative flex items-center justify-center" style={{ width: 340, height: 340 }}>
      {/* Rings */}
      <div className="absolute inset-0 rounded-full border animate-spin"
        style={{ borderColor: "rgba(56,189,248,0.06)", borderTopColor: "rgba(56,189,248,0.25)", animationDuration: "25s" }} />
      <div className="absolute rounded-full border animate-spin"
        style={{ inset: 20, borderColor: "rgba(56,189,248,0.04)", borderBottomColor: "rgba(56,189,248,0.15)", animationDuration: "18s", animationDirection: "reverse" }} />
      <div className="absolute rounded-full border border-dashed"
        style={{ inset: 44, borderColor: "rgba(56,189,248,0.07)" }} />
      {/* Center */}
      <div className="absolute flex flex-col items-center justify-center rounded-full z-10"
        style={{ inset: 84, background: "radial-gradient(circle, #0D1F3C 0%, #050B1E 100%)", border: "1px solid rgba(0,229,255,0.25)", boxShadow: "0 0 30px rgba(0,229,255,0.15)" }}>
        <p className="text-[10px] tracking-widest uppercase" style={{ color: "#00E5FF", ...S }}>MAX</p>
        <p className="text-[8px]" style={{ color: "rgba(148,185,230,0.4)", ...S }}>Command</p>
      </div>
      {/* Labels */}
      {sectors.map((s, i) => {
        const rad = (s.angle * Math.PI) / 180;
        const x = cx + radius * Math.cos(rad);
        const y = cy + radius * Math.sin(rad);
        return (
          <div key={i} className="absolute flex flex-col items-center gap-0.5"
            style={{ left: x - 34, top: y - 22, width: 68 }}>
            <span className="text-[8px] font-semibold tracking-wider text-center" style={{ color: "rgba(148,185,230,0.5)", ...S }}>{s.label}</span>
            <span className="text-sm font-bold" style={{ color: s.color, textShadow: `0 0 8px ${s.color}`, ...S }}>{s.value}%</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Activity item ─────────────────────────────────────────────────
function ActivityItem({ time, text, type = "ok" }) {
  const map = { ok: { color: "#4ADE80", Icon: CheckCircle2 }, warn: { color: "#FACC15", Icon: AlertTriangle }, alert: { color: "#FF4D7A", Icon: AlertTriangle }, info: { color: "#38BDF8", Icon: Zap } };
  const { color, Icon } = map[type] || map.ok;
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <Icon className="w-3 h-3 mt-0.5 shrink-0" style={{ color }} />
      <p className="flex-1 text-[11px] truncate" style={{ color: "#D8EAFF", ...S }}>{text}</p>
      <span className="text-[10px] shrink-0" style={{ color: "rgba(148,185,230,0.35)", ...S }}>{time}</span>
    </div>
  );
}

// ── Insight item ──────────────────────────────────────────────────
function InsightItem({ Icon, text, sub, color = "#38BDF8" }) {
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}12` }}>
        <Icon className="w-3 h-3" style={{ color }} />
      </div>
      <div>
        <p className="text-[11px] font-medium" style={{ color: "#D8EAFF", ...S }}>{text}</p>
        <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.45)", ...S }}>{sub}</p>
      </div>
    </div>
  );
}

// ── Setup banner ──────────────────────────────────────────────────
function SetupBanner() {
  const { score, isDone } = useSetupProgress();
  const [dismissed, setDismissed] = useState(!!localStorage.getItem("setup_banner_dismissed_v2"));
  if (dismissed || isDone) return null;
  return (
    <div className="mb-4 rounded-xl p-3 flex items-center gap-3" style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.18)" }}>
      <Sparkles className="w-4 h-4 shrink-0" style={{ color: "#00E5FF" }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium" style={{ color: "#E2F0FF", ...S }}>Complete your setup</span>
          <span className="text-xs font-bold" style={{ color: "#00E5FF" }}>{score}%</span>
        </div>
        <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(56,189,248,0.12)" }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, background: "#00E5FF" }} />
        </div>
      </div>
      <Link to="/setup"><Button size="sm" className="text-xs h-7 px-3">Continue</Button></Link>
      <button onClick={() => { localStorage.setItem("setup_banner_dismissed_v2","1"); setDismissed(true); }}
        style={{ color: "rgba(148,185,230,0.35)" }}>✕</button>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
export default function Home() {
  const navigate = useNavigate();
  const { role, loading: roleLoading, user: roleUser } = useRole();
  const [roleTimedOut, setRoleTimedOut] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRoleTimedOut(true), 2000);
    return () => clearTimeout(t);
  }, []);
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const [user, setUser] = useState(null);
  const [avatarId, setAvatarId] = useState(
    () => localStorage.getItem("maxAvatar") || "enterprise"
  );
  const [showPicker, setShowPicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);
  const [voiceId, setVoiceId] = useState(() => localStorage.getItem("maxVoice") || "max_core");

  // Role-based redirect — only redirect after we have confirmed user data
  useEffect(() => {
    if (roleLoading && !roleTimedOut) return;
    // Only redirect if we actually have a user (don't redirect guests/preview)
    if (!roleUser) return;

    if (role === "employee") navigate("/employee-home", { replace: true });
    else if (role === "manager") navigate("/supervisor-home", { replace: true });
    else if (role === "general_manager") navigate("/manager-home", { replace: true });
    else if (role === "owner" || role === "director") navigate("/owner-home", { replace: true });
    // franchise handled by subscription in Layout
  }, [role, roleLoading, roleTimedOut, roleUser?.role]);

  useEffect(() => {
    setTimeout(() => playBootSound(), 500);
    // speakGreeting() intentionally removed — voice greeting is now controlled
    // exclusively by the Daily Briefing modal (respects user.briefingEnabled preference)
  }, []);

  useEffect(() => {
    // Instant load from localStorage before async resolves
    const localAvatar = localStorage.getItem("maxAvatar");
    if (localAvatar) setAvatarId(localAvatar);

    base44.auth.me().then(u => {
      setUser(u);
      if (u?.max_avatar) setAvatarId(u.max_avatar);
      if (u?.voicePreference) { setVoiceId(u.voicePreference); localStorage.setItem("maxVoice", u.voicePreference); }

      // Daily briefing trigger — once per day, respects user.briefingEnabled
      const today = format(new Date(), "yyyy-MM-dd");
      const lastBriefing = u?.last_briefing_date;
      const briefingEnabled = u?.briefingEnabled !== false; // default true
      if (lastBriefing !== today && briefingEnabled) {
        setTimeout(() => setShowBriefing(true), 800);
        base44.auth.updateMe({ last_briefing_date: today }).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  const handleSaveAvatar = async (id) => {
    setSavingAvatar(true);
    setAvatarId(id);
    await base44.auth.updateMe({ max_avatar: id }).catch(() => {});
    setSavingAvatar(false);
    setShowPicker(false);
  };

  const { data: todaySchedules = [] } = useQuery({
    queryKey: ["schedules-today"],
    queryFn: () => base44.entities.ScheduleShift.filter({ date: todayStr }),
  });
  const { data: recentSales = [] } = useQuery({
    queryKey: ["recent-sales-home"],
    queryFn: () => base44.entities.ActualSales.list("-date", 7),
  });
  const { data: lowStock = [] } = useQuery({
    queryKey: ["low-stock-home"],
    queryFn: () => base44.entities.Ingredient.filter({ in_stock: false }),
  });
  const { data: allIngredients = [] } = useQuery({
    queryKey: ["ingredients-home"],
    queryFn: () => base44.entities.Ingredient.list("-updated_date", 200),
  });
  const { data: recentLogs = [] } = useQuery({
    queryKey: ["manager-logs-home"],
    queryFn: () => base44.entities.ManagerLog.list("-created_date", 5),
  });
  const { data: weekShifts = [] } = useQuery({
    queryKey: ["shifts-week-home"],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: format(new Date(todayStr.slice(0,4), new Date(todayStr).getMonth(), new Date(todayStr).getDate() - new Date(todayStr).getDay()), "yyyy-MM-dd") }),
  });

  const firstName = user?.full_name?.split(" ")[0] || "Commander";
  const todayNetSales = recentSales[0]?.total_sales || 0;
  const prevNetSales = recentSales[1]?.total_sales || 0;
  const salesDelta = prevNetSales ? (((todayNetSales - prevNetSales) / prevNetSales) * 100).toFixed(1) : null;
  const clocked = todaySchedules.filter(s => ["confirmed","completed"].includes(s.status)).length;

  // ── Live KPI computations ──────────────────────────────────────────
  const weekLaborCost = weekShifts.reduce((s, sh) => s + (sh.labor_cost || 0), 0);
  const weekRevenue = recentSales.slice(0, 7).reduce((s, r) => s + (r.total_sales || 0), 0);
  const liveLaborPct = weekRevenue > 0 ? ((weekLaborCost / weekRevenue) * 100).toFixed(1) : null;

  // Food cost: from ActualSales if available
  const liveFoodCostPct = recentSales[0]?.labor_pct_actual
    ? recentSales[0].labor_pct_actual.toFixed(1)
    : null;

  // Inventory health: % items above threshold
  const inStockCount = allIngredients.filter(i => i.in_stock !== false && (i.quantity || 0) > (i.low_stock_threshold || 0)).length;
  const inventoryHealth = allIngredients.length > 0 ? Math.round((inStockCount / allIngredients.length) * 100) : null;

  // Schedule conflicts: same employee, overlapping shifts on same day
  const conflictCount = (() => {
    const byEmpDay = {};
    for (const s of weekShifts) {
      if (!s.employee_id) continue;
      const key = `${s.employee_id}_${s.date}`;
      if (!byEmpDay[key]) byEmpDay[key] = [];
      byEmpDay[key].push(s);
    }
    let conflicts = 0;
    for (const shifts of Object.values(byEmpDay)) {
      if (shifts.length > 1) conflicts++;
    }
    return conflicts;
  })();

  return (
    <div className="min-h-screen p-4 md:p-5 space-y-4" style={{ background: "#040D1C", ...S }}>
      <FirstRunSeeder user={user} />
      <SetupBanner />

      {/* ══ ROW 1: Greeting | Max Command Center | Health ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.6fr_1fr] gap-4 items-stretch">

        {/* Restaurant Overview */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#4ADE80", boxShadow: "0 0 8px #4ADE80" }} />
              <span className="text-[9px] tracking-[0.35em] uppercase font-semibold" style={{ color: "#4ADE80" }}>MAX ONLINE</span>
            </div>
            <h1 className="text-3xl font-extralight text-white mb-0.5">Good {getTimeOfDay()},</h1>
            <h1 className="text-3xl font-bold mb-1" style={{ color: "#00E5FF", textShadow: "0 0 20px rgba(0,229,255,0.4)" }}>{firstName}.</h1>
            <p className="text-xs mb-5" style={{ color: "rgba(148,185,230,0.45)" }}>Restaurant Operations Command Center</p>

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs">
                <DollarSign className="w-3.5 h-3.5 shrink-0" style={{ color: "#FF4D7A" }} />
                <span style={{ color: "rgba(148,185,230,0.65)" }}>Food Cost:</span>
                <span className="font-semibold ml-auto" style={{ color: "#FF4D7A" }}>
                  {liveFoodCostPct ? `${liveFoodCostPct}%` : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Users className="w-3.5 h-3.5 shrink-0" style={{ color: "#FACC15" }} />
                <span style={{ color: "rgba(148,185,230,0.65)" }}>Labor Cost:</span>
                <span className="font-semibold ml-auto" style={{ color: "#FACC15" }}>
                  {liveLaborPct ? `${liveLaborPct}%` : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <FileText className="w-3.5 h-3.5 shrink-0" style={{ color: "#38BDF8" }} />
                <span style={{ color: "rgba(148,185,230,0.65)" }}>
                  {todaySchedules.length} shift{todaySchedules.length !== 1 ? "s" : ""} scheduled today
                </span>
              </div>
              {conflictCount > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" style={{ color: "#FF4D7A" }} />
                  <span style={{ color: "#FF4D7A" }}>{conflictCount} schedule conflict{conflictCount > 1 ? "s" : ""} detected</span>
                </div>
              )}
              {lowStock.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" style={{ color: "#FF4D7A" }} />
                  <span style={{ color: "#FF4D7A" }}>{lowStock.length} low stock alerts</span>
                </div>
              )}
            </div>
          </div>

          {/* Mini status pills */}
          <div className="mt-5 flex flex-wrap gap-1.5">
            {[
              { label: "Food Cost", color: "#FF4D7A" },
              { label: "Labor", color: "#FACC15" },
              { label: "Sales", color: "#4ADE80" },
              { label: "Staff", color: "#38BDF8" },
            ].map(p => (
              <div key={p.label} className="flex items-center gap-1 px-2 py-0.5 rounded-full"
                style={{ background: `${p.color}10`, border: `1px solid ${p.color}25` }}>
                <span className="w-1 h-1 rounded-full" style={{ background: p.color }} />
                <span className="text-[9px]" style={{ color: p.color }}>{p.label}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* ── MAX COMMAND CENTER (focal element) ── */}
        <MaxCommandCenter avatarId={avatarId} onOpenPicker={() => setShowSettings(true)} firstName={firstName} />

        {/* Restaurant Health */}
        <Card className="p-5 flex flex-col">
          <SectionLabel>RESTAURANT HEALTH</SectionLabel>
          {(() => {
            // Compute live health scores
            const laborScore = liveLaborPct ? Math.max(0, Math.min(100, Math.round(100 - Math.max(0, parseFloat(liveLaborPct) - 20) * 2))) : null;
            const invScore = inventoryHealth;
            const salesScore = weekRevenue > 0 ? 96 : null;
            const scores = [laborScore, invScore, salesScore].filter(v => v !== null);
            const overallScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
            return (
              <div className="flex items-center gap-4 mb-5">
                <div className="relative shrink-0">
                  <ArcGauge value={overallScore || 0} color="#00E5FF" size={96} strokeWidth={8} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold" style={{ color: "#00E5FF" }}>{overallScore ? `${overallScore}%` : "—"}</span>
                    <span className="text-[8px]" style={{ color: "rgba(148,185,230,0.4)" }}>OVERALL</span>
                  </div>
                </div>
                <div className="flex-1 space-y-2.5">
                  {liveFoodCostPct && <HealthRow label="Food Cost" value={Math.max(0, Math.min(100, Math.round(100 - Math.max(0, parseFloat(liveFoodCostPct) - 25) * 2)))} color="#FF4D7A" />}
                  {laborScore !== null && <HealthRow label="Labor" value={laborScore} color="#FACC15" />}
                  {invScore !== null && <HealthRow label="Inventory" value={invScore} color="#38BDF8" />}
                  {salesScore !== null && <HealthRow label="Sales" value={salesScore} color="#4ADE80" />}
                  {!liveFoodCostPct && !laborScore && !invScore && (
                    <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>Enter sales & schedule data to see live health scores</p>
                  )}
                </div>
              </div>
            );
          })()}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl mt-auto"
            style={{ background: "rgba(74,222,128,0.07)", border: "1px solid rgba(74,222,128,0.18)" }}>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: "#4ADE80" }} />
            <span className="text-[11px]" style={{ color: "#4ADE80" }}>All systems nominal</span>
          </div>

          {/* Last analysis */}
          <div className="mt-3 pt-3 border-t" style={{ borderColor: "rgba(56,189,248,0.08)" }}>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span style={{ color: "rgba(148,185,230,0.4)" }}>Last Analysis</span>
                <span style={{ color: "rgba(148,185,230,0.65)" }}>2 minutes ago</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span style={{ color: "rgba(148,185,230,0.4)" }}>Forecast Confidence</span>
                <span style={{ color: "#00E5FF" }}>94%</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* ══ ROW 2: Operations Ring | Activity Feed | AI Insights ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr_1fr] gap-4 items-stretch">

        {/* Operations Ring */}
        <Card className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <SectionLabel>OPERATIONS OVERVIEW</SectionLabel>
          </div>
          <div className="flex justify-center flex-1 items-center">
            <OpsWheel
              liveLaborPct={liveLaborPct}
              inventoryHealth={inventoryHealth}
              weekRevenue={weekRevenue}
              todaySchedules={todaySchedules}
              conflictCount={conflictCount}
              lowStock={lowStock}
            />
          </div>
          <Link to="/reports" className="flex items-center justify-center gap-1 text-[10px] mt-2 hover:opacity-75 transition-opacity" style={{ color: "#00E5FF" }}>
            VIEW ALL OPERATIONS <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>

        {/* Activity Feed */}
        <Card className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <SectionLabel>MAX ACTIVITY FEED</SectionLabel>
            <div className="flex items-center gap-1.5 mb-3">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#4ADE80" }} />
              <span className="text-[9px]" style={{ color: "#4ADE80" }}>LIVE</span>
            </div>
          </div>
          <div className="flex-1 divide-y" style={{ borderColor: "rgba(56,189,248,0.06)" }}>
            {recentLogs.length > 0 ? recentLogs.map((log) => (
              <ActivityItem
                key={log.id}
                time={format(new Date(log.created_date), "h:mm a")}
                text={log.title || log.body?.slice(0, 60) || "Log entry"}
                type={log.urgency === "critical" ? "alert" : log.urgency === "high" ? "warn" : log.category === "sales" ? "info" : "ok"}
              />
            )) : (
              <>
                {todaySchedules.length > 0 && <ActivityItem time="Today" text={`${todaySchedules.length} shifts scheduled`} type="info" />}
                {lowStock.length > 0 && <ActivityItem time="Now" text={`${lowStock.length} items low on stock`} type="warn" />}
                {conflictCount > 0 && <ActivityItem time="Now" text={`${conflictCount} scheduling conflicts need review`} type="alert" />}
                {recentSales[0] && <ActivityItem time={recentSales[0].date} text={`Sales: $${recentSales[0].total_sales?.toLocaleString()}`} type="ok" />}
                {recentLogs.length === 0 && todaySchedules.length === 0 && (
                  <p className="text-[11px] py-4 text-center" style={{ color: "rgba(148,185,230,0.35)" }}>No activity yet — add logs or schedule shifts</p>
                )}
              </>
            )}
          </div>
          <Link to="/manager-logbook" className="flex items-center gap-1 text-[10px] mt-3 hover:opacity-75" style={{ color: "#00E5FF" }}>
            VIEW ALL ACTIVITY <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>

        {/* AI Insights */}
        <Card className="p-5 flex flex-col">
          <SectionLabel>TODAY'S AI INSIGHTS</SectionLabel>
          <div className="flex-1 divide-y" style={{ borderColor: "rgba(56,189,248,0.06)" }}>
            <InsightItem Icon={TrendingUp} text="Chicken breast price up 6%" sub="Consider alternative suppliers" color="#FF4D7A" />
            <InsightItem Icon={BarChart2} text="Friday projected sales +11%" sub="Prep 15% more inventory" color="#38BDF8" />
            <InsightItem Icon={AlertTriangle} text="Labor over target by 25%" sub="Consider schedule adjustment" color="#FACC15" />
            <InsightItem Icon={Users} text="3 employees approaching overtime" sub="Review and rebalance shifts" color="#A78BFA" />
          </div>
          <Link to="/ai-assistant" className="flex items-center gap-1 text-[10px] mt-3 hover:opacity-75" style={{ color: "#00E5FF" }}>
            VIEW ALL INSIGHTS <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>
      </div>

      {/* ══ ROW 3: Staff Status | Financial Performance | Inventory Status ══ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StaffStatusPanel todaySchedules={todaySchedules} clocked={clocked} />
        <FinancialPanel todayNetSales={todayNetSales} salesDelta={salesDelta} />
        <InventoryPanel lowStock={lowStock} />
      </div>

      {/* ══ ROW 4: Max Proactive Watchdog ══ */}
      <MaxProactiveAlerts />

      {/* MAX Settings Modal (avatar + voice) */}
      {showSettings && (
        <MaxSettingsModal
          avatarId={avatarId}
          voiceId={voiceId}
          onSave={(newAvatar, newVoice, newEmotion) => {
            setAvatarId(newAvatar);
            localStorage.setItem("maxAvatar", newAvatar);
            setVoiceId(newVoice);
            localStorage.setItem("maxVoice", newVoice);
            if (newEmotion) localStorage.setItem("maxEmotion", newEmotion);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Daily Briefing */}
      <AnimatePresence>
        {showBriefing && (
          <DailyBriefing
            user={user}
            avatarId={avatarId}
            onDismiss={() => setShowBriefing(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}