/**
 * Scheduling — Full-screen takeover, pixel-faithful to screenshot design
 */
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfWeek } from "date-fns";
import { useScheduleData } from "@/hooks/useScheduleData";
import {
  Home, Calendar, MessageSquare, MoreHorizontal,
  Users, ShoppingBag, DollarSign, BarChart2, Settings,
  X, Zap, Repeat2, BarChart,
  Clock, AlertTriangle, ChevronLeft, TrendingDown, Upload
} from "lucide-react";
import ScheduleCommandCenter from "../components/scheduling/ScheduleCommandCenter.jsx";
import ScheduleBuilder from "../components/scheduling/ScheduleBuilder";
import TimeAttendance from "../components/scheduling/TimeAttendance";
import PublishedSchedules from "../components/scheduling/PublishedSchedules";
import ShiftMarketplace from "../components/scheduling/ShiftMarketplace";
import OpenShifts from "../components/scheduling/OpenShifts";
import TimeOffManagement from "../components/scheduling/TimeOffManagement";
import LaborReports from "../components/scheduling/LaborReports";
import AvailabilityManagement from "../components/scheduling/AvailabilityManagement";
import ScheduleTemplates from "../components/scheduling/ScheduleTemplates";
import LaborAnalytics from "../components/scheduling/LaborAnalytics";
import LaborForecasting from "../components/scheduling/LaborForecasting";
import CoverageAnalytics from "../components/scheduling/CoverageAnalytics";
import MaxScheduleSheet, { QuickActionsMenu } from "../components/scheduling/MaxScheduleSheet";
import { ALL_AVATARS, DEFAULT_AVATAR_ID } from "../lib/avatarRegistry";

const F = { fontFamily: "Inter, sans-serif" };

// Keyframes
const STYLE_ID = "sched-v3-kf";
if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) {
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
    @keyframes sv3-breathe { 0%,100%{transform:scale(1);opacity:.85} 50%{transform:scale(1.05);opacity:1} }
    @keyframes sv3-ring-out { 0%{transform:translate(-50%,-50%) scale(.6);opacity:.8} 100%{transform:translate(-50%,-50%) scale(2.4);opacity:0} }
    @keyframes sv3-spin-cw { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes sv3-spin-ccw { from{transform:rotate(0deg)} to{transform:rotate(-360deg)} }
    @keyframes sv3-glow { 0%,100%{opacity:.4} 50%{opacity:1} }
    @keyframes sv3-slide-up { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
    @keyframes sv3-shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
  `;
  document.head.appendChild(s);
}

const MORE_GROUPS = [
  { label: "People", items: [
    { id: "availability", label: "Employees",  icon: Users,       color: "#8B5CF6" },
    { id: "marketplace",  label: "Shift Pool", icon: ShoppingBag, color: "#EC4899" },
  ]},
  { label: "Finance", items: [
    { id: "forecasting",   label: "Financials", icon: DollarSign, color: "#22C55E" },
    { id: "labor-reports", label: "Reports",    icon: BarChart,   color: "#6366F1" },
  ]},
  { label: "Tools", items: [
    { id: "templates",  label: "Templates",  icon: Repeat2,   color: "#F59E0B" },
    { id: "analytics",  label: "Coverage",   icon: BarChart2, color: "#00E5FF" },
    { id: "attendance", label: "Attendance", icon: Clock,     color: "#F97316" },
    { id: "settings",   label: "Settings",   icon: Settings,  color: "#64748B" },
  ]},
];

/* ── MAX Avatar Core — Bottom Dock ──────────────────────────────── */
function MaxAvatarCore({ onTap, onLongPress, badgeCount, avatarData }) {
  const pressTimer = useRef(null);
  const didLongPress = useRef(false);
  const accent = avatarData?.accent || "#00E5FF";
  const glow = avatarData?.glow || "rgba(0,229,255,0.35)";
  const hasIssues = badgeCount > 0;
  const badgeColor = hasIssues ? "#EF4444" : "#22C55E";

  function startPress() {
    didLongPress.current = false;
    pressTimer.current = setTimeout(() => {
      didLongPress.current = true;
      onLongPress();
    }, 500);
  }
  function endPress() {
    clearTimeout(pressTimer.current);
    if (!didLongPress.current) onTap();
  }
  function cancelPress() { clearTimeout(pressTimer.current); }

  return (
    <button
      onPointerDown={startPress}
      onPointerUp={endPress}
      onPointerLeave={cancelPress}
      aria-label="Open MAX Assistant"
      className="relative flex flex-col items-center justify-center select-none"
      style={{ minWidth: 52, zIndex: 60 }}>

      {/* Badge */}
      {hasIssues && (
        <div style={{
          position: "absolute", top: -2, right: 0, zIndex: 10,
          minWidth: 16, height: 16, borderRadius: 999,
          background: badgeColor, border: "1.5px solid #04081600",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 8, fontWeight: 800, color: "#fff", padding: "0 3px",
          boxShadow: `0 0 6px ${badgeColor}88`,
        }}>
          {badgeCount > 99 ? "99+" : badgeCount}
        </div>
      )}

      {/* Pulse ring */}
      <div style={{
        position: "absolute", width: 46, height: 46,
        top: "50%", left: "50%", transform: "translate(-50%, -60%)",
        borderRadius: "50%",
        border: `1px solid ${accent}35`,
        animation: hasIssues ? "sv3-breathe 1.8s ease-in-out infinite" : "sv3-breathe 3s ease-in-out infinite",
        pointerEvents: "none",
      }}/>

      {/* Avatar image or fallback orb */}
      {avatarData?.image ? (
        <div style={{ position: "relative", width: 38, height: 38 }}>
          <img
            src={avatarData.image}
            alt={avatarData.name || "MAX"}
            style={{
              width: 38, height: 38, borderRadius: "50%", objectFit: "cover",
              border: `2px solid ${accent}70`,
              boxShadow: `0 0 0 1px ${accent}30, 0 0 14px ${glow}, 0 0 28px ${glow}60`,
              animation: hasIssues ? "sv3-breathe 2s ease-in-out infinite" : "sv3-breathe 4s ease-in-out infinite",
            }}
          />
          {/* Specular highlight */}
          <div style={{ position:"absolute",top:2,left:4,width:10,height:6,borderRadius:"50%",background:"rgba(255,255,255,0.25)",pointerEvents:"none" }}/>
        </div>
      ) : (
        <div style={{
          width: 38, height: 38, borderRadius: "50%",
          background: "radial-gradient(circle at 38% 30%, #7dd8ff 0%, #2563eb 40%, #6d28d9 75%, #1e1b4b 100%)",
          boxShadow: `0 0 0 1.5px ${accent}30, 0 0 12px ${glow}, 0 0 24px ${glow}60`,
          display: "flex", alignItems: "center", justifyContent: "center", position: "relative",
          animation: "sv3-breathe 3s ease-in-out infinite",
        }}>
          <div style={{ position:"absolute",inset:0,borderRadius:"50%",background:"radial-gradient(circle at 30% 25%, rgba(255,255,255,0.35) 0%, transparent 55%)" }}/>
          <Zap style={{ width:14,height:14,color:"#fff",filter:"drop-shadow(0 0 5px rgba(200,240,255,0.9))",position:"relative",zIndex:1 }}/>
        </div>
      )}

      <span style={{ fontSize: 8.5, fontWeight: 700, color: accent, letterSpacing: "0.06em", marginTop: 2, ...F }}>MAX</span>
    </button>
  );
}

/* ── Dock Tab ────────────────────────────────────────────────────── */
function DockTab({ icon: Icon, label, isActive, onClick, badge }) {
  return (
    <button onClick={onClick}
      className="relative flex flex-col items-center gap-0.5 py-1 transition-all active:scale-90"
      style={{ minWidth: 46 }}>
      {badge > 0 && (
        <div style={{
          position: "absolute", top: 0, right: 2,
          width: 14, height: 14, borderRadius: "50%",
          background: "#EF4444", fontSize: 7.5, fontWeight: 700, color: "#fff",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 0 6px rgba(239,68,68,0.7)", zIndex: 10,
        }}>
          {badge > 9 ? "9+" : badge}
        </div>
      )}
      <Icon style={{
        width: 18, height: 18,
        color: isActive ? "#00E5FF" : "rgba(148,185,230,0.45)",
        filter: isActive ? "drop-shadow(0 0 4px #00E5FF)" : "none",
        transition: "all 0.2s",
      }} />
      <span style={{
        fontSize: 9, fontWeight: isActive ? 600 : 400,
        color: isActive ? "#00E5FF" : "rgba(148,185,230,0.4)",
        letterSpacing: "0.02em", lineHeight: 1, ...F,
        textShadow: isActive ? "0 0 6px rgba(0,229,255,0.6)" : "none",
      }}>{label}</span>
    </button>
  );
}

/* ── More Drawer ─────────────────────────────────────────────────── */
function MoreDrawer({ onSelect, onClose }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-end"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full rounded-t-3xl overflow-hidden"
        style={{
          background: "linear-gradient(180deg, rgba(6,14,36,0.99) 0%, rgba(2,5,18,0.99) 100%)",
          border: "1px solid rgba(0,229,255,0.18)",
          borderBottom: "none",
          boxShadow: "0 -20px 60px rgba(0,229,255,0.08)",
          animation: "sv3-slide-up 0.28s cubic-bezier(0.16,1,0.3,1)",
        }}>
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 10, paddingBottom: 4 }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: "rgba(0,229,255,0.25)", boxShadow: "0 0 8px rgba(0,229,255,0.4)" }} />
        </div>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1px solid rgba(0,229,255,0.08)" }}>
          <p style={{ fontSize: 13, fontWeight: 800, color: "#E2F0FF", letterSpacing: "0.06em", ...F }}>MORE MODULES</p>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.5)" }} />
          </button>
        </div>
        <div className="px-4 py-4 pb-12 space-y-5">
          {MORE_GROUPS.map(group => (
            <div key={group.label}>
              <p style={{ fontSize: 9, fontWeight: 700, color: "rgba(148,185,230,0.3)", letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: 8, ...F }}>
                {group.label}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {group.items.map(item => (
                  <button key={item.id} onClick={() => { onSelect(item.id); onClose(); }}
                    className="flex flex-col items-center gap-2 py-3 rounded-2xl transition-all active:scale-95"
                    style={{
                      background: `linear-gradient(145deg, ${item.color}10, ${item.color}05)`,
                      border: `1px solid ${item.color}22`,
                    }}>
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                      style={{ background: `${item.color}15`, border: `1px solid ${item.color}30`, boxShadow: `0 0 10px ${item.color}20` }}>
                      <item.icon style={{ width: 17, height: 17, color: item.color, filter: `drop-shadow(0 0 4px ${item.color}80)` }} />
                    </div>
                    <span style={{ fontSize: 9, fontWeight: 600, color: "rgba(148,185,230,0.65)", textAlign: "center", ...F }}>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Sub-page top bar ────────────────────────────────────────────── */
function SubPageBar({ label, onBack, openCount }) {
  return (
    <div className="flex items-center gap-3 px-4 shrink-0" style={{
      height: 52,
      background: "rgba(2,5,18,0.96)",
      backdropFilter: "blur(32px)",
      borderBottom: "1px solid rgba(0,229,255,0.07)",
      boxShadow: "0 1px 20px rgba(0,0,0,0.5)",
    }}>
      <button onClick={onBack} className="w-8 h-8 flex items-center justify-center rounded-xl shrink-0"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)" }}>
        <ChevronLeft style={{ width: 15, height: 15, color: "rgba(148,185,230,0.65)" }} />
      </button>
      <p style={{ fontSize: 15, fontWeight: 700, color: "#F0F8FF", flex: 1, ...F }}>{label}</p>
      {openCount > 0 && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
          <AlertTriangle style={{ width: 10, height: 10, color: "#EF4444" }} />
          <span style={{ fontSize: 10, fontWeight: 700, color: "#EF4444", ...F }}>{openCount}</span>
        </div>
      )}
    </div>
  );
}

const PAGE_LABELS = {
  create: "Schedule Builder", published: "Published", "open-shifts": "Open Shifts",
  marketplace: "Shift Board", "time-off": "Time Off", availability: "Availability",
  templates: "Templates", forecasting: "Forecasting", analytics: "Coverage",
  "labor-reports": "Labor Reports", attendance: "Attendance", settings: "Settings",
};

/* ── Main ────────────────────────────────────────────────────────── */
export default function Scheduling() {
  const [activeId, setActiveId] = useState("home");
  const [showMore, setShowMore] = useState(false);
  const [showMaxSheet, setShowMaxSheet] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);

  const weekStart = useMemo(() => startOfWeek(new Date(), { weekStartsOn: 1 }), []);
  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const prevWeekStr  = format(new Date(weekStart.getTime() - 7 * 24 * 60 * 60 * 1000), "yyyy-MM-dd");

  // All schedule reads go through the compatibility layer — never direct ScheduleShift
  const { shifts } = useScheduleData({ weekStartStr, prevWeekStr, venueId: "default" });

  // Load selected avatar from ArcadeProfile
  const { data: arcadeProfiles = [] } = useQuery({
    queryKey: ["arcade-profile-sched"],
    queryFn: () => base44.entities.ArcadeProfile.filter({}),
    staleTime: 300000,
  });
  const selectedAvatarId = arcadeProfiles[0]?.active_badge || arcadeProfiles[0]?.nameplate || DEFAULT_AVATAR_ID;
  const avatarData = ALL_AVATARS.find(a => a.id === selectedAvatarId) || ALL_AVATARS.find(a => a.id === DEFAULT_AVATAR_ID);

  const openCount = shifts.filter(s => s.is_open_shift || !s.employee_name).length;
  const overtimeEmployees = useMemo(() => {
    const map = {};
    shifts.filter(s => s.employee_name).forEach(s => {
      const h = s.hours_scheduled || 0;
      map[s.employee_name] = (map[s.employee_name] || 0) + h;
    });
    return Object.entries(map).filter(([,h]) => h > 40).map(([name, hours]) => ({ name, hours }));
  }, [shifts]);

  const totalBadge = openCount + overtimeEmployees.length;

  async function handleApplyChanges(fills) {
    await Promise.all(fills.map(a => a.shift && a.employee_name
      ? base44.entities.ScheduleShift.update(a.shift.id, { employee_name: a.employee_name, is_open_shift: false })
      : Promise.resolve()
    ));
  }

  function handleQuickAction(id) {
    // All quick actions open the MAX sheet in analysis mode
    setShowMaxSheet(true);
  }

  function renderContent() {
    switch (activeId) {
      case "home":           return <ScheduleCommandCenter onNavigate={setActiveId} />;
      case "create":         return <ScheduleBuilder onBack={() => setActiveId("home")} />;
      case "published":      return <PublishedSchedules />;
      case "open-shifts":    return <OpenShifts />;
      case "marketplace":    return <ShiftMarketplace />;
      case "time-off":       return <TimeOffManagement />;
      case "availability":   return <AvailabilityManagement />;
      case "templates":      return <ScheduleTemplates />;
      case "forecasting":    return <LaborForecasting />;
      case "analytics":      return <CoverageAnalytics />;
      case "labor-reports":  return <LaborReports />;
      case "attendance":     return <TimeAttendance />;
      case "settings":       return (
        <div className="flex flex-col items-center justify-center py-24 rounded-3xl text-center"
          style={{ background: "rgba(7,17,43,0.6)", border: "1px solid rgba(100,116,139,0.2)" }}>
          <Settings style={{ width: 28, height: 28, color: "#64748B", marginBottom: 12 }} />
          <p style={{ fontSize: 18, fontWeight: 700, color: "#E2F0FF", ...F }}>Schedule Settings</p>
        </div>
      );
      default: return <ScheduleCommandCenter onNavigate={setActiveId} />;
    }
  }

  const isHome = activeId === "home";

  return (
    /* Full-screen takeover — sits on top of the Layout entirely */
    <div style={{
      position: "fixed", inset: 0, zIndex: 100,
      display: "flex", flexDirection: "column",
      background: "linear-gradient(170deg, #020915 0%, #050f28 35%, #071530 65%, #020915 100%)",
      fontFamily: "Inter, sans-serif",
      overflow: "hidden",
    }}>

      {/* Ambient glows */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0 }}>
        <div style={{ position: "absolute", top: "-15%", left: "50%", transform: "translateX(-50%)", width: "80vw", height: "55vh", background: "radial-gradient(ellipse, rgba(0,80,180,0.1) 0%, transparent 70%)", animation: "sv3-glow 7s ease-in-out infinite" }} />
        <div style={{ position: "absolute", bottom: "10%", left: "20%", width: "50vw", height: "30vh", background: "radial-gradient(ellipse, rgba(139,92,246,0.06) 0%, transparent 70%)" }} />
      </div>

      {/* Sub-page header (only when not on home, and not on create — create has its own header) */}
      {!isHome && activeId !== "create" && (
        <SubPageBar
          label={PAGE_LABELS[activeId] || "Schedule"}
          onBack={() => setActiveId("home")}
          openCount={openCount}
        />
      )}

      {/* Scrollable content */}
      <div style={{
        flex: 1,
        // Schedule Builder manages its own internal scroll — parent must not compete
        overflowY: activeId === "create" ? "hidden" : "auto",
        overflowX: "hidden",
        position: "relative", zIndex: 1,
        paddingLeft: activeId === "create" ? 0 : 16,
        paddingRight: activeId === "create" ? 0 : 16,
        paddingTop: isHome ? 16 : activeId === "create" ? 0 : 12,
        paddingBottom: activeId === "create" ? 0 : 88,
        scrollbarWidth: "none",
        // Builder needs full height to establish its flex layout
        display: activeId === "create" ? "flex" : "block",
        flexDirection: "column",
        minHeight: 0,
      }}>
        {renderContent()}
      </div>

      {/* ── BOTTOM DOCK ──────────────────────────────────────────── */}
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 150,
        background: "rgba(4,8,22,0.98)",
        backdropFilter: "blur(32px)",
        borderTop: "1px solid rgba(255,255,255,0.08)",
        paddingBottom: "max(6px, env(safe-area-inset-bottom, 6px))",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", paddingTop: 4, paddingBottom: 2, paddingLeft: 4, paddingRight: 4 }}>
          <DockTab icon={Home} label="Home" isActive={isHome} onClick={() => setActiveId("home")} />
          <DockTab icon={Calendar} label="Schedule" isActive={activeId === "create"} onClick={() => setActiveId("create")} />
          <MaxAvatarCore
            onTap={() => setShowMaxSheet(true)}
            onLongPress={() => setShowQuickActions(true)}
            badgeCount={totalBadge}
            avatarData={avatarData}
          />
          <DockTab icon={MessageSquare} label="Messages" isActive={activeId === "marketplace"} onClick={() => setActiveId("marketplace")} badge={openCount > 0 ? openCount : 0} />
          <DockTab icon={MoreHorizontal} label="More" isActive={showMore} onClick={() => setShowMore(true)} />
        </div>
      </div>

      {showMore && <MoreDrawer onSelect={id => { setActiveId(id); setShowMore(false); }} onClose={() => setShowMore(false)} />}

      {showMaxSheet && (
        <MaxScheduleSheet
          onClose={() => setShowMaxSheet(false)}
          avatarData={avatarData}
          openCount={openCount}
          overtimeEmployees={overtimeEmployees}
          conflictMap={{}}
          allShifts={shifts}
          employees={[]}
          onApplyChanges={handleApplyChanges}
        />
      )}

      {showQuickActions && (
        <QuickActionsMenu
          avatarData={avatarData}
          onSelect={handleQuickAction}
          onClose={() => setShowQuickActions(false)}
        />
      )}
    </div>
  );
}