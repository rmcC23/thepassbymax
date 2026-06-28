import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ShoppingBag, CheckCircle2, Users, Settings,
  Sparkles, Megaphone, ArrowRight, Star, Crown
} from "lucide-react";

const CATEGORIES = [
  { key: "hr",         label: "HR",         icon: Users,     color: "#A78BFA", bg: "rgba(167,139,250,0.08)", border: "rgba(167,139,250,0.2)" },
  { key: "operations", label: "Operations", icon: Settings,  color: "#4ADE80", bg: "rgba(74,222,128,0.08)",  border: "rgba(74,222,128,0.2)" },
  { key: "ai",         label: "AI",         icon: Sparkles,  color: "#00E5FF", bg: "rgba(0,229,255,0.08)",   border: "rgba(0,229,255,0.2)" },
  { key: "marketing",  label: "Marketing",  icon: Megaphone, color: "#F97316", bg: "rgba(249,115,22,0.08)",  border: "rgba(249,115,22,0.2)" },
];

const ADDONS = [
  // HR
  {
    category: "hr",
    name: "Payroll Pro",
    price: 49,
    tagline: "Full payroll processing built for restaurants.",
    badge: "Most Popular",
    color: "#A78BFA",
    features: [
      "Full Payroll Processing",
      "Direct Deposit",
      "W-2 & Tax Reports",
      "Payroll Run History",
      "Multi-Location Payroll",
      "ADP & Gusto Integration",
    ],
  },
  {
    category: "hr",
    name: "Recruiting Pro",
    price: 29,
    tagline: "Hire faster with a complete restaurant hiring pipeline.",
    color: "#A78BFA",
    features: [
      "Applicant Tracking",
      "Job Posting to Boards",
      "Interview Scheduling",
      "Offer Letter Generator",
      "Onboarding Workflow",
    ],
  },
  {
    category: "hr",
    name: "Employee Rewards",
    price: 19,
    tagline: "Recognize and retain your best team members.",
    color: "#A78BFA",
    features: [
      "Points-Based Rewards",
      "Employee of the Month",
      "Performance Badges",
      "Peer Recognition",
      "Reward Redemption",
    ],
  },
  // Operations
  {
    category: "operations",
    name: "Vendor Intelligence Center",
    price: 49,
    tagline: "AI-powered vendor management, price comparison & food cost savings.",
    badge: "Enterprise Included",
    color: "#4ADE80",
    link: "/vendor-intelligence",
    plan: "marketplace",
    features: [
      "Multi-Vendor Price Comparison",
      "AI-Normalized Product Names",
      "Projected Savings Dashboard",
      "Vendor Performance Scorecards",
      "Weekly AI Recommendations",
      "One-Click Approve Savings",
      "CSV / PDF / API / Email Import",
      "Contract Opportunity Detection",
    ],
  },
  {
    category: "operations",
    name: "Inventory Pro",
    price: 39,
    tagline: "Advanced inventory control with vendor automation.",
    badge: "Best Value",
    color: "#4ADE80",
    features: [
      "Full Inventory Counts",
      "Auto Order Generation",
      "Vendor Price Tracking",
      "Theoretical vs Actual",
      "Waste Reduction Reports",
      "Multi-Location Inventory",
    ],
  },
  {
    category: "operations",
    name: "Food Cost Pro",
    price: 29,
    tagline: "Track every penny of food cost in real time.",
    color: "#4ADE80",
    features: [
      "Recipe Costing Engine",
      "Menu Engineering Reports",
      "Food Cost % Tracking",
      "Cost Variance Alerts",
      "Dish Profitability Analysis",
    ],
  },
  {
    category: "operations",
    name: "Catering Pro",
    price: 49,
    tagline: "Manage every event from lead to final payment.",
    color: "#4ADE80",
    features: [
      "Event Pipeline (Lead → Invoice)",
      "Proposal Builder",
      "Banquet Planning Tools",
      "Staff Assignments",
      "Production Sheets",
      "Event Revenue Reports",
    ],
  },
  // AI
  {
    category: "ai",
    name: "Executive Max",
    price: 59,
    tagline: "Your AI Virtual COO — always on, always analyzing.",
    badge: "Game Changer",
    color: "#00E5FF",
    features: [
      "Daily Executive Briefing",
      "Business Health Monitoring",
      "Multi-Location Forecasting",
      "Ask Max Anything",
      "Board Meeting Summaries",
      "AI-Driven Recommendations",
    ],
  },
  {
    category: "ai",
    name: "AI Scheduling",
    price: 29,
    tagline: "Let Max build the perfect schedule every week.",
    color: "#00E5FF",
    features: [
      "AI-Generated Schedules",
      "Sales-Based Labor Targets",
      "Auto-Fill Open Shifts",
      "Conflict Detection",
      "Overtime Prevention",
    ],
  },
  {
    category: "ai",
    name: "AI Forecasting",
    price: 29,
    tagline: "Predict sales and labor needs before the week begins.",
    color: "#00E5FF",
    features: [
      "Sales Forecasting",
      "Cover Count Predictions",
      "Labor Need Projections",
      "Seasonal Trend Analysis",
      "Weather-Adjusted Forecasts",
    ],
  },
  // Marketing
  {
    category: "marketing",
    name: "Reputation Management",
    price: 39,
    tagline: "Monitor reviews and respond with AI across every platform.",
    color: "#F97316",
    features: [
      "Google & Yelp Monitoring",
      "AI Review Responses",
      "Guest Feedback Dashboard",
      "Review Alert Notifications",
      "Sentiment Analysis",
    ],
  },
  {
    category: "marketing",
    name: "Loyalty Programs",
    price: 29,
    tagline: "Keep guests coming back with a branded loyalty program.",
    color: "#F97316",
    features: [
      "Points-Based Loyalty",
      "Digital Punch Cards",
      "Birthday Rewards",
      "Redemption Tracking",
      "Guest Visit History",
    ],
  },
  {
    category: "marketing",
    name: "Email Marketing",
    price: 19,
    tagline: "Send beautiful campaigns to your guest list in minutes.",
    color: "#F97316",
    features: [
      "Drag-and-Drop Builder",
      "Pre-Built Restaurant Templates",
      "Guest List Management",
      "Automated Campaigns",
      "Open & Click Analytics",
    ],
  },
];

function AddonCard({ addon }) {
  const isEnterpriseIncluded = addon.plan === "marketplace";
  return (
    <div
      className="relative flex flex-col rounded-2xl p-5 transition-all hover:scale-[1.01]"
      style={{
        background: `${addon.color}08`,
        border: `1px solid ${addon.color}25`,
      }}
    >
      {addon.badge && (
        <div className="absolute -top-2.5 left-4">
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1"
            style={{ background: addon.color, color: "#050B1E" }}>
            <Star className="w-2.5 h-2.5" />
            {addon.badge}
          </span>
        </div>
      )}
      <div className="mb-3 mt-1">
        <h3 className="text-base font-bold mb-1" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>{addon.name}</h3>
        <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.55)" }}>{addon.tagline}</p>
      </div>
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-end gap-1">
          <span className="text-2xl font-bold" style={{ color: addon.color }}>+${addon.price}</span>
          <span className="text-xs mb-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>/mo</span>
        </div>
        {isEnterpriseIncluded && (
          <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-full"
            style={{ background: "rgba(167,139,250,0.12)", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.25)" }}>
            <Crown className="w-2.5 h-2.5" /> Included in Multi-Unit & Franchise
          </span>
        )}
      </div>
      <ul className="space-y-1.5 flex-1 mb-4">
        {addon.features.map(f => (
          <li key={f} className="flex items-start gap-2 text-xs" style={{ color: "rgba(148,185,230,0.65)" }}>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: addon.color }} />
            {f}
          </li>
        ))}
      </ul>
      {addon.link ? (
        <Link to={addon.link}
          className="w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all hover:opacity-80"
          style={{ background: `${addon.color}18`, color: addon.color, border: `1px solid ${addon.color}30` }}>
          Open Module <ArrowRight className="w-3 h-3" />
        </Link>
      ) : (
        <button
          className="w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all hover:opacity-80"
          style={{ background: `${addon.color}18`, color: addon.color, border: `1px solid ${addon.color}30` }}>
          Add to Plan <ArrowRight className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

export default function MaxMarketplace() {
  const [activeCategory, setActiveCategory] = useState("all");

  const filtered = activeCategory === "all"
    ? ADDONS
    : ADDONS.filter(a => a.category === activeCategory);

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <ShoppingBag className="w-4 h-4" style={{ color: "#00E5FF" }} />
          <p className="text-xs tracking-widest uppercase" style={{ color: "#00E5FF", fontFamily: "Inter" }}>MAX Marketplace</p>
        </div>
        <h1 className="text-2xl font-bold mb-1" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>Add-On Modules</h1>
        <p className="text-sm" style={{ color: "rgba(148,185,230,0.45)" }}>
          Only pay for what your business needs. Bolt on powerful modules to any plan.
        </p>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          onClick={() => setActiveCategory("all")}
          className="px-4 py-2 rounded-xl text-xs font-semibold transition-all"
          style={{
            background: activeCategory === "all" ? "rgba(0,229,255,0.15)" : "rgba(255,255,255,0.04)",
            color: activeCategory === "all" ? "#00E5FF" : "rgba(148,185,230,0.5)",
            border: activeCategory === "all" ? "1px solid rgba(0,229,255,0.3)" : "1px solid rgba(56,189,248,0.1)",
          }}
        >
          All ({ADDONS.length})
        </button>
        {CATEGORIES.map(cat => {
          const Icon = cat.icon;
          const count = ADDONS.filter(a => a.category === cat.key).length;
          const isActive = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all"
              style={{
                background: isActive ? cat.bg : "rgba(255,255,255,0.04)",
                color: isActive ? cat.color : "rgba(148,185,230,0.5)",
                border: isActive ? `1px solid ${cat.border}` : "1px solid rgba(56,189,248,0.1)",
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
        {filtered.map(addon => <AddonCard key={addon.name} addon={addon} />)}
      </div>

      {/* White Glove Services */}
      <div className="rounded-2xl p-6 mb-6" style={{ background: "rgba(250,204,21,0.05)", border: "1px solid rgba(250,204,21,0.2)" }}>
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-4 h-4" style={{ color: "#FACC15" }} />
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "#FACC15", fontFamily: "Inter" }}>White Glove Setup Services</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: "White Glove Setup", price: "$999", sub: "one-time", desc: "Full system setup, employee import, POS integration, manager training.", color: "#FACC15" },
            { name: "White Glove Plus", price: "$2,499", sub: "one-time", desc: "Multi-location setup, financial dashboards, inventory buildout, dedicated launch specialist.", color: "#F97316" },
            { name: "FranchiseOS Launch", price: "$4,999+", sub: "one-time", desc: "Corporate franchise implementation team. Data migration, brand config, executive reporting.", color: "#A78BFA" },
          ].map(s => (
            <div key={s.name} className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${s.color}20` }}>
              <p className="text-sm font-bold mb-1" style={{ color: "#E2F0FF" }}>{s.name}</p>
              <div className="flex items-end gap-1 mb-2">
                <span className="text-xl font-bold" style={{ color: s.color }}>{s.price}</span>
                <span className="text-xs mb-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>{s.sub}</span>
              </div>
              <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center py-4">
        <p className="text-xs" style={{ color: "rgba(148,185,230,0.3)", fontFamily: "Inter" }}>
          Add-ons require an active subscription. Questions?{" "}
          <Link to="/support" style={{ color: "#00E5FF" }}>Contact us</Link>
        </p>
      </div>
    </div>
  );
}