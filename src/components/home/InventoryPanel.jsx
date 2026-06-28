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

export default function InventoryPanel({ lowStock }) {
  const displayItems = lowStock.length
    ? lowStock.slice(0, 3).map(i => ({ name: i.name, qty: `${i.quantity} ${i.unit}` }))
    : [
        { name: "Chicken Breast", qty: "12 lbs" },
        { name: "Romaine Lettuce", qty: "2 heads" },
        { name: "Parmesan Cheese", qty: "1.5 lbs" },
      ];

  return (
    <div className="p-5 rounded-2xl" style={{
      background: "rgba(8,21,47,0.75)",
      backdropFilter: "blur(20px)",
      border: "1px solid rgba(56,189,248,0.1)",
      boxShadow: "0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.03)",
    }}>
      <div className="flex items-center justify-between mb-3">
        <SectionLabel>INVENTORY STATUS</SectionLabel>
        <Link to="/inventory" className="text-[10px] mb-3 hover:opacity-75" style={{ color: "#00E5FF" }}>VIEW ALL</Link>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <div className="relative shrink-0">
          <ArcGauge value={94} color="#38BDF8" />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-base font-bold" style={{ color: "#38BDF8" }}>94%</span>
            <span className="text-[8px]" style={{ color: "rgba(148,185,230,0.4)" }}>IN STOCK</span>
          </div>
        </div>
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#4ADE80" }} />
            <span style={{ color: "rgba(148,185,230,0.65)" }}>Good <strong className="text-white">124</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#FACC15" }} />
            <span style={{ color: "rgba(148,185,230,0.65)" }}>Low <strong style={{ color: "#FACC15" }}>8</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#FF4D7A" }} />
            <span style={{ color: "rgba(148,185,230,0.65)" }}>Critical <strong style={{ color: "#FF4D7A" }}>{lowStock.length || 2}</strong></span>
          </div>
        </div>
      </div>
      <p className="text-[9px] tracking-widest uppercase mb-2" style={{ color: "rgba(148,185,230,0.35)" }}>LOW STOCK ALERTS</p>
      <div className="space-y-1.5">
        {displayItems.map((item, i) => (
          <div key={i} className="flex items-center justify-between rounded-lg px-2.5 py-1.5"
            style={{ background: "rgba(255,77,122,0.05)", border: "1px solid rgba(255,77,122,0.1)" }}>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 shrink-0" style={{ color: "#FACC15" }} />
              <span className="text-[11px]" style={{ color: "#D8EAFF" }}>{item.name}</span>
            </div>
            <span className="text-[10px]" style={{ color: "#FACC15" }}>{item.qty} left</span>
          </div>
        ))}
      </div>
      <Link to="/inventory" className="flex items-center gap-1 text-[10px] mt-3 hover:opacity-75" style={{ color: "#00E5FF" }}>
        MANAGE INVENTORY <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}