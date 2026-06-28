import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Home, CalendarDays, TimerIcon, Users, CheckSquare,
  DollarSign, Package, Sparkles, ShoppingBag, Settings,
  ChevronDown, ChevronRight, LogOut, Zap, Bell, CreditCard, Shield, BarChart2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { useRole } from "@/hooks/useRole";

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";

const STARTER_NAV = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    path: "/",
    color: "#00E5FF",
  },
  {
    id: "schedule",
    label: "Schedule",
    icon: CalendarDays,
    color: "#38BDF8",
    items: [
      { path: "/scheduling", label: "Weekly Schedule" },
      { path: "/staff-availability", label: "Availability" },
      { path: "/time-off", label: "Time Off" },
      { path: "/shift-swaps", label: "Shift Swaps" },
    ],
  },
  {
    id: "timeclock",
    label: "Time Clock",
    icon: TimerIcon,
    color: "#38BDF8",
    items: [
      { path: "/clock-in", label: "Clock In / Out" },
      { path: "/labor-dashboard", label: "Current Shifts" },
      { path: "/venue-reports", label: "Timecards" },
    ],
  },
  {
    id: "employees",
    label: "Employees",
    icon: Users,
    color: "#A78BFA",
    items: [
      { path: "/team", label: "Employee Directory" },
      { path: "/user-permissions", label: "Positions & Roles" },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    icon: CheckSquare,
    color: "#4ADE80",
    items: [
      { path: "/daily-checklists", label: "Opening Checklist" },
      { path: "/tasks-checklists", label: "Task Lists" },
      { path: "/manager-logbook", label: "Manager Log" },
      { path: "/end-of-shift", label: "End of Shift" },
    ],
  },
  {
    id: "financials",
    label: "Financials",
    icon: DollarSign,
    color: "#4ADE80",
    items: [
      { path: "/daily-sales", label: "Daily Sales" },
      { path: "/venue-reports", label: "Weekly Sales" },
      { path: "/tip-calculator", label: "Tip Calculator" },
      { path: "/labor-dashboard", label: "Labor Tracking" },
      { path: "/labor-analytics-dashboard", label: "Labor Analytics" },
    ],
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: Package,
    color: "#FACC15",
    items: [
      { path: "/inventory", label: "Stock Counts" },
      { path: "/order-guide", label: "Order Reminders" },
    ],
  },
  {
    id: "max-ai",
    label: "Max AI",
    icon: Sparkles,
    color: "#00E5FF",
    items: [
      { path: "/ai-assistant", label: "Ask Max" },
      { path: "/manager-dashboard", label: "Daily Insights" },
      { path: "/voice-assistant", label: "Voice Assistant" },
    ],
  },
];

const FOOTER_LINKS = [
  { path: "/notifications", label: "Alerts", icon: Bell },
  { path: "/settings", label: "Settings", icon: Settings },
  { path: "/support", label: "Support", icon: Shield },
  { path: "/pricing", label: "Billing", icon: CreditCard },
];

export default function StarterSidebar({ onLinkClick }) {
  const location = useLocation();
  const { user } = useRole();
  const [openSections, setOpenSections] = useState({ schedule: true });

  const toggle = (id) => setOpenSections(p => ({ ...p, [id]: !p[id] }));

  return (
    <aside
      className="flex flex-col h-full overflow-hidden"
      style={{ background: "linear-gradient(180deg, #08152F 0%, #050B1E 100%)" }}
    >
      {/* Header */}
      <div className="px-3 py-3.5 border-b shrink-0" style={{ borderColor: "rgba(56,189,248,0.15)" }}>
        <Link to="/" onClick={onLinkClick} className="flex items-center gap-2.5 group">
          <div className="relative shrink-0">
            <div className="absolute inset-0 rounded-full blur-md opacity-50" style={{ background: "#00E5FF" }} />
            <img src={MAX_HEAD} alt="Max" className="relative w-8 h-8 rounded-full object-cover border" style={{ borderColor: "rgba(0,229,255,0.5)" }} />
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full border-2 border-[#08152F]" style={{ background: "#4ADE80", boxShadow: "0 0 5px #4ADE80" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[8px] tracking-[0.3em] uppercase" style={{ color: "#00E5FF", fontFamily: "Inter, sans-serif" }}>MAX OS · STARTER</p>
            <p className="text-xs font-semibold truncate" style={{ color: "#E2F0FF", fontFamily: "Inter, sans-serif" }}>
              {user?.full_name?.split(' ')[0] || "Welcome"}
            </p>
          </div>
          <Zap className="w-3 h-3 shrink-0 opacity-50" style={{ color: "#00E5FF" }} />
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 space-y-0.5" style={{ scrollbarWidth: "none" }}>
        {STARTER_NAV.map((section) => {
          // Single-link item (Dashboard)
          if (section.path) {
            const Icon = section.icon;
            const isActive = location.pathname === section.path;
            return (
              <Link
                key={section.id}
                to={section.path}
                onClick={onLinkClick}
                className="flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-[12px] font-semibold transition-all"
                style={{
                  fontFamily: "Inter, sans-serif",
                  color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.7)",
                  background: isActive ? "rgba(0,229,255,0.1)" : "transparent",
                  borderLeft: isActive ? `2.5px solid ${section.color}` : "2.5px solid transparent",
                }}
              >
                <Icon className="w-4 h-4 shrink-0" style={{ color: isActive ? section.color : "inherit" }} />
                {section.label}
              </Link>
            );
          }

          // Collapsible section
          const Icon = section.icon;
          const isOpen = openSections[section.id] ?? false;
          const hasActive = section.items?.some(i => i.path === location.pathname);

          return (
            <div key={section.id}>
              <button
                onClick={() => toggle(section.id)}
                className="flex items-center gap-3 w-full mx-2 px-3 py-2.5 rounded-lg text-[12px] font-semibold transition-all hover:bg-white/[0.04]"
                style={{
                  fontFamily: "Inter, sans-serif",
                  color: hasActive || isOpen ? "#E2F0FF" : "rgba(148,185,230,0.7)",
                  background: hasActive ? "rgba(0,229,255,0.05)" : "transparent",
                  width: "calc(100% - 16px)",
                }}
              >
                <Icon className="w-4 h-4 shrink-0" style={{ color: hasActive ? section.color : "rgba(148,185,230,0.5)" }} />
                <span className="flex-1 text-left">{section.label}</span>
                {isOpen
                  ? <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: section.color, opacity: 0.6 }} />
                  : <ChevronRight className="w-3.5 h-3.5 shrink-0" style={{ color: "rgba(148,185,230,0.3)" }} />}
              </button>

              {isOpen && (
                <div className="pb-1 pl-2">
                  {section.items.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={onLinkClick}
                        className="flex items-center gap-2 mx-2 px-3 py-2 rounded-lg text-[11px] font-medium transition-all"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.5)",
                          background: isActive ? `${section.color}15` : "transparent",
                          borderLeft: isActive ? `2px solid ${section.color}` : "2px solid transparent",
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: isActive ? section.color : "rgba(148,185,230,0.2)" }} />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Divider */}
        <div className="mx-3 my-2" style={{ height: 1, background: "linear-gradient(90deg, transparent, rgba(56,189,248,0.15), transparent)" }} />

        {/* Marketplace upsell */}
        <Link
          to="/marketplace"
          onClick={onLinkClick}
          className="flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-[12px] font-semibold transition-all hover:bg-amber-500/10"
          style={{ fontFamily: "Inter, sans-serif", color: location.pathname === "/marketplace" ? "#FACC15" : "rgba(250,204,21,0.7)" }}
        >
          <ShoppingBag className="w-4 h-4 shrink-0" style={{ color: "#FACC15" }} />
          Marketplace
          <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded" style={{ background: "rgba(250,204,21,0.1)", color: "#FACC15" }}>Upgrades</span>
        </Link>

        {/* Settings */}
        <Link
          to="/settings"
          onClick={onLinkClick}
          className="flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-[12px] font-semibold transition-all hover:bg-white/[0.04]"
          style={{ fontFamily: "Inter, sans-serif", color: location.pathname === "/settings" ? "#E2F0FF" : "rgba(148,185,230,0.5)" }}
        >
          <Settings className="w-4 h-4 shrink-0" />
          Settings
        </Link>
      </nav>

      {/* Footer */}
      <div className="shrink-0 px-2 py-2 border-t" style={{ borderColor: "rgba(56,189,248,0.08)" }}>
        <div className="grid grid-cols-4 gap-0.5 mb-1.5">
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
          className="flex items-center justify-center gap-1.5 w-full px-3 py-1.5 rounded-lg text-[10px] transition-all"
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