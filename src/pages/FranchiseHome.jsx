import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { format, startOfWeek, startOfMonth } from "date-fns";
import {
  Globe, TrendingUp, DollarSign, Sparkles, BarChart2,
  AlertTriangle, ChevronRight, Building2, Users,
  Target, Zap, Package, ArrowUp, ArrowDown, Shield, Eye, Activity
} from "lucide-react";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

function Card({ children, className = "", style = {} }) {
  return (
    <div
      className={`rounded-2xl p-4 ${className}`}
      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.1)", ...style }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, label, color }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-4 h-4" style={{ color }} />
      <span className="text-xs font-semibold uppercase tracking-widest" style={{ color, fontFamily: "Inter" }}>{label}</span>
    </div>
  );
}

function KpiTile({ label, value, sub, color, icon: Icon }) {
  return (
    <div className="rounded-xl p-3" style={{ background: `${color}0e`, border: `1px solid ${color}20` }}>
      <div className="flex items-center gap-1.5 mb-1">
        {Icon && <Icon className="w-3 h-3" style={{ color }} />}
        <p className="text-[9px] uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.5)", fontFamily: "Inter" }}>{label}</p>
      </div>
      <p className="text-lg font-bold leading-none" style={{ color }}>{value}</p>
      {sub && <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.45)" }}>{sub}</p>}
    </div>
  );
}

const COO_PROMPTS = [
  "Compare all locations",
  "Forecast Q4 revenue",
  "Find underperforming stores",
  "Prepare board meeting summary",
  "Where are labor costs highest?",
  "Which location has the best margins?",
];

export default function FranchiseHome() {
  const [user, setUser] = useState(null);
  const today = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const monthStart = format(startOfMonth(new Date()), "yyyy-MM-dd");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: allSales = [] } = useQuery({
    queryKey: ["franchise-all-sales"],
    queryFn: () => base44.entities.DailySales.list("-date", 90),
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["franchise-venues"],
    queryFn: () => base44.entities.Venue.list(),
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["franchise-employees"],
    queryFn: () => base44.entities.Employee.list(),
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ["franchise-lowstock"],
    queryFn: async () => {
      const all = await base44.entities.Ingredient.list();
      return all.filter(i => i.quantity !== undefined && i.low_stock_threshold && i.quantity <= i.low_stock_threshold);
    },
  });

  const { data: attendance = [] } = useQuery({
    queryKey: ["franchise-attendance", today],
    queryFn: () => base44.entities.Attendance.filter({ date: today }),
  });

  const firstName = user?.full_name?.split(" ")[0] || "Executive";
  const fmt = (n) => `$${Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  const todaySales = allSales.filter(s => s.date === today).reduce((a, s) => a + (s.total_sales || 0), 0);
  const weeklySales = allSales.filter(s => s.date >= weekStart).reduce((a, s) => a + (s.total_sales || 0), 0);
  const monthlySales = allSales.filter(s => s.date >= monthStart).reduce((a, s) => a + (s.total_sales || 0), 0);
  const projectedRevenue = weeklySales > 0 ? weeklySales * (30 / 7) : null;
  const projectedProfit = projectedRevenue ? projectedRevenue * 0.23 : null;

  const laborCost = attendance.reduce((s, a) => s + (a.total_pay || 0), 0);
  const laborPct = todaySales > 0 ? ((laborCost / todaySales) * 100).toFixed(1) : null;

  const activeLocations = venues.filter(v => v.is_active !== false).length;
  const totalLocations = venues.length;

  const issues = [
    laborPct > 35 ? { msg: `Labor at ${laborPct}% today — above 35% target`, color: "#FF4D7A", level: "critical" } : null,
    lowStock.length > 0 ? { msg: `${lowStock.length} supply items below par across locations`, color: "#FACC15", level: "warning" } : null,
  ].filter(Boolean);

  // Build per-venue sales for the health map
  const venueMap = {};
  allSales.filter(s => s.date >= weekStart).forEach(s => {
    if (!s.venue_id) return;
    venueMap[s.venue_id] = (venueMap[s.venue_id] || 0) + (s.total_sales || 0);
  });

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-4xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full" style={{ background: "#A78BFA", boxShadow: "0 0 8px #A78BFA" }} />
          <p className="text-xs tracking-widest uppercase" style={{ color: "#A78BFA", fontFamily: "Inter" }}>FranchiseOS · Executive Command Center</p>
        </div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>
            {getGreeting()}, {firstName}
          </h1>
        </div>
        <p className="text-xs mt-1" style={{ color: "rgba(148,185,230,0.45)" }}>{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
      </div>

      {/* Executive Briefing */}
      <Card className="mb-4" style={{ border: "1px solid rgba(167,139,250,0.2)", background: "rgba(167,139,250,0.04)" }}>
        <SectionTitle icon={Zap} label="Executive Briefing" color="#A78BFA" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiTile label="Locations Reporting" value={activeLocations || "—"} sub={`of ${totalLocations} total`} color="#00E5FF" icon={Globe} />
          <KpiTile label="Projected Revenue" value={projectedRevenue ? fmt(projectedRevenue) : "—"} sub="30-day estimate" color="#4ADE80" icon={TrendingUp} />
          <KpiTile label="Profit Forecast" value={projectedProfit ? fmt(projectedProfit) : "—"} sub="~23% margin est." color="#FACC15" icon={DollarSign} />
          <KpiTile
            label="Issues"
            value={issues.length === 0 ? "All Clear" : `${issues.length}`}
            sub={issues.length === 0 ? "No alerts" : "Require attention"}
            color={issues.length === 0 ? "#4ADE80" : "#FF4D7A"}
            icon={AlertTriangle}
          />
        </div>
      </Card>

      {/* Issues Requiring Attention */}
      {issues.length > 0 && (
        <Card className="mb-4">
          <SectionTitle icon={AlertTriangle} label="Issues Requiring Attention" color="#FF4D7A" />
          <div className="space-y-2">
            {issues.map((issue, i) => (
              <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-xl"
                style={{ background: `${issue.color}08`, border: `1px solid ${issue.color}20` }}>
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: issue.color }} />
                <p className="text-xs" style={{ color: "#E2F0FF" }}>{issue.msg}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Corporate Health Map */}
      <Card className="mb-4">
        <SectionTitle icon={Globe} label="Corporate Health Map" color="#00E5FF" />
        <div className="flex flex-wrap gap-2 mb-3">
          {["All Brands", "All Regions", "All Locations"].map(f => (
            <span key={f} className="text-[10px] px-2.5 py-1 rounded-full"
              style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.15)" }}>
              {f}
            </span>
          ))}
        </div>
        {venues.length > 0 ? (
          <div className="space-y-1.5">
            {venues.slice(0, 6).map(v => {
              const vSales = venueMap[v.id] || 0;
              const health = vSales > 5000 ? "good" : vSales > 2000 ? "warn" : "neutral";
              const hColor = health === "good" ? "#4ADE80" : health === "warn" ? "#FACC15" : "rgba(148,185,230,0.3)";
              return (
                <div key={v.id} className="flex items-center justify-between px-3 py-2 rounded-lg"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.07)" }}>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: hColor }} />
                    <span className="text-xs" style={{ color: "rgba(148,185,230,0.8)", fontFamily: "Inter" }}>{v.name}</span>
                    {v.city && <span className="text-[10px]" style={{ color: "rgba(148,185,230,0.3)" }}>{v.city}</span>}
                  </div>
                  <span className="text-xs font-semibold" style={{ color: hColor }}>{vSales > 0 ? fmt(vSales) : "No data"}</span>
                </div>
              );
            })}
            {venues.length > 6 && (
              <Link to="/venues" className="block text-center text-[10px] pt-1" style={{ color: "#00E5FF" }}>
                View all {venues.length} locations →
              </Link>
            )}
          </div>
        ) : (
          <p className="text-xs" style={{ color: "rgba(148,185,230,0.35)" }}>No locations configured yet. Add locations to see the health map.</p>
        )}
      </Card>

      {/* Sales Overview */}
      <Card className="mb-4">
        <SectionTitle icon={BarChart2} label="Sales Overview" color="#4ADE80" />
        <div className="grid grid-cols-3 gap-2">
          <KpiTile label="Today" value={fmt(todaySales)} color="#4ADE80" />
          <KpiTile label="This Week" value={fmt(weeklySales)} color="#38BDF8" />
          <KpiTile label="This Month" value={fmt(monthlySales)} color="#00E5FF" />
        </div>
      </Card>

      {/* AI Recommendations */}
      <Card className="mb-4">
        <SectionTitle icon={Target} label="AI Recommendations" color="#38BDF8" />
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Store Rankings",         path: "/multi-unit",           color: "#A78BFA" },
            { label: "Expansion Opportunities",path: "/franchise-os",         color: "#00E5FF" },
            { label: "Labor Savings",           path: "/labor-analytics-dashboard", color: "#4ADE80" },
            { label: "Inventory Savings",       path: "/inventory",           color: "#FACC15" },
            { label: "Audit Recommendations",   path: "/franchise-os",        color: "#38BDF8" },
            { label: "Financial Center",        path: "/profit-loss",         color: "#FF4D7A" },
          ].map(({ label, path, color }) => (
            <Link key={label} to={path}>
              <div className="px-3 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between transition-all hover:opacity-80"
                style={{ background: `${color}0e`, color, border: `1px solid ${color}20`, fontFamily: "Inter" }}>
                {label}
                <ChevronRight className="w-3 h-3 opacity-60" />
              </div>
            </Link>
          ))}
        </div>
      </Card>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <Card className="text-center">
          <Building2 className="w-5 h-5 mx-auto mb-1" style={{ color: "#A78BFA" }} />
          <p className="text-xl font-bold" style={{ color: "#A78BFA" }}>{totalLocations}</p>
          <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>Locations</p>
        </Card>
        <Card className="text-center">
          <Users className="w-5 h-5 mx-auto mb-1" style={{ color: "#38BDF8" }} />
          <p className="text-xl font-bold" style={{ color: "#38BDF8" }}>{employees.length}</p>
          <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>Team Members</p>
        </Card>
        <Card className="text-center">
          <Package className="w-5 h-5 mx-auto mb-1" style={{ color: "#FACC15" }} />
          <p className="text-xl font-bold" style={{ color: lowStock.length > 0 ? "#FF4D7A" : "#4ADE80" }}>{lowStock.length}</p>
          <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>Low Stock</p>
        </Card>
      </div>

      {/* Max Command Center + Watchdog — Franchise Edition */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <Link to="/max-command-center">
          <Card className="h-full hover:opacity-80 transition-all cursor-pointer" style={{ border: "1px solid rgba(0,229,255,0.2)", background: "rgba(0,229,255,0.04)" }}>
            <div className="flex items-center gap-2 mb-2">
              <Eye className="w-4 h-4" style={{ color: "#00E5FF" }} />
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#00E5FF" }}>Command Center</span>
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: "rgba(148,185,230,0.5)" }}>Unified ops dashboard across all locations — staff, sales, inventory &amp; open incidents.</p>
          </Card>
        </Link>
        <Link to="/max-command-center">
          <Card className="h-full hover:opacity-80 transition-all cursor-pointer" style={{ border: "1px solid rgba(255,77,122,0.2)", background: "rgba(255,77,122,0.04)" }}>
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4" style={{ color: "#FF4D7A" }} />
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#FF4D7A" }}>Max Watchdog</span>
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: "rgba(148,185,230,0.5)" }}>Cross-location AI monitor — flags labor spikes, food cost deviations, brand standard violations &amp; compliance gaps in real time.</p>
          </Card>
        </Link>
        <Link to="/franchise-os">
          <Card className="h-full hover:opacity-80 transition-all cursor-pointer" style={{ border: "1px solid rgba(167,139,250,0.2)", background: "rgba(167,139,250,0.04)" }}>
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4" style={{ color: "#A78BFA" }} />
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#A78BFA" }}>Franchise Ops</span>
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: "rgba(148,185,230,0.5)" }}>SOPs, brand standards, cross-location audits &amp; corporate rollout management.</p>
          </Card>
        </Link>
      </div>

      {/* Max COO */}
      <Card style={{ border: "1px solid rgba(167,139,250,0.2)", background: "linear-gradient(135deg, rgba(167,139,250,0.06), rgba(56,189,248,0.04))" }}>
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4" style={{ color: "#A78BFA" }} />
          <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#A78BFA", fontFamily: "Inter" }}>Max COO</span>
          <span className="text-[9px] px-2 py-0.5 rounded-full" style={{ background: "rgba(167,139,250,0.12)", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.2)" }}>Virtual COO</span>
        </div>
        <p className="text-xs mb-3" style={{ color: "rgba(148,185,230,0.5)" }}>Your AI executive advisor. Ask anything about your organization.</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {COO_PROMPTS.map((q) => (
            <Link key={q} to={`/ai-assistant?q=${encodeURIComponent(q)}`}>
              <span className="text-[10px] px-2.5 py-1.5 rounded-full cursor-pointer hover:opacity-80 transition-all"
                style={{ background: "rgba(167,139,250,0.08)", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.15)" }}>
                {q}
              </span>
            </Link>
          ))}
        </div>
        <Link to="/ai-assistant">
          <button className="w-full text-xs py-2.5 rounded-xl font-semibold"
            style={{ background: "linear-gradient(135deg, rgba(167,139,250,0.2), rgba(167,139,250,0.1))", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.25)" }}>
            Open Max COO →
          </button>
        </Link>
      </Card>
    </div>
  );
}