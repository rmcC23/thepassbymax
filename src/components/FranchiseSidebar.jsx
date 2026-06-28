import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Globe, Building2, BarChart2,
  DollarSign, Users, Package, GraduationCap,
  ClipboardCheck, ShoppingBag, Settings, Sparkles, LogOut
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useRole } from "@/hooks/useRole";

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";

const NAV = [
  { path: "/franchise-home",      label: "Executive Command",   icon: LayoutDashboard, color: "#00E5FF" },
  { path: "/venues",               label: "Locations",           icon: Globe,           color: "#38BDF8" },
  { path: "/multi-unit",           label: "Brands",              icon: Building2,       color: "#A78BFA" },
  { path: "/reports",              label: "Executive Analytics", icon: BarChart2,       color: "#4ADE80" },
  { path: "/profit-loss",          label: "Financial Center",    icon: DollarSign,      color: "#4ADE80" },
  { path: "/team",                 label: "Workforce",           icon: Users,           color: "#A78BFA" },
  { path: "/inventory",            label: "Supply Chain",        icon: Package,         color: "#FACC15" },
  { path: "/training-center",      label: "Training",            icon: GraduationCap,   color: "#FACC15" },
  { path: "/franchise-os",         label: "Audits",              icon: ClipboardCheck,  color: "#38BDF8" },
  { path: "/marketplace",          label: "Marketplace",         icon: ShoppingBag,     color: "#FACC15" },
  { path: "/settings",             label: "Corporate Settings",  icon: Settings,        color: "rgba(148,185,230,0.5)" },
  { path: "/ai-assistant",         label: "Executive Max",       icon: Sparkles,        color: "#00E5FF" },
];

export default function FranchiseSidebar({ onLinkClick }) {
  const location = useLocation();
  const { user } = useRole();

  return (
    <aside
      className="flex flex-col h-full overflow-hidden"
      style={{ background: "linear-gradient(180deg, #08152F 0%, #050B1E 100%)" }}
    >
      {/* Header */}
      <div className="px-3 py-3.5 border-b shrink-0" style={{ borderColor: "rgba(167,139,250,0.2)" }}>
        <Link to="/franchise-home" onClick={onLinkClick} className="flex items-center gap-2.5">
          <div className="relative shrink-0">
            <div className="absolute inset-0 rounded-full blur-md opacity-60" style={{ background: "#A78BFA" }} />
            <img src={MAX_HEAD} alt="Max" className="relative w-8 h-8 rounded-full object-cover border" style={{ borderColor: "rgba(167,139,250,0.6)" }} />
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full border-2 border-[#08152F]" style={{ background: "#4ADE80", boxShadow: "0 0 5px #4ADE80" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[8px] tracking-[0.3em] uppercase" style={{ color: "#A78BFA", fontFamily: "Inter, sans-serif" }}>MAX OS · FRANCHISE</p>
            <p className="text-xs font-semibold truncate" style={{ color: "#E2F0FF", fontFamily: "Inter, sans-serif" }}>
              {user?.full_name?.split(" ")[0] || "Executive"}
            </p>
          </div>
          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: "#A78BFA", boxShadow: "0 0 6px #A78BFA" }} />
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5" style={{ scrollbarWidth: "none" }}>
        {NAV.map(({ path, label, icon: Icon, color }) => {
          const isActive = location.pathname === path;
          return (
            <Link
              key={path}
              to={path}
              onClick={onLinkClick}
              className="flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-[12px] font-medium transition-all"
              style={{
                fontFamily: "Inter, sans-serif",
                color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.6)",
                background: isActive ? `${color}18` : "transparent",
                borderLeft: isActive ? `2.5px solid ${color}` : "2.5px solid transparent",
              }}
            >
              <Icon className="w-4 h-4 shrink-0" style={{ color: isActive ? color : "rgba(148,185,230,0.4)" }} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="shrink-0 px-2 py-3 border-t" style={{ borderColor: "rgba(56,189,248,0.08)" }}>
        <button
          onClick={() => base44.auth.logout()}
          className="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg text-[10px] transition-all"
          style={{ color: "rgba(255,77,122,0.5)", fontFamily: "Inter" }}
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