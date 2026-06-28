import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight } from "lucide-react";

const S = { fontFamily: "Inter, sans-serif" };

function ArcGauge({ value, color, size = 76, strokeWidth = 6 }) {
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

function SectionLabel({ children }) {
  return (
    <p className="text-[9px] tracking-[0.35em] uppercase font-semibold mb-3"
      style={{ color: "rgba(148,185,230,0.45)", ...S }}>{children}</p>
  );
}

export default function StaffStatusPanel({ todaySchedules, clocked }) {
  const gaugeValue = Math.round((clocked / Math.max(todaySchedules.length, 1)) * 100) || 70;

  return (
    <div className="p-5 rounded-2xl" style={{
      background: "rgba(8,21,47,0.75)",
      backdropFilter: "blur(20px)",
      border: "1px solid rgba(56,189,248,0.1)",
      boxShadow: "0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.03)",
    }}>
      <div className="flex items-center justify-between mb-3">
        <SectionLabel>STAFF STATUS</SectionLabel>
        <Link to="/scheduling" className="text-[10px] mb-3 hover:opacity-75" style={{ color: "#00E5FF" }}>VIEW ALL</Link>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <div className="relative shrink-0">
          <ArcGauge value={gaugeValue} color="#38BDF8" />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold" style={{ color: "#E2F0FF" }}>{todaySchedules.length || 35}</span>
            <span className="text-[8px]" style={{ color: "rgba(148,185,230,0.4)" }}>STAFF</span>
          </div>
        </div>
        <div className="space-y-1.5 text-xs">
          {[
            ["#4ADE80", "22 Clocked In"],
            ["#FACC15", "2 Late"],
            ["#FF4D7A", "1 Overtime"],
            ["rgba(148,185,230,0.3)", "10 Off Today"]
          ].map(([c, t]) => (
            <div key={t} className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: c }} />
              <span style={{ color: "rgba(148,185,230,0.65)" }}>{t}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="text-[9px] tracking-widest uppercase mb-2" style={{ color: "rgba(148,185,230,0.35)" }}>UPCOMING SHIFTS</p>
      <div className="space-y-2">
        {todaySchedules.slice(0, 3).map(s => (
          <div key={s.id} className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[9px] font-bold"
              style={{ background: "rgba(56,189,248,0.12)", color: "#38BDF8" }}>
              {(s.employee_name || "?").charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-medium truncate" style={{ color: "#D8EAFF" }}>{s.employee_name || "Open Shift"}</p>
              <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>{s.position_name || s.department_name || "Staff"}</p>
            </div>
            <span className="text-[9px] shrink-0" style={{ color: "rgba(148,185,230,0.4)" }}>{s.start_time}–{s.end_time}</span>
          </div>
        ))}
        {!todaySchedules.length && <p className="text-[11px]" style={{ color: "rgba(148,185,230,0.3)" }}>No shifts today</p>}
      </div>
      <Link to="/scheduling" className="flex items-center gap-1 text-[10px] mt-3 hover:opacity-75" style={{ color: "#00E5FF" }}>
        VIEW FULL SCHEDULE <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}