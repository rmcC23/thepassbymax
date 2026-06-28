import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import {
  LayoutDashboard, CalendarDays, Users, ClipboardList, BookOpen,
  DollarSign, FileText, TrendingUp, BarChart2, Package, ShoppingCart,
  Truck, ShoppingBag, Sparkles, Mic, Brain, Settings, LogOut,
  ChevronDown, ChevronRight, Building2, Shield, CreditCard,
  Bell, UserPlus, AlertTriangle, Heart, CalendarOff, ScrollText,
  CheckSquare, Trash2, Thermometer, Salad, Receipt, Wine, Target,
  PieChart, FlaskConical, Plug, Star, GraduationCap, CalendarCheck,
  Wrench, UtensilsCrossed, Repeat2, TimerIcon, Video,
  Megaphone, Activity, Zap, Cpu, Home, Target as TargetIcon,
  MessageSquare, ShoppingBag as ShoppingBagIcon, Store
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRole } from "@/hooks/useRole";

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";

const FAVORITE_PATHS = ["/", "/scheduling", "/tasks-checklists", "/food-cost-dashboard", "/order-guide", "/ai-assistant"];

const NAV_STRUCTURE = ({ canViewFinancials, canManageInventory, canViewTeamInfo, canViewLaborData, isAdmin }) => [
  {
    id: "max-command",
    label: "⚡ MAX COMMAND CENTER",
    color: "#00E5FF",
    isCommandCenter: true,
    items: [
      { path: "/max-command-center", label: "Command Center", icon: Zap },
      { path: "/ai-assistant", label: "Ask Max", icon: Sparkles },
      { path: "/voice-assistant", label: "Voice Assistant", icon: Mic },
      { path: "/notifications", label: "Notifications", icon: Bell },
    ]
  },
  {
    id: "home",
    label: "HOME",
    color: "#00E5FF",
    items: [
      { path: "/", label: "Dashboard", icon: Home },
      { path: "/manager-dashboard", label: "Operations Center", icon: Cpu },
      { path: "/reports", label: "Reports", icon: BarChart2 },
    ]
  },
  {
    id: "daily-ops",
    label: "DAILY OPERATIONS",
    color: "#38BDF8",
    items: [
      { path: "/scheduling", label: "Scheduling", icon: CalendarDays },
      { path: "/team", label: "Staff", icon: Users },
      { path: "/tasks-checklists", label: "Tasks", icon: CheckSquare },
      { path: "/daily-checklists", label: "Checklists", icon: ClipboardList },
      { path: "/manager-logbook", label: "Logbook", icon: FileText },
      { path: "/clock-in", label: "Clock In / Out", icon: TimerIcon },
      { path: "/shift-swaps", label: "Shift Swaps", icon: Repeat2 },
      ...(canViewTeamInfo ? [{ path: "/staff-availability", label: "Availability", icon: CalendarCheck }] : []),
      { path: "/end-of-shift", label: "End of Shift", icon: Activity },
    ]
  },
  {
    id: "financials",
    label: "FINANCIALS",
    color: "#4ADE80",
    items: canViewFinancials ? [
      { path: "/daily-sales", label: "Sales", icon: TrendingUp },
      { path: "/profit-loss", label: "P&L Report", icon: Receipt },
      { path: "/prime-cost", label: "Prime Cost", icon: BarChart2 },
      { path: "/food-cost-dashboard", label: "Food Cost", icon: PieChart },
      { path: "/liquor-cost-dashboard", label: "Liquor Cost", icon: Wine },
      { path: "/budget-tracker", label: "Budget vs Actual", icon: TargetIcon },
      { path: "/price-trends", label: "Price Trends", icon: TrendingUp },
      { path: "/invoice-reader", label: "Invoices", icon: FileText },
      { path: "/accounts-payable", label: "Accounts Payable", icon: Receipt },
      { path: "/pos-import", label: "POS Import", icon: Plug },
    ] : [{ path: "/daily-sales", label: "Daily Sales", icon: TrendingUp }],
  },
  {
    id: "inventory",
    label: "INVENTORY",
    color: "#FACC15",
    items: [
      { path: "/inventory", label: "Stock Counts", icon: Package },
      { path: "/order-guide", label: "Order Guide", icon: ShoppingCart },
      { path: "/purchase-orders", label: "Purchase Orders", icon: ShoppingBagIcon },
      { path: "/waste-log", label: "Waste Log", icon: Trash2 },
      { path: "/temperature-logs", label: "HACCP / Temps", icon: Thermometer },
      { path: "/vendors", label: "Vendors", icon: Truck },
      { path: "/theoretical-actual", label: "Inventory Variance", icon: FlaskConical },
      { path: "/allergen-matrix", label: "Allergen Matrix", icon: Salad },
    ]
  },
  {
    id: "team",
    label: "TEAM MANAGEMENT",
    color: "#A78BFA",
    items: isAdmin ? [
      { path: "/applicant-tracking", label: "Hiring", icon: UserPlus },
      { path: "/onboarding", label: "Onboarding", icon: UserPlus },
      { path: "/training-center", label: "Training", icon: GraduationCap },
      { path: "/sops", label: "SOP Library", icon: ScrollText },
      { path: "/performance-reviews", label: "Performance Reviews", icon: Star },
      { path: "/payroll-runs", label: "Payroll", icon: DollarSign },
      { path: "/tip-calculator", label: "Tip Calculator", icon: DollarSign },
      { path: "/time-off", label: "Time Off", icon: CalendarOff },
      { path: "/benefits", label: "Benefits", icon: Heart },
    ] : [
      { path: "/training-center", label: "Training", icon: GraduationCap },
      { path: "/sops", label: "SOP Library", icon: ScrollText },
    ],
  },
  {
    id: "growth",
    label: "GROWTH",
    color: "#FF4D7A",
    items: [
      { path: "/menu-builder", label: "Menu Engineering", icon: UtensilsCrossed },
      { path: "/recipes", label: "Recipe Library", icon: BookOpen },
      { path: "/banquets", label: "Catering & Events", icon: CalendarDays },
      { path: "/integrations", label: "Integrations", icon: Plug },
    ]
  },
  {
    id: "max-ai",
    label: "AI TOOLS",
    color: "#00E5FF",
    items: [
      { path: "/max-scheduler", label: "Max Scheduler", icon: Brain },
      { path: "/labor-analytics-dashboard", label: "Labor Analytics", icon: BarChart2 },
      { path: "/production", label: "Production Assistant", icon: ClipboardList },
      { path: "/haccp", label: "Food Safety Logs", icon: Shield },
      { path: "/dish-costing", label: "Dish Costing", icon: DollarSign },
      { path: "/recipe-adjuster", label: "Recipe Adjuster", icon: Sparkles },
    ]
  },
];

const FOOTER_LINKS = [
  { path: "/notifications", label: "Alerts", icon: Bell },
  { path: "/settings", label: "Settings", icon: Settings },
  { path: "/support", label: "Support", icon: Shield },
  { path: "/pricing", label: "Billing", icon: CreditCard },
];

export default function MaxOSSidebar({ onLinkClick }) {
  const location = useLocation();
  const { canViewFinancials, canManageInventory, canViewTeamInfo, canViewLaborData, isAdmin, user } = useRole();
  const sections = NAV_STRUCTURE({ canViewFinancials, canManageInventory, canViewTeamInfo, canViewLaborData, isAdmin });

  // Favorites state
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem("max_favorites");
    return saved ? JSON.parse(saved) : FAVORITE_PATHS;
  });

  useEffect(() => {
    localStorage.setItem("max_favorites", JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (path) => {
    setFavorites(prev => 
      prev.includes(path) ? prev.filter(p => p !== path) : [...prev, path]
    );
  };

  const getFavoriteItem = (path) => {
    for (const section of sections) {
      const item = section.items.find(i => i.path === path);
      if (item) return item;
    }
    return null;
  };

  // All sections collapsed by default except "home"
  const [openSections, setOpenSections] = useState({ home: true });
  const toggle = (id) => setOpenSections(p => ({ ...p, [id]: !p[id] }));

  // Get counts for quick stats
  const { data: taskCount = 0 } = useQuery({
    queryKey: ["task-count-sidebar"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const tasks = await base44.entities.DailyChecklist.filter({ date: today });
      return tasks.filter(t => !t.is_completed).length;
    },
  });
  const { data: shiftSwapCount = 0 } = useQuery({
    queryKey: ["shift-swap-count-sidebar"],
    queryFn: async () => {
      const swaps = await base44.entities.ShiftSwapRequest.filter({ status: "pending" });
      return swaps.length;
    },
  });
  const { data: poCount = 0 } = useQuery({
    queryKey: ["po-count-sidebar"],
    queryFn: async () => {
      const pos = await base44.entities.PurchaseOrder.filter({ status: "pending" });
      return pos.length;
    },
  });

  return (
    <aside
      className="flex flex-col h-full overflow-hidden"
      style={{ background: "linear-gradient(180deg, #08152F 0%, #050B1E 100%)" }}
    >
      {/* ── Header ── */}
      <div className="px-3 py-3.5 border-b shrink-0" style={{ borderColor: "rgba(56,189,248,0.15)" }}>
        <Link to="/" onClick={onLinkClick} className="flex items-center gap-2.5 group">
          <div className="relative shrink-0">
            <div className="absolute inset-0 rounded-full blur-md opacity-50" style={{ background: "#00E5FF" }} />
            <img src={MAX_HEAD} alt="Max" className="relative w-8 h-8 rounded-full object-cover border" style={{ borderColor: "rgba(0,229,255,0.5)" }} />
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full border-2 border-[#08152F]" style={{ background: "#4ADE80", boxShadow: "0 0 5px #4ADE80" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[8px] tracking-[0.3em] uppercase" style={{ color: "#00E5FF", fontFamily: "Inter, sans-serif" }}>MAX OS</p>
            <p className="text-xs font-semibold truncate" style={{ color: "#E2F0FF", fontFamily: "Inter, sans-serif" }}>
              {user?.full_name?.split(' ')[0] || "Commander"}
            </p>
          </div>
          <Zap className="w-3 h-3 shrink-0 opacity-50" style={{ color: "#00E5FF" }} />
        </Link>
      </div>

      {/* ── Favorites Section ── */}
      <div className="px-3 py-2.5 border-b" style={{ borderColor: "rgba(56,189,248,0.1)" }}>
        <p className="text-[8px] tracking-[0.25em] uppercase font-semibold mb-2" style={{ color: "#FACC15", fontFamily: "Inter" }}>⭐ FAVORITES</p>
        <div className="space-y-0.5">
          {favorites.map((path) => {
            const item = getFavoriteItem(path);
            if (!item) return null;
            const Icon = item.icon;
            const isActive = location.pathname === path;
            return (
              <div key={path} className="group flex items-center gap-2">
                <Link
                  to={path}
                  onClick={onLinkClick}
                  className="flex-1 flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.55)",
                    background: isActive ? "rgba(250,204,21,0.08)" : "transparent",
                  }}
                >
                  <Icon className="w-3 h-3 shrink-0" style={{ color: isActive ? "#FACC15" : "inherit" }} />
                  <span className="truncate">{item.label}</span>
                </Link>
                <button
                  onClick={(e) => { e.preventDefault(); toggleFavorite(path); }}
                  className="opacity-0 group-hover:opacity-100 p-1 transition-opacity"
                  title="Remove from favorites"
                >
                  <span className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>✕</span>
                </button>
              </div>
            );
          })}
          {favorites.length === 0 && (
            <p className="text-[9px] py-2 text-center" style={{ color: "rgba(148,185,230,0.35)", fontFamily: "Inter" }}>
              Hover any menu item and tap ☆ to add favorites
            </p>
          )}
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 overflow-y-auto py-2 space-y-1" style={{ scrollbarWidth: "none" }}>
        {sections.map((section, sectionIdx) => {
          if (!section.items.length) return null;
          const isOpen = openSections[section.id] ?? (section.isCommandCenter ? true : false);
          const hasActive = section.items.some(i => i.path === location.pathname);

          return (
            <div key={section.id}>
              {/* Divider before major sections (except first) */}
              {sectionIdx > 0 && (
                <div className="px-3 py-1.5">
                  <div style={{ height: 1, background: "linear-gradient(90deg, transparent, rgba(56,189,248,0.15), transparent)" }} />
                </div>
              )}

              {/* Section trigger */}
              <button
                onClick={() => toggle(section.id)}
                className="flex items-center gap-2.5 w-full px-3 py-2 transition-colors hover:bg-white/[0.04] rounded-lg mx-2"
              >
                {/* Color dot - larger and brighter */}
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: section.color, boxShadow: `0 0 8px ${section.color}`, opacity: hasActive || isOpen ? 1 : 0.6 }} />
                <span className="flex-1 text-left text-[8px] tracking-[0.3em] uppercase font-semibold"
                  style={{ color: hasActive || isOpen ? "rgba(180,210,255,0.65)" : "rgba(148,185,230,0.35)", fontFamily: "Inter, sans-serif" }}>
                  {section.label}
                </span>
                {/* Icon strip preview when collapsed */}
                {!isOpen && (
                  <div className="flex items-center gap-1 mr-1">
                    {section.items.slice(0, 4).map((item, idx) => {
                      const Icon = item.icon;
                      const isAct = item.path === location.pathname;
                      return <Icon key={idx} className="w-3 h-3" style={{ color: isAct ? section.color : "rgba(148,185,230,0.3)" }} />;
                    })}
                  </div>
                )}
                {isOpen
                  ? <ChevronDown className="w-3 h-3 shrink-0" style={{ color: section.color, opacity: 0.6 }} />
                  : <ChevronRight className="w-3 h-3 shrink-0" style={{ color: section.color, opacity: 0.4 }} />}
              </button>

              {/* Expanded items */}
              {isOpen && (
                <div className="pb-1.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;
                    // Quick stats for specific items
                    let badgeCount = null;
                    if (item.path === "/tasks-checklists") badgeCount = taskCount;
                    else if (item.path === "/shift-swaps") badgeCount = shiftSwapCount;
                    else if (item.path === "/purchase-orders") badgeCount = poCount;

                    return (
                      <div key={`${item.path}-${item.label}`} className="group flex items-center gap-2">
                        <Link
                          to={item.path}
                          onClick={onLinkClick}
                          className="flex-1 flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-[11px] font-medium transition-all duration-150 relative"
                          style={{
                            fontFamily: "Inter, sans-serif",
                            color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.55)",
                            background: isActive ? "rgba(56,189,248,0.12)" : "transparent",
                            borderLeft: isActive ? `2.5px solid ${section.color}` : "2.5px solid transparent",
                          }}
                          onMouseEnter={e => { if (!isActive) { e.currentTarget.style.color = "#E2F0FF"; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; } }}
                          onMouseLeave={e => { if (!isActive) { e.currentTarget.style.color = "rgba(148,185,230,0.55)"; e.currentTarget.style.background = "transparent"; } }}
                        >
                          {/* Larger icons - 15% increase */}
                          <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: isActive ? section.color : "inherit", filter: isActive ? `drop-shadow(0 0 6px ${section.color})` : "none" }} />
                          <span className="truncate flex-1">{item.label}</span>
                          {/* Quick stats badge */}
                          {badgeCount > 0 && (
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md"
                              style={{ background: `${section.color}15`, color: section.color }}>
                              {badgeCount}
                            </span>
                          )}
                          {isActive && (
                            <span className="absolute right-3 w-1.5 h-1.5 rounded-full" style={{ background: section.color, boxShadow: `0 0 6px ${section.color}` }} />
                          )}
                        </Link>
                        <button
                          onClick={(e) => { e.preventDefault(); toggleFavorite(item.path); }}
                          className="opacity-0 group-hover:opacity-100 p-1 transition-opacity"
                          title={favorites.includes(item.path) ? "Remove from favorites" : "Add to favorites"}
                        >
                          <span className="text-[10px]" style={{ color: favorites.includes(item.path) ? "#FACC15" : "rgba(148,185,230,0.3)" }}>
                            {favorites.includes(item.path) ? "⭐" : "☆"}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* ── Footer ── */}
      <div className="shrink-0 px-2 py-2 border-t" style={{ borderColor: "rgba(56,189,248,0.08)" }}>
        <div className="grid grid-cols-5 gap-0.5 mb-1.5">
          {FOOTER_LINKS.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              onClick={onLinkClick}
              title={label}
              className="flex flex-col items-center gap-0.5 py-1.5 rounded-lg transition-all"
              style={{ color: "rgba(148,185,230,0.4)" }}
              onMouseEnter={e => { e.currentTarget.style.color = "#E2F0FF"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "rgba(148,185,230,0.4)"; e.currentTarget.style.background = "transparent"; }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="text-[7px] tracking-wide" style={{ fontFamily: "Inter" }}>{label}</span>
            </Link>
          ))}
        </div>
        <button
          onClick={() => base44.auth.logout()}
          className="flex items-center justify-center gap-1.5 w-full px-3 py-1.5 rounded-lg text-[10px] transition-all duration-150"
          style={{ fontFamily: "Inter, sans-serif", color: "rgba(255,77,122,0.5)" }}
          onMouseEnter={e => { e.currentTarget.style.color = "#FF4D7A"; e.currentTarget.style.background = "rgba(255,77,122,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,77,122,0.5)"; e.currentTarget.style.background = "transparent"; }}
        >
          <LogOut className="w-3 h-3 shrink-0" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}