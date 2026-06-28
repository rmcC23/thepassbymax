import { Link } from "react-router-dom";
import { TrendingUp, ArrowRight } from "lucide-react";

const S = { fontFamily: "Inter, sans-serif" };

function SectionLabel({ children }) {
  return (
    <p className="text-[9px] tracking-[0.35em] uppercase font-semibold mb-3"
      style={{ color: "rgba(148,185,230,0.45)", ...S }}>{children}</p>
  );
}

export default function FinancialPanel({ todayNetSales, salesDelta }) {
  return (
    <div className="p-5 rounded-2xl" style={{
      background: "rgba(8,21,47,0.75)",
      backdropFilter: "blur(20px)",
      border: "1px solid rgba(56,189,248,0.1)",
      boxShadow: "0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.03)",
    }}>
      <div className="flex items-center justify-between mb-3">
        <SectionLabel>FINANCIAL PERFORMANCE</SectionLabel>
        <Link to="/daily-sales" className="text-[10px] mb-3 hover:opacity-75" style={{ color: "#00E5FF" }}>VIEW REPORT</Link>
      </div>
      <p className="text-[9px] tracking-widest uppercase mb-2" style={{ color: "rgba(148,185,230,0.35)" }}>TODAY'S SNAPSHOT</p>
      <div className="flex gap-4 mb-4">
        <div>
          <p className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>
            ${todayNetSales > 0 ? todayNetSales.toLocaleString() : "8,432"}
          </p>
          <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.45)" }}>Net Sales</p>
          {salesDelta && (
            <div className="flex items-center gap-1 mt-0.5">
              <TrendingUp className="w-3 h-3" style={{ color: "#4ADE80" }} />
              <span className="text-[10px]" style={{ color: "#4ADE80" }}>+{salesDelta}%</span>
            </div>
          )}
        </div>
        <div>
          <p className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>$2,398</p>
          <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.45)" }}>Net Profit</p>
          <div className="flex items-center gap-1 mt-0.5">
            <TrendingUp className="w-3 h-3" style={{ color: "#4ADE80" }} />
            <span className="text-[10px]" style={{ color: "#4ADE80" }}>+8.7%</span>
          </div>
        </div>
      </div>
      {/* Sparkline */}
      <div className="h-14 rounded-xl mb-4 flex items-end px-2 gap-0.5 overflow-hidden"
        style={{ background: "rgba(56,189,248,0.04)", border: "1px solid rgba(56,189,248,0.07)" }}>
        {[40, 55, 45, 70, 60, 80, 65, 90, 75, 85, 70, 95].map((h, i) => (
          <div key={i} className="flex-1 rounded-t"
            style={{ height: `${h}%`, background: i === 11 ? "#00E5FF" : "rgba(56,189,248,0.25)" }} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl p-2.5" style={{ background: "rgba(255,77,122,0.07)", border: "1px solid rgba(255,77,122,0.14)" }}>
          <p className="text-[9px] uppercase tracking-wider mb-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>FOOD COST</p>
          <p className="text-base font-bold" style={{ color: "#FF4D7A" }}>28.4%</p>
          <p className="text-[9px]" style={{ color: "#FF4D7A" }}>↑ +1.3%</p>
        </div>
        <div className="rounded-xl p-2.5" style={{ background: "rgba(250,204,21,0.07)", border: "1px solid rgba(250,204,21,0.14)" }}>
          <p className="text-[9px] uppercase tracking-wider mb-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>LABOR COST</p>
          <p className="text-base font-bold" style={{ color: "#FACC15" }}>23.1%</p>
          <p className="text-[9px]" style={{ color: "#FACC15" }}>↑ +0.4%</p>
        </div>
      </div>
      <Link to="/food-cost-dashboard" className="flex items-center gap-1 text-[10px] mt-3 hover:opacity-75" style={{ color: "#00E5FF" }}>
        VIEW FINANCIAL DASHBOARD <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}