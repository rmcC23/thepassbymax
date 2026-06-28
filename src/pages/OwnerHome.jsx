import { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { format, startOfWeek } from "date-fns";
import {
  Users, DollarSign, BarChart2, Package, TrendingUp,
  CalendarDays, Settings, ShoppingCart, Sparkles, Zap, ArrowRight,
  AlertTriangle, Utensils, X, Mic, ClipboardList,
  LayoutDashboard, ChevronRight
} from "lucide-react";
import { getAvatarById } from "@/lib/avatarRegistry";
import { speakWithMax } from "@/lib/maxVoiceEngine";
import MaxVoiceAssistant from "@/components/voice/MaxVoiceAssistant";
import MaxSettingsModal from "@/components/home/MaxSettingsModal";
import MaxAICorePicker from "@/components/home/MaxAICorePicker";
import { AI_CORES } from "@/components/home/MaxAICoreAvatar";
import OwnerSidebar from "@/components/OwnerSidebar";

const F = { fontFamily: "Inter, sans-serif" };

/* ─── CSS KEYFRAMES injected once ─────────────────────────────── */
const STYLE_ID = "owner-home-jarvis-styles";
function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = `
    @keyframes oh-spin-cw  { from { transform: rotate(0deg); }   to { transform: rotate(360deg); } }
    @keyframes oh-spin-ccw { from { transform: rotate(0deg); }   to { transform: rotate(-360deg); } }
    @keyframes oh-scan     { 0%,100%{opacity:.05} 50%{opacity:.25} }
    @keyframes oh-breathe  { 0%,100%{transform:scale(1);filter:brightness(1)} 50%{transform:scale(1.04);filter:brightness(1.18)} }
    @keyframes oh-glow-pulse { 0%,100%{opacity:.35;transform:scale(1)} 50%{opacity:.65;transform:scale(1.08)} }
    @keyframes oh-float    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
    @keyframes oh-border-flow { 0%{opacity:.25} 50%{opacity:.8} 100%{opacity:.25} }
    @keyframes oh-particle { 0%{transform:translate(0,0);opacity:0} 10%{opacity:.7} 90%{opacity:.4} 100%{transform:translate(var(--dx),var(--dy));opacity:0} }
    @keyframes oh-pulse-ring { 0%{transform:scale(.4);opacity:.6} 100%{transform:scale(2.2);opacity:0} }
    @keyframes oh-energy-pulse { 0%{opacity:.8;transform:scale(0)} 100%{opacity:0;transform:scale(1)} }
    @keyframes oh-dot-ping { 0%{transform:scale(1);opacity:.9} 50%{transform:scale(2.2);opacity:0} 100%{transform:scale(1);opacity:.9} }
    @keyframes oh-kpi-live { 0%,100%{opacity:.4} 50%{opacity:1} }
    @keyframes oh-alert-blink { 0%,100%{box-shadow:0 0 6px #FF4D7A} 50%{box-shadow:0 0 18px #FF4D7A,0 0 32px #FF4D7A80} }
    @keyframes oh-status-ping { 0%{transform:scale(1);opacity:1} 70%{transform:scale(2.5);opacity:0} 100%{transform:scale(1);opacity:0} }
    @keyframes oh-grid-drift { 0%{transform:translateY(0)} 100%{transform:translateY(40px)} }
    @keyframes oh-ray { 0%,100%{opacity:0;transform:translateX(-60%) rotate(var(--ra))} 30%,70%{opacity:.12} 50%{opacity:.22} }
    @keyframes oh-fab-ring { 0%{transform:scale(1);opacity:.7} 100%{transform:scale(1.9);opacity:0} }
    @keyframes oh-fab-wv { 0%,100%{height:6px} 50%{height:var(--mh)} }
    @keyframes oh-node-float { 0%,100%{transform:translateY(0px)} 50%{transform:translateY(-3px)} }
    @keyframes oh-reactor-halo { 0%,100%{opacity:.18;transform:scale(1)} 50%{opacity:.42;transform:scale(1.06)} }
    @keyframes oh-tile-sheen { 0%{background-position:-200% 0} 100%{background-position:300% 0} }
    @keyframes oh-ring-reactive { 0%,100%{opacity:.5;transform:scale(1)} 50%{opacity:1;transform:scale(1.04)} }
    @keyframes oh-ambient-drift { 0%{opacity:.06} 33%{opacity:.14} 66%{opacity:.08} 100%{opacity:.06} }
  `;
  document.head.appendChild(el);
}

/* ─── Floating particle component ─────────────────────────────── */
function Particles({ cx, cy, count = 28, accent = "#00E5FF" }) {
  const particles = useMemo(() => Array.from({ length: count }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const dist  = 40 + Math.random() * 180;
    // Mix accent color with a few complementary sparks
    const colors = [accent, accent, accent, "#FFFFFF", "#ffffff60"];
    return {
      id: i,
      x: cx + Math.cos(angle) * (Math.random() * 20 - 10),
      y: cy + Math.sin(angle) * (Math.random() * 20 - 10),
      dx: (Math.cos(angle) * dist).toFixed(1),
      dy: (Math.sin(angle) * dist).toFixed(1),
      size: 1 + Math.random() * 2,
      dur: 3 + Math.random() * 5,
      delay: Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  }), [cx, cy, accent]);

  return (
    <>
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full pointer-events-none"
          style={{
            width: p.size, height: p.size,
            top: p.y, left: p.x,
            background: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            "--dx": `${p.dx}px`,
            "--dy": `${p.dy}px`,
            animation: `oh-particle ${p.dur}s ${p.delay}s ease-in-out infinite`,
            zIndex: 1,
          }} />
      ))}
    </>
  );
}

/* ─── Energy pulse line from center to a node ─────────────────── */
function EnergyPulse({ cx, cy, tx, ty, color, delay }) {
  const len = Math.sqrt((tx - cx) ** 2 + (ty - cy) ** 2);
  const angle = Math.atan2(ty - cy, tx - cx) * (180 / Math.PI);
  return (
    <div className="absolute pointer-events-none" style={{ top: cy, left: cx, width: len, height: 1, transformOrigin: "0 50%", transform: `rotate(${angle}deg)`, zIndex: 2 }}>
      <div style={{
        position: "absolute", top: 0, left: 0, width: "100%", height: "100%",
        background: `linear-gradient(90deg, ${color}60 0%, ${color}00 100%)`,
        animation: `oh-energy-pulse 2.4s ${delay}s ease-out infinite`,
      }} />
    </div>
  );
}

/* ─── Max Command Sheet ────────────────────────────────────────── */
function MaxCommandSheet({ onClose, firstName, context }) {
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [query, setQuery] = useState("");

  const quickActions = [
    { icon: Mic,           label: "Voice",      color: "#00E5FF", path: null },
    { icon: BarChart2,     label: "Labor",      color: "#4ADE80", path: "/labor-dashboard" },
    { icon: CalendarDays,  label: "Schedule",   color: "#A78BFA", path: "/scheduling" },
    { icon: Package,       label: "Order",      color: "#FFB800", path: "/purchase-orders" },
    { icon: TrendingUp,    label: "Marketing",  color: "#C084FC", path: "/venue-reports" },
    { icon: ClipboardList, label: "Reports",    color: "#38BDF8", path: "/reports" },
    { icon: DollarSign,    label: "Vendors",    color: "#FF4D7A", path: "/vendors" },
    { icon: Sparkles,      label: "Menu",       color: "#FB923C", path: "/menu-builder" },
  ];

  const ask = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Max — AI OS for The Pass. Talking to ${firstName}. Context: ${context}. Direct, max 2 sentences. Q: "${query}". Max:`,
      });
      setResponse(res);
      speakWithMax(res, { voiceId: localStorage.getItem("maxVoice") || "el_adam", onEnd: () => {} });
    } catch { setResponse("Analyzing — one moment."); }
    setLoading(false);
    setQuery("");
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end"
      style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="rounded-t-3xl overflow-hidden"
        style={{ background: "linear-gradient(180deg,#050f28 0%,#03091a 100%)", border: "1px solid rgba(0,229,255,0.15)", borderBottom: "none" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(0,229,255,0.2)" }} />
        </div>
        <div className="flex items-center justify-between px-5 pb-3">
          <p className="text-sm font-bold tracking-wider" style={{ color: "#00E5FF", ...F }}>ASK MAX</p>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.06)" }}>
            <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.5)" }} />
          </button>
        </div>
        <div className="mx-4 mb-3 flex items-center gap-2 px-3 h-11 rounded-xl"
          style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.2)" }}>
          <Zap style={{ width: 14, height: 14, color: "#00E5FF", flexShrink: 0 }} />
          <input value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === "Enter" && ask()}
            placeholder="Ask MAX anything…"
            className="flex-1 bg-transparent outline-none text-xs"
            style={{ color: "#E2F0FF", caretColor: "#00E5FF", ...F }} />
          {loading
            ? <div className="flex gap-1">{[0,1,2].map(i => <span key={i} className="w-1 h-1 rounded-full animate-bounce" style={{ background: "#00E5FF", animationDelay: `${i*0.15}s` }} />)}</div>
            : <button onClick={ask} disabled={!query.trim()} className="w-6 h-6 rounded-lg flex items-center justify-center disabled:opacity-30"
                style={{ background: query.trim() ? "#00E5FF" : "rgba(0,229,255,0.1)", color: query.trim() ? "#050B1E" : "#00E5FF" }}>
                <ArrowRight style={{ width: 12, height: 12 }} />
              </button>
          }
        </div>
        {response && (
          <div className="mx-4 mb-3 px-3 py-2 rounded-xl flex items-start gap-2"
            style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.15)" }}>
            <Zap style={{ width: 12, height: 12, color: "#00E5FF", flexShrink: 0, marginTop: 2 }} />
            <p className="flex-1 text-[11px] leading-relaxed" style={{ color: "#D8EAFF", ...F }}>{response}</p>
            <button onClick={() => setResponse(null)} style={{ color: "rgba(148,185,230,0.35)", fontSize: 10 }}>✕</button>
          </div>
        )}
        <div className="grid grid-cols-4 gap-2 px-4 pb-8">
          {quickActions.map((a, i) => {
            const inner = (
              <div className="flex flex-col items-center gap-1 py-2.5 rounded-xl" style={{ background: `${a.color}08`, border: `1px solid ${a.color}20` }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${a.color}15` }}>
                  <a.icon style={{ color: a.color, width: 14, height: 14 }} />
                </div>
                <p className="text-[8px] text-center leading-tight px-0.5" style={{ color: "#C8DDF5", ...F }}>{a.label}</p>
              </div>
            );
            return a.path
              ? <Link key={i} to={a.path} onClick={onClose}>{inner}</Link>
              : <button key={i} onClick={onClose} className="w-full">{inner}</button>;
          })}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════ */
export default function OwnerHome() {
  const [user, setUser] = useState(null);
  const [venueName, setVenueName] = useState("My Restaurant");
  const [avatarId, setAvatarId] = useState(() => localStorage.getItem("maxAvatar") || "aicore_holo");
  const [showSettings, setShowSettings] = useState(false);
  const [showAICorePicker, setShowAICorePicker] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [showCommandSheet, setShowCommandSheet] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const orbitRef = useRef(null);
  const [orbitW, setOrbitW] = useState(0);

  useEffect(() => { injectStyles(); }, []);

  const today = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  useEffect(() => {
    base44.entities.Venue.list("-created_date", 1).then(venues => {
      if (venues?.[0]?.name) setVenueName(venues[0].name);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!orbitRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const e of entries) setOrbitW(e.contentRect.width);
    });
    ro.observe(orbitRef.current);
    return () => ro.disconnect();
  }, []);

  const { data: allSales = [] } = useQuery({ queryKey: ["owner-all-sales"], queryFn: () => base44.entities.DailySales.list("-date", 60) });
  const { data: attendance = [] } = useQuery({ queryKey: ["owner-att", today], queryFn: () => base44.entities.Attendance.filter({ date: today }) });
  const { data: lowStock = [] } = useQuery({
    queryKey: ["owner-lowstock"],
    queryFn: async () => {
      const all = await base44.entities.Ingredient.list();
      return all.filter(i => i.quantity !== undefined && i.low_stock_threshold && i.quantity <= i.low_stock_threshold);
    },
  });

  const firstName = user?.full_name?.split(" ")[0] || "Owner";
  const av = getAvatarById(avatarId);
  // Derive accent from AI_CORES registry first (more accurate), fall back to avatar registry
  const aiCoreData = AI_CORES.find(c => c.id === avatarId);
  const accent = aiCoreData?.accent || av?.accent || "#00E5FF";

  const todaySales = allSales.filter(s => s.date === today).reduce((a, s) => a + (s.total_sales || 0), 0);
  const weeklySales = allSales.filter(s => s.date >= weekStart).reduce((a, s) => a + (s.total_sales || 0), 0);
  const prevWeekStart = format(new Date(new Date(weekStart).getTime() - 7 * 86400000), "yyyy-MM-dd");
  const prevWeeklySales = allSales.filter(s => s.date >= prevWeekStart && s.date < weekStart).reduce((a, s) => a + (s.total_sales || 0), 0);
  const weekDelta = prevWeeklySales > 0 ? (((weeklySales - prevWeeklySales) / prevWeeklySales) * 100).toFixed(1) : null;
  const laborCost = attendance.reduce((s, a) => s + (a.total_pay || 0), 0);
  const laborPct = todaySales > 0 ? ((laborCost / todaySales) * 100).toFixed(1) : null;
  const alertCount = (lowStock.length > 0 ? 1 : 0) + (laborPct && parseFloat(laborPct) > 35 ? 1 : 0);
  const fmt = (n) => n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n)}`;

  const maxContext = `Weekly: ${fmt(weeklySales)}${weekDelta ? ` (${weekDelta > 0 ? "+" : ""}${weekDelta}%)` : ""}. Today: ${fmt(todaySales)}. Labor: ${laborPct || "—"}%. Low stock: ${lowStock.length}.`;

  /* ── Orbital geometry ──────────────────────────────────────────── */
  const NW = orbitW > 0 ? Math.max(76, Math.min(96, orbitW * 0.22)) : 88;
  const R  = orbitW > 0 ? (orbitW / 2) - NW / 2 - 8 : 140;
  const cy = R + NW / 2 + 16;
  const cx = orbitW > 0 ? orbitW / 2 : 195;
  const AW = Math.max(110, Math.min(150, R * 0.72));
  const orbitH = cy + R + NW / 2 + 16;

  const nodeAngles = [270, 210, 330, 150, 30, 90];
  const nodeData = [
    { icon: BarChart2,    label: "Sales",      sub: "View Sales",     color: "#00E5FF", path: "/daily-sales" },
    { icon: ShoppingCart, label: "Purchasing", sub: "Place Orders",   color: "#FF4D7A", path: "/purchase-orders" },
    { icon: Users,        label: "Labor",      sub: "Manage Team",    color: "#38BDF8", path: "/labor-dashboard", alert: laborPct && parseFloat(laborPct) > 35 ? "!" : null },
    { icon: CalendarDays, label: "Scheduling", sub: "Build Schedule", color: "#A78BFA", path: "/scheduling" },
    { icon: Package,      label: "Inventory",  sub: "Order Stock",    color: "#FFB800", path: "/inventory", alert: lowStock.length > 0 ? lowStock.length : null },
    { icon: TrendingUp,   label: "Marketing",  sub: "Create Campaign",color: "#C084FC", path: "/venue-reports" },
  ];

  const nodes = nodeData.map((n, i) => {
    const rad = (nodeAngles[i] * Math.PI) / 180;
    return { ...n, top: cy + Math.sin(rad) * R - NW / 2, left: cx + Math.cos(rad) * R - NW / 2 };
  });

  const iconSize = Math.max(20, NW * 0.26);

  /* node centers for energy pulses */
  const nodeCenters = nodes.map(n => ({ x: n.left + NW / 2, y: n.top + NW / 2, color: n.color }));

  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", overflow: "hidden", background: "linear-gradient(170deg,#020810 0%,#030c1c 50%,#01060f 100%)", ...F, position: "relative" }}>

      {/* ── BACKGROUND: animated grid + light rays + core ambient glow ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
        {/* Grid */}
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.04 }}>
          <defs>
            <pattern id="ohgrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke={accent} strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ohgrid)"
            style={{ animation: "oh-grid-drift 8s linear infinite" }} />
        </svg>
        {/* Light rays — colored by active core */}
        {[15, 45, 75, 105, 135].map((ra, i) => (
          <div key={i} className="absolute" style={{
            top: "10%", left: "50%", width: "200%", height: "3px",
            background: `linear-gradient(90deg, transparent, ${accent}12, transparent)`,
            transformOrigin: "0 50%",
            "--ra": `${ra}deg`,
            animation: `oh-ray ${7 + i * 1.3}s ${i * 1.2}s ease-in-out infinite`,
          }} />
        ))}
        {/* Core ambient environmental glow — shifts per core */}
        <div style={{
          position: "absolute", inset: 0,
          background: `radial-gradient(ellipse 70% 55% at 50% 55%, ${accent}0E 0%, transparent 65%)`,
          animation: "oh-ambient-drift 6s ease-in-out infinite",
          transition: "background 1.2s ease",
        }} />
        {/* Secondary deep glow */}
        <div style={{
          position: "absolute", inset: 0,
          background: `radial-gradient(ellipse 40% 35% at 50% 52%, ${accent}08 0%, transparent 55%)`,
          animation: "oh-reactor-halo 4s ease-in-out infinite",
        }} />
      </div>

      {/* ── HEADER ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between shrink-0 px-4 relative"
        style={{ height: 64, background: "rgba(2,7,20,0.98)", borderBottom: "1px solid rgba(0,229,255,0.1)", zIndex: 10,
          boxShadow: "0 1px 20px rgba(0,229,255,0.05)" }}>
        <div>
          <p style={{ fontSize: 20, fontWeight: 900, letterSpacing: "0.06em", color: "#FFFFFF", lineHeight: 1.15, ...F,
            textShadow: "0 0 20px rgba(255,255,255,0.15)" }}>THE PASS</p>
          <p style={{ fontSize: 10, letterSpacing: "0.12em", color: "rgba(148,185,230,0.5)", ...F }}>Powered by <span style={{ color: "#00E5FF", fontWeight: 700, textShadow: "0 0 8px #00E5FF80" }}>MAX</span></p>
        </div>
        {/* Center status */}
        <div className="flex flex-col items-center gap-0.5">
          <div className="flex items-center gap-1.5 relative">
            {/* Ping ring behind dot */}
            <div className="absolute w-2 h-2 rounded-full" style={{ background: "#4ADE80", animation: "oh-status-ping 2s ease-out infinite", left: 0, top: 0 }} />
            <span className="w-2 h-2 rounded-full relative z-10" style={{ background: "#4ADE80", boxShadow: "0 0 8px #4ADE80, 0 0 16px #4ADE8060" }} />
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "#4ADE80", ...F, textShadow: "0 0 10px #4ADE8080" }}>MAX ONLINE</span>
          </div>
          <p style={{ fontSize: 10, color: "#E2F0FF", fontWeight: 600, ...F }}>{venueName}</p>
          <p style={{ fontSize: 9, color: "rgba(148,185,230,0.45)", ...F }}>{format(new Date(), "EEE, MMM d · h:mm a")}</p>
        </div>
        {/* Menu button */}
        <button onClick={() => setShowMobileMenu(true)}
          className="flex flex-col items-center justify-center gap-1 rounded-xl"
          style={{ width: 40, height: 40, background: "rgba(0,229,255,0.09)", border: "1px solid rgba(0,229,255,0.25)",
            boxShadow: "0 0 12px rgba(0,229,255,0.12)" }}>
          {[14, 10, 14].map((w, i) => <div key={i} style={{ width: w, height: 2, borderRadius: 2, background: "#00E5FF" }} />)}
        </button>
      </div>

      {/* ── KPI ROW ─────────────────────────────────────────────────── */}
      <div className="shrink-0 flex items-stretch gap-0 px-3 py-2 relative" style={{ zIndex: 10, background: "rgba(2,7,20,0.5)" }}>
        <div className="flex items-stretch gap-2 flex-1 overflow-hidden rounded-2xl p-2.5"
          style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.12)",
            boxShadow: "inset 0 1px 0 rgba(0,229,255,0.08), 0 4px 20px rgba(0,0,0,0.3)" }}>

          {/* Revenue */}
          <Link to="/daily-sales" className="flex flex-col justify-center flex-1 min-w-0 px-2 py-1 rounded-xl"
            style={{ borderRight: "1px solid rgba(0,229,255,0.08)" }}>
            <div className="flex items-center gap-1 mb-0.5">
              <TrendingUp style={{ width: 10, height: 10, color: "#4ADE80" }} />
              <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.12em", color: "#4ADE80", textTransform: "uppercase", ...F }}>REVENUE</span>
              {/* live dot */}
              <span className="w-1 h-1 rounded-full ml-auto" style={{ background: "#4ADE80", animation: "oh-kpi-live 1.8s ease-in-out infinite" }} />
            </div>
            <p style={{ fontSize: 16, fontWeight: 900, color: "#E8F4FF", lineHeight: 1, ...F, textShadow: "0 0 12px rgba(255,255,255,0.1)" }}>{fmt(weeklySales)}</p>
            <p style={{ fontSize: 8.5, color: weekDelta && parseFloat(weekDelta) < 0 ? "#FF4D7A" : "#4ADE80", lineHeight: 1.3, ...F }}>
              {weekDelta ? `${parseFloat(weekDelta) > 0 ? "+" : ""}${weekDelta}%` : "—"}
              <span style={{ color: "rgba(148,185,230,0.4)", marginLeft: 3 }}>vs last week</span>
            </p>
          </Link>

          {/* Labor */}
          <Link to="/labor-dashboard" className="flex flex-col justify-center flex-1 min-w-0 px-2 py-1 rounded-xl"
            style={{ borderRight: "1px solid rgba(0,229,255,0.08)" }}>
            <div className="flex items-center gap-1 mb-0.5">
              <Users style={{ width: 10, height: 10, color: "#A78BFA" }} />
              <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.12em", color: "#A78BFA", textTransform: "uppercase", ...F }}>LABOR</span>
              <span className="w-1 h-1 rounded-full ml-auto" style={{ background: "#A78BFA", animation: "oh-kpi-live 2.2s .4s ease-in-out infinite" }} />
            </div>
            <p style={{ fontSize: 16, fontWeight: 900, color: "#E8F4FF", lineHeight: 1, ...F }}>{laborPct ? `${laborPct}%` : "—"}</p>
            <p style={{ fontSize: 8.5, color: laborPct && parseFloat(laborPct) <= 35 ? "#4ADE80" : "#FF4D7A", lineHeight: 1.3, ...F }}>
              {laborPct && parseFloat(laborPct) <= 35 ? "On Target" : "Over"}
            </p>
          </Link>

          {/* Food Cost */}
          <Link to="/food-cost-dashboard" className="flex flex-col justify-center flex-1 min-w-0 px-2 py-1 rounded-xl"
            style={{ borderRight: "1px solid rgba(0,229,255,0.08)" }}>
            <div className="flex items-center gap-1 mb-0.5">
              <Utensils style={{ width: 10, height: 10, color: "#C084FC" }} />
              <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.12em", color: "#C084FC", textTransform: "uppercase", ...F }}>FOOD COST</span>
              <span className="w-1 h-1 rounded-full ml-auto" style={{ background: "#C084FC", animation: "oh-kpi-live 2s .8s ease-in-out infinite" }} />
            </div>
            <p style={{ fontSize: 16, fontWeight: 900, color: "#E8F4FF", lineHeight: 1, ...F }}>—</p>
            <p style={{ fontSize: 8.5, color: "rgba(148,185,230,0.4)", lineHeight: 1.3, ...F }}>Target 28%</p>
          </Link>

          {/* Alerts */}
          <Link to="/reports" className="flex flex-col justify-center flex-1 min-w-0 px-2 py-1 rounded-xl">
            <div className="flex items-center gap-1 mb-0.5">
              <AlertTriangle style={{ width: 10, height: 10, color: alertCount > 0 ? "#FF4D7A" : "#4ADE80",
                animation: alertCount > 0 ? "oh-kpi-live 0.9s ease-in-out infinite" : "none" }} />
              <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.12em", color: alertCount > 0 ? "#FF4D7A" : "#4ADE80", textTransform: "uppercase", ...F }}>ALERTS</span>
            </div>
            <p style={{ fontSize: 16, fontWeight: 900, color: "#E8F4FF", lineHeight: 1, ...F }}>{alertCount}</p>
            <p style={{ fontSize: 8.5, color: alertCount > 0 ? "#FF4D7A" : "#4ADE80", lineHeight: 1.3, ...F,
              animation: alertCount > 0 ? "oh-kpi-live 1s ease-in-out infinite" : "none" }}>
              {alertCount > 0 ? "Needs attention" : "All clear"}
            </p>
          </Link>

          <div className="flex items-center px-1">
            <ChevronRight style={{ width: 12, height: 12, color: "rgba(148,185,230,0.2)" }} />
          </div>
        </div>
      </div>

      {/* ── COMMAND CENTER ──────────────────────────────────────────── */}
      <div ref={orbitRef} className="relative shrink-0 overflow-hidden"
        style={{ height: orbitH > 0 ? orbitH : 440, width: "100%", zIndex: 5 }}>
        {orbitW > 0 && (
          <>
            {/* Reactor environmental halo — large diffuse glow behind center */}
            <div className="absolute pointer-events-none rounded-full"
              style={{
                width: R * 2.6, height: R * 2.6,
                top: cy - R * 1.3, left: cx - R * 1.3,
                background: `radial-gradient(circle, ${accent}12 0%, ${accent}05 40%, transparent 70%)`,
                animation: "oh-reactor-halo 4s ease-in-out infinite",
              }} />

            {/* Particles — colored by active core */}
            <Particles cx={cx} cy={cy} count={24} accent={accent} />

            {/* ── HOLOGRAPHIC RINGS — core-colored, multi-speed ── */}
            {/* Inner rings CW */}
            {[0.45, 0.58, 0.72].map((scale, i) => (
              <div key={`icw${i}`} className="absolute rounded-full pointer-events-none"
                style={{
                  width: R * scale * 2, height: R * scale * 2,
                  top: cy - R * scale, left: cx - R * scale,
                  border: `1px solid ${accent}${["30","20","12"][i]}`,
                  animation: `oh-spin-cw ${[20, 14, 9][i]}s linear infinite`,
                  boxShadow: `0 0 8px ${accent}10 inset`,
                }}>
                {[0,60,120,180,240,300].map(deg => (
                  <div key={deg} className="absolute" style={{
                    width: 3, height: 3, borderRadius: "50%",
                    background: `${accent}${["88","60","40"][i]}`,
                    top: "50%", left: "50%",
                    transform: `rotate(${deg}deg) translateY(-${R * scale}px) translate(-50%,-50%)`,
                  }} />
                ))}
              </div>
            ))}

            {/* Outer rings CCW — reactive ring animation */}
            {[1.0, 1.15, 1.28].map((scale, i) => (
              <div key={`occw${i}`} className="absolute rounded-full pointer-events-none"
                style={{
                  width: R * scale * 2, height: R * scale * 2,
                  top: cy - R * scale, left: cx - R * scale,
                  border: `1px solid ${accent}${["20","12","08"][i]}`,
                  animation: `oh-spin-ccw ${[30, 22, 16][i]}s linear infinite`,
                }} />
            ))}

            {/* Scanning sweep — core color */}
            <div className="absolute rounded-full pointer-events-none overflow-hidden"
              style={{ width: R * 2, height: R * 2, top: cy - R, left: cx - R }}>
              <div style={{
                position: "absolute", inset: 0, borderRadius: "50%",
                background: `conic-gradient(from 0deg, transparent 0deg, ${accent}18 30deg, transparent 60deg)`,
                animation: "oh-spin-cw 4s linear infinite",
              }} />
            </div>

            {/* Main spinning arc — core color */}
            <div className="absolute rounded-full pointer-events-none"
              style={{ width: R * 2, height: R * 2, top: cy - R, left: cx - R,
                border: "2px solid transparent",
                borderTopColor: `${accent}CC`,
                borderRightColor: `${accent}30`,
                animation: "oh-spin-cw 10s linear infinite",
                filter: `drop-shadow(0 0 6px ${accent}80)` }} />

            {/* Counter-rotating accent arc */}
            <div className="absolute rounded-full pointer-events-none"
              style={{ width: R * 1.18 * 2, height: R * 1.18 * 2,
                top: cy - R * 1.18, left: cx - R * 1.18,
                border: "1.5px solid transparent",
                borderBottomColor: `${accent}60`,
                borderLeftColor: `${accent}18`,
                animation: "oh-spin-ccw 18s linear infinite" }} />

            {/* Outer halo ring — reactive, pulses */}
            <div className="absolute rounded-full pointer-events-none"
              style={{ width: R * 1.35 * 2, height: R * 1.35 * 2,
                top: cy - R * 1.35, left: cx - R * 1.35,
                border: `1px solid ${accent}15`,
                animation: "oh-ring-reactive 5s ease-in-out infinite" }} />

            {/* Energy pulses from center to nodes */}
            {nodeCenters.map((nc, i) => (
              <EnergyPulse key={i} cx={cx} cy={cy} tx={nc.x} ty={nc.y} color={nc.color} delay={i * 0.4} />
            ))}

            {/* Node glow dots on orbit path */}
            {nodeAngles.map((deg, i) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <div key={i} className="absolute pointer-events-none"
                  style={{
                    width: 8, height: 8,
                    top: cy + Math.sin(rad) * R - 4,
                    left: cx + Math.cos(rad) * R - 4,
                    zIndex: 5,
                  }}>
                  {/* ping ring */}
                  <div style={{
                    position: "absolute", inset: -2, borderRadius: "50%",
                    background: nodeData[i].color,
                    animation: `oh-dot-ping 2.5s ${i * 0.4}s ease-out infinite`,
                    opacity: 0,
                  }} />
                  <div style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: nodeData[i].color,
                    boxShadow: `0 0 10px ${nodeData[i].color}, 0 0 20px ${nodeData[i].color}60`,
                  }} />
                </div>
              );
            })}

            {/* ── AVATAR — core color drives all surrounding effects ── */}
            {(() => {
              const aiCore = AI_CORES.find(c => c.id === avatarId);
              const CoreComp = aiCore?.component;
              return (
                <div className="absolute cursor-pointer" onClick={() => setShowAICorePicker(true)}
                  style={{ width: AW, height: AW, top: cy - AW / 2, left: cx - AW / 2, zIndex: 20,
                    display: "flex", alignItems: "center", justifyContent: "center" }}>

                  {/* Pulsing energy field — core accent */}
                  <div className="absolute rounded-full pointer-events-none"
                    style={{ inset: -32, background: `radial-gradient(circle, ${accent}22 0%, ${accent}08 45%, transparent 65%)`, animation: "oh-glow-pulse 3s ease-in-out infinite" }} />

                  {/* Expanding pulse rings */}
                  {[0, 0.8, 1.6].map(delay => (
                    <div key={delay} className="absolute rounded-full pointer-events-none"
                      style={{ inset: -12, border: `1px solid ${accent}60`, animation: `oh-pulse-ring 3s ${delay}s ease-out infinite` }} />
                  ))}

                  {CoreComp ? (
                    /* AI Core visual */
                    <CoreComp size={AW} accent={aiCore.accent} />
                  ) : (
                    /* Image avatar fallback */
                    <>
                      <div className="absolute rounded-full pointer-events-none"
                        style={{ inset: -10, border: `1.5px solid ${accent}60`, boxShadow: `0 0 30px ${accent}40, 0 0 60px ${accent}20`, animation: "oh-border-flow 3s ease-in-out infinite" }} />
                      <div className="absolute rounded-full pointer-events-none"
                        style={{ inset: -4, border: `1px solid ${accent}30` }} />
                      <div className="w-full h-full rounded-full overflow-hidden"
                        style={{ border: `2.5px solid ${accent}80`, boxShadow: `0 0 40px ${accent}50, 0 0 80px ${accent}20`, animation: "oh-breathe 4s ease-in-out infinite" }}>
                        <img src={av?.image} alt="MAX" className="w-full h-full object-cover" />
                      </div>
                      <div className="absolute rounded-full pointer-events-none"
                        style={{ top: 0, left: "15%", width: "70%", height: "40%", background: `radial-gradient(ellipse, rgba(255,255,255,0.08) 0%, transparent 70%)`, borderRadius: "50%" }} />
                    </>
                  )}
                </div>
              );
            })()}

            {/* ── 6 Command Nodes ── */}
            {nodes.map((n, i) => (
              <Link key={i} to={n.path} className="absolute"
                style={{ top: n.top, left: n.left, width: NW, height: NW, zIndex: 10 }}>
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 rounded-2xl active:scale-95 relative overflow-hidden"
                  style={{
                    background: `linear-gradient(145deg, rgba(5,14,36,0.95) 0%, rgba(3,9,24,0.98) 100%)`,
                    border: `1px solid ${n.color}40`,
                    boxShadow: `0 0 20px ${n.color}18, 0 0 6px ${accent}08, inset 0 1px 0 rgba(255,255,255,0.05)`,
                    animation: `oh-node-float ${3.5 + i * 0.4}s ${i * 0.3}s ease-in-out infinite`,
                    transition: "box-shadow 1s ease",
                  }}>

                  {/* Holographic tile sheen sweep */}
                  <div className="absolute inset-0 pointer-events-none rounded-2xl"
                    style={{
                      background: `linear-gradient(105deg, transparent 30%, ${accent}10 50%, transparent 70%)`,
                      backgroundSize: "300% 100%",
                      animation: `oh-tile-sheen ${9 + i * 2}s ${i * 1.4}s linear infinite`,
                    }} />

                  {/* Animated border sweep */}
                  <div className="absolute inset-0 rounded-2xl pointer-events-none overflow-hidden">
                    <div style={{
                      position: "absolute", inset: 0,
                      background: `conic-gradient(from ${i * 60}deg, transparent 340deg, ${n.color}30 360deg, transparent 20deg)`,
                      animation: `oh-spin-cw ${12 + i}s linear infinite`,
                    }} />
                  </div>

                  {/* Top highlight line */}
                  <div className="absolute top-0 left-4 right-4 h-px rounded-full pointer-events-none"
                    style={{ background: `linear-gradient(90deg, transparent, ${n.color}60, transparent)`,
                      animation: `oh-border-flow ${2 + i * 0.3}s ease-in-out infinite` }} />

                  {n.alert && (
                    <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center z-20"
                      style={{ background: "#FF4D7A",
                        animation: "oh-alert-blink 1.5s ease-in-out infinite" }}>
                      <span style={{ fontSize: 9, fontWeight: 700, color: "white" }}>{n.alert}</span>
                    </div>
                  )}

                  <div className="rounded-xl flex items-center justify-center"
                    style={{ width: NW * 0.44, height: NW * 0.44,
                      background: `${n.color}18`,
                      border: `1px solid ${n.color}35`,
                      boxShadow: `0 0 12px ${n.color}20`,
                      animation: `oh-glow-pulse ${3 + i * 0.5}s ${i * 0.2}s ease-in-out infinite` }}>
                    <n.icon style={{ color: n.color, width: iconSize, height: iconSize,
                      filter: `drop-shadow(0 0 4px ${n.color})` }} />
                  </div>

                  <p style={{ fontSize: Math.max(10, NW * 0.138), fontWeight: 700, color: "#D8EAFF", textAlign: "center", lineHeight: 1, ...F,
                    textShadow: `0 0 8px ${n.color}40` }}>{n.label}</p>
                  <p style={{ fontSize: Math.max(8, NW * 0.105), color: `${n.color}90`, textAlign: "center", lineHeight: 1, ...F }}>{n.sub}</p>
                </div>
              </Link>
            ))}
          </>
        )}
      </div>

      {/* ── SPACER ── */}
      <div style={{ flex: "1 1 0", minHeight: 0 }} />

      {/* ── BOTTOM NAV ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-around shrink-0 relative"
        style={{ height: 56, background: "rgba(2,7,20,0.98)", borderTop: "1px solid rgba(0,229,255,0.1)",
          boxShadow: "0 -1px 20px rgba(0,0,0,0.5)", zIndex: 10 }}>
        {/* Top glow line */}
        <div className="absolute top-0 left-[10%] right-[10%] h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.3), transparent)" }} />
        {[
          { icon: LayoutDashboard, label: "DASHBOARD",  path: "/owner-home", active: true },
          { icon: DollarSign,      label: "FINANCIALS", path: "/profit-loss" },
          { icon: Users,           label: "EMPLOYEES",  path: "/team" },
          { icon: Settings,        label: "SETTINGS",   onClick: () => setShowAICorePicker(true) },
          { icon: Sparkles,        label: "MAX",        path: "/ai-assistant" },
        ].map(({ icon: Icon, label, path, onClick, active }, i) => {
          const el = (
            <div className="flex flex-col items-center gap-0.5 py-1.5 px-2">
              <Icon style={{ width: 19, height: 19, color: active ? "#00E5FF" : "rgba(148,185,230,0.4)",
                filter: active ? "drop-shadow(0 0 6px #00E5FF)" : "none" }} />
              <span style={{ fontSize: 7.5, letterSpacing: "0.07em", color: active ? "#00E5FF" : "rgba(148,185,230,0.3)", fontWeight: active ? 700 : 500, ...F }}>{label}</span>
              {active && <div style={{ width: 18, height: 2, borderRadius: 1, background: "#00E5FF", marginTop: 1,
                boxShadow: "0 0 8px #00E5FF" }} />}
            </div>
          );
          return onClick
            ? <button key={i} onClick={onClick}>{el}</button>
            : <Link key={i} to={path}>{el}</Link>;
        })}
      </div>

      {/* ── ASK MAX FAB ────────────────────────────────────────────── */}
      <button onClick={() => setShowCommandSheet(true)}
        className="fixed z-40 flex items-center justify-center rounded-full active:scale-95 transition-transform"
        style={{ width: 52, height: 52, bottom: 65, right: 14,
          background: "transparent",
          border: "2px solid #00E5FF",
          boxShadow: "0 0 20px rgba(0,229,255,0.5), 0 0 40px rgba(0,229,255,0.2)" }}>
        {/* Expanding ring pulses */}
        {[0, 0.7, 1.4].map(d => (
          <div key={d} className="absolute inset-0 rounded-full pointer-events-none"
            style={{ border: "1px solid rgba(0,229,255,0.6)",
              animation: `oh-fab-ring 2.1s ${d}s ease-out infinite` }} />
        ))}
        {/* Waveform bars */}
        <div className="flex items-center gap-0.5 relative z-10">
          {[6, 11, 17, 11, 6].map((mh, i) => (
            <div key={i} className="rounded-full" style={{
              width: 2.5,
              "--mh": `${mh}px`,
              height: 6,
              background: "#00E5FF",
              boxShadow: "0 0 4px #00E5FF",
              animation: `oh-fab-wv 0.8s ${i * 0.12}s ease-in-out infinite`,
            }} />
          ))}
        </div>
      </button>

      {/* ── MOBILE MENU DRAWER ──────────────────────────────────────── */}
      {showMobileMenu && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowMobileMenu(false)} />
          <div className="absolute left-0 top-0 bottom-0 flex flex-col" style={{ width: 280, borderRight: "1px solid rgba(56,189,248,0.15)" }}>
            <OwnerSidebar onLinkClick={() => setShowMobileMenu(false)} />
          </div>
        </div>
      )}

      {/* ── MODALS ───────────────────────────────────────────────────── */}
      {showCommandSheet && (
        <MaxCommandSheet onClose={() => setShowCommandSheet(false)} firstName={firstName} context={maxContext} />
      )}
      {showAICorePicker && (
        <MaxAICorePicker
          currentId={avatarId}
          onSave={(id) => { setAvatarId(id); }}
          onClose={() => setShowAICorePicker(false)} />
      )}
      {showSettings && (
        <MaxSettingsModal avatarId={avatarId} voiceId={localStorage.getItem("maxVoice") || "el_adam"}
          onSave={(a, v, e) => { setAvatarId(a); localStorage.setItem("maxAvatar", a); localStorage.setItem("maxVoice", v); if (e) localStorage.setItem("maxEmotion", e); }}
          onClose={() => setShowSettings(false)} />
      )}
      {voiceOpen && (
        <MaxVoiceAssistant firstName={firstName} avatarId={avatarId}
          voiceId={localStorage.getItem("maxVoice") || "el_adam"}
          emotion={localStorage.getItem("maxEmotion") || "professional"}
          onClose={() => setVoiceOpen(false)} />
      )}
    </div>
  );
}