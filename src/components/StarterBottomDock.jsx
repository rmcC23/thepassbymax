import { Link, useLocation } from "react-router-dom";
import { Home, CalendarDays, CheckSquare, DollarSign, Sparkles } from "lucide-react";

const STARTER_DOCK = [
  { path: "/",              label: "Dashboard",  icon: Home,        color: "#00E5FF" },
  { path: "/scheduling",    label: "Schedule",   icon: CalendarDays, color: "#38BDF8" },
  { path: "/daily-checklists", label: "Operations", icon: CheckSquare, color: "#4ADE80" },
  { path: "/daily-sales",   label: "Financials", icon: DollarSign,  color: "#4ADE80" },
  { path: "/ai-assistant",  label: "Max",        icon: Sparkles,    color: "#00E5FF" },
];

export default function StarterBottomDock() {
  const location = useLocation();

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-around items-center px-1 py-2 md:hidden"
      style={{
        background: "rgba(5,11,30,0.97)",
        backdropFilter: "blur(24px)",
        borderTop: "1px solid rgba(56,189,248,0.12)",
      }}
    >
      {STARTER_DOCK.map(({ path, label, icon: Icon, color }) => {
        const isActive = location.pathname === path;
        return (
          <Link
            key={path}
            to={path}
            className="flex flex-col items-center gap-0.5 py-1 px-3"
          >
            <Icon className="w-5 h-5" style={{ color: isActive ? color : "rgba(148,185,230,0.4)" }} />
            <span
              className="text-[8px] uppercase tracking-wide font-medium"
              style={{
                color: isActive ? color : "rgba(148,185,230,0.35)",
                fontFamily: "Inter, sans-serif",
              }}
            >
              {label}
            </span>
            {isActive && (
              <span className="w-1 h-1 rounded-full" style={{ background: color, boxShadow: `0 0 4px ${color}` }} />
            )}
          </Link>
        );
      })}
    </div>
  );
}