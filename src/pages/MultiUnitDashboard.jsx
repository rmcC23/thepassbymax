import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import {
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
  Building2, DollarSign, Users, Zap, BarChart3, Send, Loader2
} from "lucide-react";
import { toast } from "sonner";

// Mock multi-location data — in production this would come from aggregated entity queries
const LOCATIONS = [
  { name: "Location 1", health: 95, salesTrend: "up", laborStatus: "ok", foodCostStatus: "ok", sales: 4820, labor: 28.1, foodCost: 29.4, rank: 1 },
  { name: "Location 2", health: 91, salesTrend: "up", laborStatus: "ok", foodCostStatus: "warn", sales: 3940, labor: 27.8, foodCost: 33.2, rank: 2 },
  { name: "Location 3", health: 87, salesTrend: "down", laborStatus: "warn", foodCostStatus: "ok", sales: 3210, labor: 31.4, foodCost: 28.9, rank: 3 },
];

const COMPANY_KPIs = [
  { label: "Sales Today",         value: "$11,970",  sub: "+8% vs last week",  color: "text-emerald-400", icon: DollarSign },
  { label: "Projected Weekly",    value: "$83,790",  sub: "On track",          color: "text-primary",     icon: TrendingUp },
  { label: "Company Labor %",     value: "29.1%",    sub: "Target: 28%",       color: "text-amber-400",   icon: Users },
  { label: "Prime Cost %",        value: "58.4%",    sub: "Healthy",           color: "text-emerald-400", icon: BarChart3 },
  { label: "Net Profit Est.",     value: "$4,218",   sub: "Today",             color: "text-emerald-400", icon: DollarSign },
  { label: "Store Health Score",  value: "91/100",   sub: "All locations",     color: "text-primary",     icon: CheckCircle2 },
];

const ACTIVITY_FEED = [
  { location: "Location 2", message: "Walk-in cooler temperature alert", type: "warn", time: "12 min ago" },
  { location: "Location 3", message: "Employee approaching overtime (Sarah K.)", type: "warn", time: "28 min ago" },
  { location: "Location 1", message: "Closing checklist completed — outstanding shift", type: "ok", time: "1 hr ago" },
  { location: "Location 2", message: "Purchase order submitted to vendor", type: "info", time: "2 hr ago" },
  { location: "Location 3", message: "Labor budget exceeded — 1.4% over target", type: "warn", time: "3 hr ago" },
];

function StatusIcon({ status }) {
  if (status === "ok")   return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
  if (status === "warn") return <AlertTriangle className="w-4 h-4 text-amber-400" />;
  return null;
}

function TrendIcon({ trend }) {
  if (trend === "up")   return <TrendingUp className="w-4 h-4 text-emerald-400" />;
  if (trend === "down") return <TrendingDown className="w-4 h-4 text-red-400" />;
  return null;
}

const RANK_MEDALS = ["🥇", "🥈", "🥉"];

export default function MultiUnitDashboard() {
  const [ceoQuery, setCeoQuery] = useState("");
  const [ceoResponse, setCeoResponse] = useState("");
  const [ceoLoading, setCeoLoading] = useState(false);

  const CEO_PROMPTS = [
    "Which location is most profitable?",
    "Why is labor high this week?",
    "Compare all locations",
    "What should I focus on today?",
    "Can I afford a fourth location?",
    "Forecast Q4 revenue",
  ];

  async function askCEOMax(query) {
    const q = query || ceoQuery;
    if (!q.trim()) return;
    setCeoLoading(true);
    setCeoResponse("");
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Max, an executive AI advisor for a multi-location restaurant group. 
The owner has 3 locations with these stats:
- Location 1: Health 95%, Sales $4,820 today, Labor 28.1%, Food Cost 29.4% — performing well
- Location 2: Health 91%, Sales $3,940 today, Labor 27.8%, Food Cost 33.2% — food cost alert
- Location 3: Health 87%, Sales $3,210 today, Labor 31.4%, Food Cost 28.9% — labor running high
- Company totals: $11,970 sales today, 29.1% labor, 58.4% prime cost, $4,218 estimated profit

Answer this executive question concisely with specific, actionable insight: ${q}`,
      });
      setCeoResponse(res);
    } catch {
      toast.error("Max is unavailable right now");
    }
    setCeoLoading(false);
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-primary" />
            <Badge className="bg-primary/10 border-primary/30 text-primary text-xs">MAX Executive Command Center</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold">Organization Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">How are all your stores performing together?</p>
        </div>
        <Badge className="hidden md:flex bg-emerald-500/10 border-emerald-500/30 text-emerald-400 text-xs px-3 py-1.5">
          3 Active Locations
        </Badge>
      </div>

      {/* Company KPI Scorecard */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Company Performance Today</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {COMPANY_KPIs.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <Icon className={`w-3.5 h-3.5 ${kpi.color}`} />
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                </div>
                <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{kpi.sub}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Location Leaderboard */}
        <div className="lg:col-span-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Location Performance Leaderboard</p>
          <div className="space-y-3">
            {LOCATIONS.map((loc, i) => (
              <div key={loc.name} className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{RANK_MEDALS[i]}</span>
                    <span className="font-semibold text-sm">{loc.name}</span>
                  </div>
                  <span className={`text-sm font-bold ${loc.health >= 92 ? "text-emerald-400" : loc.health >= 88 ? "text-amber-400" : "text-red-400"}`}>
                    {loc.health}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><TrendIcon trend={loc.salesTrend} /> Sales</span>
                  <span className="flex items-center gap-1"><StatusIcon status={loc.laborStatus} /> Labor</span>
                  <span className="flex items-center gap-1"><StatusIcon status={loc.foodCostStatus} /> Food</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">${loc.sales.toLocaleString()} today · {loc.labor}% labor</p>
              </div>
            ))}
          </div>
        </div>

        {/* Enterprise Health Matrix */}
        <div className="lg:col-span-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Enterprise Health Matrix</p>
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Location</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-muted-foreground">Health</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-muted-foreground">Sales</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-muted-foreground">Labor</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-muted-foreground">Food Cost</th>
                </tr>
              </thead>
              <tbody>
                {LOCATIONS.map((loc, i) => (
                  <tr key={loc.name} className="border-b border-border/50 last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span>{RANK_MEDALS[i]}</span>
                        <span className="font-medium">{loc.name}</span>
                      </div>
                    </td>
                    <td className="text-center px-3 py-3.5">
                      <span className={`font-bold ${loc.health >= 92 ? "text-emerald-400" : loc.health >= 88 ? "text-amber-400" : "text-red-400"}`}>
                        {loc.health}%
                      </span>
                    </td>
                    <td className="text-center px-3 py-3.5"><TrendIcon trend={loc.salesTrend} /></td>
                    <td className="text-center px-3 py-3.5"><StatusIcon status={loc.laborStatus} /></td>
                    <td className="text-center px-3 py-3.5"><StatusIcon status={loc.foodCostStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Company Activity Feed */}
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mt-5 mb-3">Company Activity Feed</p>
          <div className="bg-card border border-border rounded-xl divide-y divide-border/50">
            {ACTIVITY_FEED.map((item, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3">
                {item.type === "warn" ? <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" /> :
                 item.type === "ok"   ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> :
                                        <BarChart3 className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-primary">{item.location}</p>
                  <p className="text-sm text-muted-foreground">{item.message}</p>
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0">{item.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CEO Mode — Ask Executive Max */}
      <div className="bg-gradient-to-br from-primary/10 to-blue-500/10 border border-primary/20 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-1">
          <Zap className="w-5 h-5 text-primary" />
          <h2 className="font-display text-xl font-bold">CEO Mode — Ask Executive Max</h2>
          <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] px-2">Growth Suite Exclusive</Badge>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Get strategic insights across your entire organization.</p>

        {/* Quick prompts */}
        <div className="flex flex-wrap gap-2 mb-4">
          {CEO_PROMPTS.map(p => (
            <button
              key={p}
              onClick={() => askCEOMax(p)}
              className="text-xs px-3 py-1.5 rounded-full border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="flex gap-3">
          <input
            className="flex-1 border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="Ask Max anything about your organization..."
            value={ceoQuery}
            onChange={e => setCeoQuery(e.target.value)}
            onKeyDown={e => e.key === "Enter" && askCEOMax()}
          />
          <Button onClick={() => askCEOMax()} disabled={ceoLoading || !ceoQuery.trim()} className="gap-2 shrink-0">
            {ceoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Ask Max
          </Button>
        </div>

        {/* Response */}
        {(ceoLoading || ceoResponse) && (
          <div className="mt-4 bg-background/60 border border-primary/20 rounded-xl p-4">
            {ceoLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" /> Max is analyzing your portfolio...
              </div>
            ) : (
              <p className="text-sm text-foreground leading-relaxed">{ceoResponse}</p>
            )}
          </div>
        )}
      </div>

      {/* Executive Financial Dashboard */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Executive Financial Dashboard</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Week-to-Date Sales",   value: "$83,790" },
            { label: "Month-to-Date Sales",  value: "$312,440" },
            { label: "Company Labor $",      value: "$24,270" },
            { label: "Company Food Cost $",  value: "$18,950" },
            { label: "Prime Cost",           value: "58.4%" },
            { label: "Growth Rate",          value: "+8.2%" },
          ].map(item => (
            <div key={item.label} className="bg-card border border-border rounded-xl p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
              <p className="text-lg font-bold text-foreground">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}