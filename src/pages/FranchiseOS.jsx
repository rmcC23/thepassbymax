import { useState, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import {
  Building2, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
  Zap, Send, Loader2, BarChart3, DollarSign, Users, Globe,
  MapPin, Star, Trophy, ChevronRight, Upload, X
} from "lucide-react";
import { toast } from "sonner";

const ORG_STATS = [
  { label: "Locations", value: "127",        icon: Building2,  color: "text-violet-400" },
  { label: "Districts",  value: "8",          icon: MapPin,     color: "text-blue-400" },
  { label: "Brands",     value: "3",          icon: Globe,      color: "text-primary" },
  { label: "Employees",  value: "4,921",      icon: Users,      color: "text-emerald-400" },
  { label: "Rev Today",  value: "$612,000",   icon: DollarSign, color: "text-emerald-400" },
  { label: "This Week",  value: "$4.2M",      icon: TrendingUp, color: "text-primary" },
];

const PRIORITIES = [
  { num: 1, title: "Labor running high — Northeast Region", detail: "Potential savings: $7,241 this week", color: "border-red-500/30 bg-red-500/5", badge: "text-red-400 bg-red-500/10 border-red-500/30", icon: AlertTriangle, iconColor: "text-red-400" },
  { num: 2, title: "3 stores require operational audits", detail: "District 4 — Flagged by AI review", color: "border-amber-500/30 bg-amber-500/5", badge: "text-amber-400 bg-amber-500/10 border-amber-500/30", icon: AlertTriangle, iconColor: "text-amber-400" },
  { num: 3, title: "Inventory transfer recommendation", detail: "Estimated savings: $2,102 this week", color: "border-primary/20 bg-primary/5", badge: "text-primary bg-primary/10 border-primary/20", icon: Zap, iconColor: "text-primary" },
];

const BRANDS = [
  { name: "Brand A", health: 94, locations: 51, trend: "up" },
  { name: "Brand B", health: 89, locations: 43, trend: "up" },
  { name: "Brand C", health: 97, locations: 33, trend: "up" },
];

const WAR_ROOM_METRICS = [
  { label: "Sales",           value: "$612K",  status: "ok" },
  { label: "Labor %",         value: "29.8%",  status: "warn" },
  { label: "Prime Cost",      value: "57.9%",  status: "ok" },
  { label: "Food Cost",       value: "28.1%",  status: "ok" },
  { label: "Inventory",       value: "On Par", status: "ok" },
  { label: "Payroll",         value: "On Track", status: "ok" },
  { label: "Training",        value: "91%",    status: "ok" },
  { label: "Guest Sat.",      value: "4.6★",   status: "ok" },
  { label: "Turnover",        value: "18%",    status: "warn" },
  { label: "Compliance",      value: "96%",    status: "ok" },
];

const LEADERBOARD = [
  { rank: 1,  name: "Store #12",  district: "District 2", score: 98, profit: "$28,400", badge: "🥇" },
  { rank: 2,  name: "Store #7",   district: "District 5", score: 97, profit: "$26,100", badge: "🥈" },
  { rank: 3,  name: "Store #31",  district: "District 1", score: 95, profit: "$24,900", badge: "🥉" },
  { rank: 4,  name: "Store #44",  district: "District 3", score: 93, profit: "$23,700", badge: "4" },
  { rank: 5,  name: "Store #19",  district: "District 7", score: 92, profit: "$22,800", badge: "5" },
];

const CEO_PROMPTS = [
  "Which district is underperforming?",
  "Show stores with labor issues",
  "Which locations need manager training?",
  "Forecast Q4 revenue",
  "Recommend expansion markets",
  "Who are my top 10 managers?",
  "Which stores should receive audits?",
];

export default function FranchiseOS() {
  const [ceoQuery, setCeoQuery] = useState("");
  const [ceoResponse, setCeoResponse] = useState("");
  const [ceoLoading, setCeoLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  async function askExecutiveMax(query) {
    const q = query || ceoQuery;
    if (!q.trim()) return;
    setCeoLoading(true);
    setCeoResponse("");
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Executive Max, a virtual COO for a franchise restaurant group with 127 locations across 3 brands and 8 districts, with 4,921 employees and $4.2M weekly revenue.
Current status: Labor is 1.8% above target in Northeast region. 3 stores in District 4 need audits. 
Answer this executive question with specific, actionable insight (be concise, 3-5 sentences): ${q}`,
      });
      setCeoResponse(res);
    } catch {
      toast.error("Executive Max is unavailable right now");
    }
    setCeoLoading(false);
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setLogoUrl(file_url);
      toast.success("Logo uploaded");
    } catch {
      toast.error("Upload failed");
    }
    setUploading(false);
  }

  return (
    <div className="min-h-screen bg-background">

      {/* TOP BANNER — Executive Briefing */}
      <div className="bg-gradient-to-r from-violet-950/80 via-background to-blue-950/50 border-b border-violet-500/20 px-4 md:px-8 py-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              {/* Logo upload area */}
              <div
                className="w-14 h-14 rounded-xl border border-violet-500/30 bg-violet-500/10 flex items-center justify-center cursor-pointer hover:bg-violet-500/20 transition-colors relative overflow-hidden shrink-0"
                onClick={() => fileInputRef.current?.click()}
              >
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-1" />
                ) : uploading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
                ) : (
                  <Upload className="w-5 h-5 text-violet-400" />
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              </div>
              {logoUrl && (
                <button onClick={() => setLogoUrl(null)} className="absolute top-1 right-1 w-4 h-4 bg-background/80 rounded-full flex items-center justify-center">
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <Badge className="bg-violet-500/20 border-violet-500/30 text-violet-400 text-[10px] px-2">FranchiseOS by Max</Badge>
                  <Badge className="bg-emerald-500/10 border-emerald-500/30 text-emerald-400 text-[10px] px-2">● Live</Badge>
                </div>
                <h1 className="font-display text-2xl md:text-3xl font-bold">Good Morning, Ryan.</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Organization status — Friday, June 13, 2026</p>
              </div>
            </div>
            <div className="text-right text-sm text-muted-foreground hidden md:block">
              <p className="text-xs">Click the logo area to upload your brand logo</p>
            </div>
          </div>

          {/* Executive AI Briefing */}
          <div className="mt-5 bg-background/40 border border-violet-500/20 rounded-2xl p-5 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-violet-400 mb-2 uppercase tracking-wide">Executive Max — Morning Briefing</p>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>• <span className="text-foreground font-medium">127 locations reporting</span> · Projected revenue today: <span className="text-emerald-400 font-medium">$612,000</span></p>
                  <p>• <span className="text-amber-400">Labor running 1.8% above target</span> — Northeast region requires attention</p>
                  <p>• <span className="text-red-400">District 4</span> has 3 stores with declining sales trends</p>
                  <p>• Chicken costs increased <span className="text-amber-400 font-medium">6.4% across all regions</span></p>
                  <p>• Estimated company profit today: <span className="text-emerald-400 font-bold">$4,218</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8">

        {/* Organization Snapshot KPIs */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Organization Snapshot</p>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {ORG_STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="bg-card border border-border rounded-xl p-4 text-center">
                  <Icon className={`w-4 h-4 mx-auto mb-1.5 ${stat.color}`} />
                  <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Max Recommendations + Corporate Health Map */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Max Recommendations */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Max Recommendations</p>
            <div className="space-y-3">
              {PRIORITIES.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.num} className={`flex items-start gap-3 rounded-xl border ${p.color} p-4`}>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge className={`text-[10px] px-2 ${p.badge}`}>Priority {p.num}</Badge>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{p.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{p.detail}</p>
                    </div>
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${p.iconColor}`} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Corporate Health Map — Brand Scorecard */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Corporate Health Map</p>
            <div className="space-y-3">
              {BRANDS.map((brand) => (
                <div key={brand.name} className="bg-card border border-border rounded-xl p-4 hover:border-primary/30 transition-colors cursor-pointer group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold ${brand.health >= 94 ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"}`}>
                        {brand.health >= 94 ? "●" : "◐"}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{brand.name}</p>
                        <p className="text-xs text-muted-foreground">{brand.locations} locations</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-2xl font-bold ${brand.health >= 94 ? "text-emerald-400" : "text-amber-400"}`}>{brand.health}%</span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </div>
                  </div>
                  {/* Health bar */}
                  <div className="w-full bg-muted/50 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full ${brand.health >= 94 ? "bg-emerald-400" : "bg-amber-400"}`}
                      style={{ width: `${brand.health}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">Tap to drill into districts → stores</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Executive War Room */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Executive War Room — Real-Time Metrics</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {WAR_ROOM_METRICS.map((m) => (
              <div key={m.label} className={`bg-card border rounded-xl p-3 text-center ${m.status === "warn" ? "border-amber-500/30" : m.status === "ok" ? "border-border" : "border-red-500/30"}`}>
                <p className={`text-lg font-bold ${m.status === "warn" ? "text-amber-400" : m.status === "ok" ? "text-emerald-400" : "text-red-400"}`}>{m.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{m.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Max AI Mission Control — CEO Mode */}
        <div className="bg-gradient-to-br from-violet-950/60 via-background to-blue-950/40 border border-violet-500/30 rounded-2xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            {/* Holographic Max Avatar */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              <div className="relative w-32 h-32 md:w-44 md:h-44">
                {/* Outer rings */}
                <div className="absolute inset-0 rounded-full border border-violet-500/20 animate-ping" style={{ animationDuration: "3s" }} />
                <div className="absolute inset-2 rounded-full border border-violet-500/30 animate-ping" style={{ animationDuration: "2s" }} />
                {/* Core */}
                <div className="absolute inset-4 rounded-full bg-gradient-to-br from-violet-600 to-blue-700 flex items-center justify-center shadow-2xl shadow-violet-500/30">
                  <div className="text-center">
                    <p className="text-white font-brand font-bold text-lg md:text-2xl tracking-widest">MAX</p>
                    <p className="text-violet-200 text-[9px] md:text-[10px] tracking-widest uppercase">Executive</p>
                  </div>
                </div>
              </div>
              <Badge className="bg-violet-500/20 border-violet-500/30 text-violet-400 text-[10px] px-3">Virtual COO</Badge>
            </div>

            {/* CEO Mode Interface */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="font-display text-2xl font-bold">Max AI Mission Control</h2>
                <Badge className="bg-violet-500/10 border-violet-500/30 text-violet-400 text-[10px] px-2">CEO Mode</Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-4">Not an assistant. A virtual COO. Ask anything about your entire organization.</p>

              <div className="flex flex-wrap gap-2 mb-4">
                {CEO_PROMPTS.map(p => (
                  <button
                    key={p}
                    onClick={() => askExecutiveMax(p)}
                    className="text-xs px-3 py-1.5 rounded-full border border-violet-500/30 text-violet-300 hover:bg-violet-500/10 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <input
                  className="flex-1 border border-violet-500/30 rounded-xl px-4 py-2.5 text-sm bg-background/60 focus:outline-none focus:ring-1 focus:ring-violet-500 placeholder:text-muted-foreground"
                  placeholder="Ask Executive Max anything about your organization..."
                  value={ceoQuery}
                  onChange={e => setCeoQuery(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && askExecutiveMax()}
                />
                <Button
                  onClick={() => askExecutiveMax()}
                  disabled={ceoLoading || !ceoQuery.trim()}
                  className="gap-2 shrink-0 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 border-0"
                >
                  {ceoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Ask Max
                </Button>
              </div>

              {(ceoLoading || ceoResponse) && (
                <div className="mt-4 bg-background/60 border border-violet-500/20 rounded-xl p-4">
                  {ceoLoading ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin text-violet-400" /> Executive Max is analyzing your organization...
                    </div>
                  ) : (
                    <p className="text-sm text-foreground leading-relaxed">{ceoResponse}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Franchise Leaderboard */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Franchise Leaderboard — Top Performing Stores</p>
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Rank</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Store</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">District</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground">Health Score</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground">Weekly Profit</th>
                </tr>
              </thead>
              <tbody>
                {LEADERBOARD.map((store) => (
                  <tr key={store.name} className="border-b border-border/50 last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5">
                      <span className="text-lg">{typeof store.badge === "string" && store.badge.length > 1 ? store.badge : `#${store.badge}`}</span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">{store.name}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{store.district}</td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="text-emerald-400 font-bold">{store.score}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-emerald-400">{store.profit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}