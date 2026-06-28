import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Globe, BarChart2, DollarSign, Sparkles } from "lucide-react";

const DOCK = [
  { path: "/franchise-home", label: "Command",   icon: LayoutDashboard },
  { path: "/venues",          label: "Locations", icon: Globe },
  { path: "/reports",         label: "Analytics", icon: BarChart2 },
  { path: "/profit-loss",     label: "Finance",   icon: DollarSign },
  { path: "/ai-assistant",    label: "Max COO",   icon: Sparkles },
];

export default function FranchiseBottomDock() {
  const location = useLocation();
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around px-2 py-2"
      style={{
        background: "rgba(5,11,30,0.97)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(167,139,250,0.15)",
      }}
    >
      {DOCK.map(({ path, label, icon: Icon }) => {
        const isActive = location.pathname === path;
        return (
          <Link
            key={path}
            to={path}
            className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all"
            style={{
              color: isActive ? "#A78BFA" : "rgba(148,185,230,0.4)",
              background: isActive ? "rgba(167,139,250,0.1)" : "transparent",
            }}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[9px] font-medium" style={{ fontFamily: "Inter" }}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}