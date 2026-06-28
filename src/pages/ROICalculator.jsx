import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrendingUp, Users, DollarSign, BarChart2, ShieldCheck,
  Clock, Sparkles, Package, ChevronRight, Star, ArrowRight
} from "lucide-react";

function fmt(n) {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `$${Math.round(n / 1000)}K`;
  return `$${Math.round(n)}`;
}

function fmtFull(n) {
  return "$" + Math.round(n).toLocaleString();
}

const FEATURES = (r, emp, locs) => {
  const foodSpend = r * 0.30;
  const laborSpend = r * 0.32;
  const waste = foodSpend * 0.10;
  return [
    {
      icon: Sparkles,
      color: "#00E5FF",
      label: "AI Labor Scheduling",
      description: "Max auto-builds your schedule, reduces overstaffing & overtime",
      savings: Math.round((laborSpend * 0.03) + (10 * 25 * 52) + (laborSpend * 0.015)),
      breakdown: [
        { label: "Overstaffing reduction (3%)", value: laborSpend * 0.03 },
        { label: "Manager time recovered", value: 10 * 25 * 52 },
        { label: "Overtime reduction (1.5%)", value: laborSpend * 0.015 },
      ]
    },
    {
      icon: Package,
      color: "#4ADE80",
      label: "Food Cost & Waste Tracking",
      description: "Real-time waste logs, recipe costing, and variance alerts",
      savings: Math.round((waste * 0.26) + (foodSpend * 0.02) + (foodSpend * 0.01)),
      breakdown: [
        { label: "Pre-plate waste recovery (26%)", value: waste * 0.26 },
        { label: "Over-portioning reduction (2%)", value: foodSpend * 0.02 },
        { label: "Theft/shrinkage alerts (1%)", value: foodSpend * 0.01 },
      ]
    },
    {
      icon: TrendingUp,
      color: "#FACC15",
      label: "Vendor Price Intelligence",
      description: "Monitors every invoice for price spikes and billing errors",
      savings: Math.round((foodSpend * 0.03) + (39 * 25) + (foodSpend * 0.005)),
      breakdown: [
        { label: "Price creep detection (3%)", value: foodSpend * 0.03 },
        { label: "AP time savings", value: 39 * 25 },
        { label: "Billing error prevention (0.5%)", value: foodSpend * 0.005 },
      ]
    },
    {
      icon: Clock,
      color: "#A78BFA",
      label: "Time Clock & Payroll Integrity",
      description: "WiFi-locked clock-ins eliminate buddy punching & errors",
      savings: Math.round((laborSpend * 0.022) + (65 * 100) + (laborSpend * 0.01)),
      breakdown: [
        { label: "Buddy punching elimination (2.2%)", value: laborSpend * 0.022 },
        { label: "Payroll error correction", value: 65 * 100 },
        { label: "Early clock-in control (1%)", value: laborSpend * 0.01 },
      ]
    },
    {
      icon: Users,
      color: "#F97316",
      label: "Onboarding & Training",
      description: "Structured onboarding reduces 90-day turnover by 30%",
      savings: Math.round((Math.floor(emp * 0.75 * 0.20) * 5000) + 2500),
      breakdown: [
        { label: `${Math.floor(emp * 0.75 * 0.20)} fewer replacements × $5K`, value: Math.floor(emp * 0.75 * 0.20) * 5000 },
        { label: "Compliance violation prevention", value: 2500 },
      ]
    },
    {
      icon: Star,
      color: "#EC4899",
      label: "Max Arcade (Staff Retention)",
      description: "Gamified engagement reduces turnover and no-shows",
      savings: Math.round((Math.floor(emp * 0.75 * 0.20) * 5000) + (emp * 0.4 * 15 * 0.10 * 2000)),
      breakdown: [
        { label: "Turnover reduction (20%)", value: Math.floor(emp * 0.75 * 0.20) * 5000 },
        { label: "Productivity lift (10% on engaged staff)", value: emp * 0.4 * 15 * 0.10 * 2000 },
      ]
    },
    {
      icon: ShieldCheck,
      color: "#34D399",
      label: "Digital Checklists & HACCP",
      description: "Photo-verified compliance logs, timestamped for inspectors",
      savings: Math.round(1000 + (104 * 25) + 500),
      breakdown: [
        { label: "Inspection fine avoidance", value: 1000 },
        { label: "Manager follow-up time saved", value: 104 * 25 },
        { label: "Insurance premium reduction", value: 500 },
      ]
    },
    {
      icon: BarChart2,
      color: "#38BDF8",
      label: "Shift Reports & Logbook",
      description: "Max auto-generates shift reports in 10 minutes, not 60",
      savings: Math.round((426 * 25) + 6000 + 3000),
      breakdown: [
        { label: "Report time saved (426 hrs/yr)", value: 426 * 25 },
        { label: "Handoff error reduction", value: 6000 },
        { label: "Faster issue escalation", value: 3000 },
      ]
    },
    {
      icon: DollarSign,
      color: "#FB923C",
      label: "Platform Consolidation",
      description: "Replaces 5+ separate tools at a fraction of the cost",
      savings: Math.round((526 - 129) * 12 * locs),
      breakdown: [
        { label: "vs. 7shifts + MarketMan + LMS + logbook + checklists", value: (526 - 129) * 12 * locs },
      ]
    },
  ];
};

function FeatureRow({ feature, index }) {
  const [open, setOpen] = useState(false);
  const Icon = feature.icon;
  return (
    <div
      className="rounded-2xl border transition-all cursor-pointer"
      style={{ borderColor: open ? feature.color + "40" : "rgba(56,189,248,0.1)", background: open ? feature.color + "08" : "rgba(255,255,255,0.02)" }}
      onClick={() => setOpen(o => !o)}
    >
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: feature.color + "15" }}>
            <Icon className="w-4 h-4" style={{ color: feature.color }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: "#E2F0FF" }}>{feature.label}</p>
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>{feature.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-4">
          <span className="text-base font-bold" style={{ color: feature.color }}>{fmtFull(feature.savings)}</span>
          <ChevronRight className="w-4 h-4 transition-transform" style={{ color: "rgba(148,185,230,0.4)", transform: open ? "rotate(90deg)" : "rotate(0deg)" }} />
        </div>
      </div>
      {open && (
        <div className="px-5 pb-4 space-y-2 border-t" style={{ borderColor: feature.color + "20" }}>
          <p className="text-xs font-semibold uppercase tracking-widest mt-3" style={{ color: "rgba(148,185,230,0.4)" }}>Breakdown</p>
          {feature.breakdown.map((b, i) => (
            <div key={i} className="flex justify-between items-center">
              <span className="text-xs" style={{ color: "rgba(148,185,230,0.6)" }}>{b.label}</span>
              <span className="text-xs font-semibold" style={{ color: feature.color }}>{fmtFull(b.value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ROICalculator() {
  const [revenue, setRevenue] = useState(1500000);
  const [employees, setEmployees] = useState(25);
  const [locations, setLocations] = useState(1);

  const features = useMemo(() => FEATURES(revenue, employees, locations), [revenue, employees, locations]);
  const totalSavings = useMemo(() => features.reduce((s, f) => s + f.savings, 0) * locations, [features, locations]);
  const annualCost = 129 * 12 * locations;
  const roi = Math.round((totalSavings / annualCost) * 10) / 10;
  const paybackDays = Math.round((annualCost / totalSavings) * 365);

  return (
    <div className="min-h-screen" style={{ background: "hsl(222, 85%, 7%)" }}>
      {/* Hero */}
      <div className="text-center px-6 pt-16 pb-10 max-w-3xl mx-auto">
        <Badge className="mb-4 text-xs px-3 py-1" style={{ background: "rgba(0,229,255,0.1)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.2)" }}>
          ROI CALCULATOR
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>
          How much is your restaurant<br />
          <span style={{ color: "#00E5FF" }}>leaving on the table?</span>
        </h1>
        <p className="text-lg" style={{ color: "rgba(148,185,230,0.6)" }}>
          Adjust the sliders to match your restaurant. See exactly how much The Pass recovers for you — feature by feature.
        </p>
      </div>

      <div className="max-w-5xl mx-auto px-4 pb-20">
        {/* Inputs */}
        <div className="rounded-3xl p-6 md:p-8 mb-6" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.12)" }}>
          <h2 className="text-sm font-semibold uppercase tracking-widest mb-6" style={{ color: "rgba(148,185,230,0.5)" }}>Your Restaurant</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {/* Revenue */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium" style={{ color: "#E2F0FF" }}>Annual Revenue</span>
                <span className="text-sm font-bold" style={{ color: "#00E5FF" }}>{fmt(revenue)}</span>
              </div>
              <Slider
                min={300000} max={10000000} step={100000}
                value={[revenue]}
                onValueChange={([v]) => setRevenue(v)}
                className="w-full"
              />
              <div className="flex justify-between mt-1">
                <span className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>$300K</span>
                <span className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>$10M</span>
              </div>
            </div>

            {/* Employees */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium" style={{ color: "#E2F0FF" }}>Number of Employees</span>
                <span className="text-sm font-bold" style={{ color: "#00E5FF" }}>{employees}</span>
              </div>
              <Slider
                min={5} max={200} step={5}
                value={[employees]}
                onValueChange={([v]) => setEmployees(v)}
                className="w-full"
              />
              <div className="flex justify-between mt-1">
                <span className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>5</span>
                <span className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>200</span>
              </div>
            </div>

            {/* Locations */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium" style={{ color: "#E2F0FF" }}>Number of Locations</span>
                <span className="text-sm font-bold" style={{ color: "#00E5FF" }}>{locations}</span>
              </div>
              <Slider
                min={1} max={20} step={1}
                value={[locations]}
                onValueChange={([v]) => setLocations(v)}
                className="w-full"
              />
              <div className="flex justify-between mt-1">
                <span className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>1</span>
                <span className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>20</span>
              </div>
            </div>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Annual Savings", value: fmtFull(totalSavings), color: "#4ADE80", sub: "conservative estimate" },
            { label: "The Pass Cost", value: fmtFull(annualCost), color: "#38BDF8", sub: `${locations} location${locations > 1 ? "s" : ""} × $129/mo` },
            { label: "Return on Investment", value: `${roi}x`, color: "#FACC15", sub: "your money back" },
            { label: "Payback Period", value: `${paybackDays} days`, color: "#A78BFA", sub: "to break even" },
          ].map(k => (
            <div key={k.label} className="rounded-2xl p-4 text-center" style={{ background: k.color + "08", border: `1px solid ${k.color}20` }}>
              <p className="text-[10px] uppercase tracking-widest mb-1" style={{ color: "rgba(148,185,230,0.4)" }}>{k.label}</p>
              <p className="text-2xl font-bold" style={{ color: k.color }}>{k.value}</p>
              <p className="text-[10px] mt-1" style={{ color: "rgba(148,185,230,0.35)" }}>{k.sub}</p>
            </div>
          ))}
        </div>

        {/* Feature Breakdown */}
        <div className="mb-6">
          <h2 className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: "rgba(148,185,230,0.5)" }}>
            Savings by Feature — click any row to expand
          </h2>
          <div className="space-y-2">
            {features.map((f, i) => (
              <FeatureRow key={f.label} feature={{ ...f, savings: f.savings * (f.label === "Platform Consolidation" ? 1 : locations) }} index={i} />
            ))}
          </div>
        </div>

        {/* Total bar */}
        <div className="rounded-3xl p-6 md:p-8 mb-8 text-center" style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.08), rgba(56,189,248,0.05))", border: "1px solid rgba(0,229,255,0.2)" }}>
          <p className="text-sm uppercase tracking-widest mb-2" style={{ color: "rgba(148,185,230,0.5)" }}>Your Total Estimated Annual Recovery</p>
          <p className="text-6xl font-black mb-2" style={{ color: "#00E5FF" }}>{fmtFull(totalSavings)}</p>
          <p className="text-base mb-1" style={{ color: "rgba(148,185,230,0.6)" }}>
            vs. <span style={{ color: "#E2F0FF" }}>{fmtFull(annualCost)}/year</span> for The Pass
          </p>
          <p className="text-sm font-semibold" style={{ color: "#4ADE80" }}>
            That's a {roi}x return — paying for itself in {paybackDays} days.
          </p>
        </div>

        {/* CTA */}
        <div className="text-center space-y-4">
          <p className="text-lg font-semibold" style={{ color: "#E2F0FF" }}>
            Ready to start recovering {fmt(totalSavings / 12)}/month?
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/pricing">
              <Button size="lg" className="gap-2 text-base px-8 rounded-2xl" style={{ background: "linear-gradient(135deg, #00E5FF, #38BDF8)", color: "#0A1628" }}>
                Start Free Trial <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/landing">
              <Button size="lg" variant="outline" className="gap-2 text-base px-8 rounded-2xl border-white/10 text-white hover:bg-white/5">
                See How It Works
              </Button>
            </Link>
          </div>
          <p className="text-xs" style={{ color: "rgba(148,185,230,0.35)" }}>
            * Savings estimates based on industry benchmarks from Cornell Hospitality Research, National Restaurant Association, and APA. Actual results vary.
          </p>
        </div>
      </div>
    </div>
  );
}