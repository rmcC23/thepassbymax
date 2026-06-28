import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, DollarSign, Users, Settings, Sparkles } from "lucide-react";

const DOCK = [
  { path: "/",             label: "Dashboard",  icon: LayoutDashboard, color: "#00E5FF" },
  { path: "/daily-sales",  label: "Financials", icon: DollarSign,      color: "#4ADE80" },
  { path: "/team",         label: "Employees",  icon: Users,           color: "#A78BFA" },
  { path: "/settings",     label: "Settings",   icon: Settings,        color: "rgba(148,185,230,0.7)" },
  { path: "/ai-assistant", label: "Max",        icon: Sparkles,        color: "#00E5FF" },
];

export default function OwnerBottomDock() {
  const location = useLocation();
  if (location.pathname === '/owner-home') return null;
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-around items-center px-1 py-2 md:hidden"
      style={{ background: "rgba(5,11,30,0.97)", backdropFilter: "blur(24px)", borderTop: "1px solid rgba(250,204,21,0.1)" }}
    >
      {DOCK.map(({ path, label, icon: Icon, color }) => {
        const isActive = location.pathname === path;
        return (
          <Link key={path} to={path} className="flex flex-col items-center gap-0.5 py-1 px-3">
            <Icon className="w-5 h-5" style={{ color: isActive ? color : "rgba(148,185,230,0.4)" }} />
            <span className="text-[8px] uppercase tracking-wide font-medium" style={{ color: isActive ? color : "rgba(148,185,230,0.35)", fontFamily: "Inter" }}>{label}</span>
            {isActive && <span className="w-1 h-1 rounded-full" style={{ background: color, boxShadow: `0 0 4px ${color}` }} />}
          </Link>
        );
      })}
    </div>
  );
}