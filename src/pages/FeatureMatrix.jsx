import { useState } from "react";
import { CheckCircle2, XCircle, MinusCircle, ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// ✅ = yes, ❌ = no, ➖ = partial/limited
const Y = "yes";
const N = "no";
const P = "partial";

const TIERS = [
  { key: "employee",  label: "Employee",  color: "#38BDF8",  bg: "rgba(56,189,248,0.08)",  border: "rgba(56,189,248,0.2)" },
  { key: "manager",   label: "Supervisor", color: "#4ADE80",  bg: "rgba(74,222,128,0.08)",  border: "rgba(74,222,128,0.2)" },
  { key: "gm",        label: "Manager",   color: "#A78BFA",  bg: "rgba(167,139,250,0.08)", border: "rgba(167,139,250,0.2)" },
  { key: "owner",     label: "Owner",     color: "#FACC15",  bg: "rgba(250,204,21,0.08)",  border: "rgba(250,204,21,0.2)" },
  { key: "multiunit", label: "Multi-Unit",color: "#F97316",  bg: "rgba(249,115,22,0.08)",  border: "rgba(249,115,22,0.2)" },
  { key: "franchise", label: "Franchise", color: "#E879F9",  bg: "rgba(232,121,249,0.08)", border: "rgba(232,121,249,0.2)" },
];

const MATRIX = [
  {
    category: "Time & Attendance",
    color: "#38BDF8",
    features: [
      { label: "Clock In / Clock Out",         employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Break Tracking",               employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "View My Timecard",             employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Edit Timecards (Others)",      employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Overtime Alerts",              employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Payroll Export",               employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
    ],
  },
  {
    category: "Scheduling",
    color: "#4ADE80",
    features: [
      { label: "View My Schedule",             employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Request Shift Swap",           employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Request Time Off",             employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Build / Edit Schedules",       employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Publish Schedules",            employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Approve Shift Swaps",          employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "AI Schedule Builder",          employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Labor Budget Controls",        employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Multi-Location Scheduling",    employee: N, manager: N, gm: N, owner: N, multiunit: Y, franchise: Y },
    ],
  },
  {
    category: "Team & HR",
    color: "#A78BFA",
    features: [
      { label: "Employee Directory",           employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Team Messaging",               employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "View My Profile",              employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Add / Edit Employees",         employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Performance Reviews",          employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Onboarding Workflows",         employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Applicant Tracking",           employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Payroll Runs",                 employee: N, manager: N, gm: N, owner: Y, multiunit: Y, franchise: Y },
      { label: "Benefits Management",          employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "User Roles & Permissions",     employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
    ],
  },
  {
    category: "Operations & Checklists",
    color: "#FACC15",
    features: [
      { label: "Daily Checklists",             employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "SOP Library",                  employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Manager Logbook",              employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "End-of-Shift Reports",         employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Incident Reports",             employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Temperature Logs",             employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "HACCP Plans",                  employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Waste Log",                    employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
    ],
  },
  {
    category: "Training",
    color: "#F97316",
    features: [
      { label: "View Training Materials",      employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Complete Training Lessons",    employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Quizzes & Certifications",     employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Create / Edit Training",       employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Training Compliance Reports",  employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Assign Training by Role",      employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
    ],
  },
  {
    category: "Sales & Financial",
    color: "#4ADE80",
    features: [
      { label: "View Daily Sales",             employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Sales Dashboard",              employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Labor Cost Dashboard",         employee: N, manager: P, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Food Cost Dashboard",          employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Prime Cost Dashboard",         employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "P&L Reports",                  employee: N, manager: N, gm: N, owner: Y, multiunit: Y, franchise: Y },
      { label: "Budget Tracker",               employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Tip Calculator / Pool",        employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "POS Import",                   employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Accounts Payable",             employee: N, manager: N, gm: N, owner: Y, multiunit: Y, franchise: Y },
    ],
  },
  {
    category: "Inventory",
    color: "#38BDF8",
    features: [
      { label: "View Inventory",               employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Count / Update Inventory",     employee: Y, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Low Stock Alerts",             employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Recipe Costing",               employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Vendor Management",            employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Purchase Orders",              employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Theoretical vs Actual",        employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Food Cost % Tracking",         employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
    ],
  },
  {
    category: "Multi-Location & Franchise",
    color: "#E879F9",
    features: [
      { label: "Multi-Location Dashboard",     employee: N, manager: N, gm: N, owner: N, multiunit: Y, franchise: Y },
      { label: "Location Comparison Reports",  employee: N, manager: N, gm: N, owner: N, multiunit: Y, franchise: Y },
      { label: "Cross-Location Scheduling",    employee: N, manager: N, gm: N, owner: N, multiunit: Y, franchise: Y },
      { label: "Corporate SOPs",               employee: N, manager: N, gm: N, owner: N, multiunit: Y, franchise: Y },
      { label: "Region / District Management", employee: N, manager: N, gm: N, owner: N, multiunit: N, franchise: Y },
      { label: "Brand Management",             employee: N, manager: N, gm: N, owner: N, multiunit: N, franchise: Y },
      { label: "Franchise Audits",             employee: N, manager: N, gm: N, owner: N, multiunit: N, franchise: Y },
      { label: "Executive Scorecards",         employee: N, manager: N, gm: N, owner: N, multiunit: N, franchise: Y },
      { label: "Network Benchmarking",         employee: N, manager: N, gm: N, owner: N, multiunit: N, franchise: Y },
      { label: "AI Regional Manager",          employee: N, manager: N, gm: N, owner: N, multiunit: N, franchise: Y },
    ],
  },
  {
    category: "AI & Max",
    color: "#00E5FF",
    features: [
      { label: "Max AI Chat",                  employee: P, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Labor Recommendations",        employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Sales Forecasting",            employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Scheduling Suggestions",       employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Food Cost Alerts",             employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Proactive Monitoring",         employee: N, manager: N, gm: Y, owner: Y, multiunit: Y, franchise: Y },
      { label: "Executive AI Briefing",        employee: N, manager: N, gm: N, owner: Y, multiunit: Y, franchise: Y },
      { label: "Max COO (Virtual)",            employee: N, manager: N, gm: N, owner: N, multiunit: N, franchise: Y },
      { label: "Daily Voice Briefing",         employee: N, manager: Y, gm: Y, owner: Y, multiunit: Y, franchise: Y },
    ],
  },
];

function Cell({ value, color }) {
  if (value === Y) return <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: "#4ADE80" }} />;
  if (value === N) return <XCircle className="w-4 h-4 mx-auto" style={{ color: "rgba(148,185,230,0.2)" }} />;
  return <MinusCircle className="w-4 h-4 mx-auto" style={{ color: "#FACC15" }} />;
}

function CategorySection({ category, color, features, open, onToggle }) {
  return (
    <div className="mb-2">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl mb-1 text-left transition-all hover:opacity-80"
        style={{ background: `${color}10`, border: `1px solid ${color}20` }}
      >
        <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
        <span className="text-sm font-bold flex-1" style={{ color, fontFamily: "Inter" }}>{category}</span>
        <span className="text-xs" style={{ color: "rgba(148,185,230,0.4)" }}>{features.length} features</span>
        {open ? <ChevronDown className="w-4 h-4" style={{ color }} /> : <ChevronRight className="w-4 h-4" style={{ color }} />}
      </button>
      {open && (
        <div className="rounded-xl overflow-hidden" style={{ border: "1px solid rgba(56,189,248,0.07)" }}>
          {features.map((f, i) => (
            <div
              key={f.label}
              className="grid items-center px-4 py-2.5"
              style={{
                gridTemplateColumns: "1fr repeat(6, 80px)",
                background: i % 2 === 0 ? "rgba(255,255,255,0.015)" : "transparent",
                borderBottom: i < features.length - 1 ? "1px solid rgba(56,189,248,0.05)" : "none",
              }}
            >
              <span className="text-xs" style={{ color: "rgba(148,185,230,0.8)", fontFamily: "Inter" }}>{f.label}</span>
              {TIERS.map(t => <div key={t.key}><Cell value={f[t.key]} /></div>)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function FeatureMatrix() {
  const [openCategories, setOpenCategories] = useState(
    Object.fromEntries(MATRIX.map(c => [c.category, true]))
  );

  const toggleAll = (open) => {
    setOpenCategories(Object.fromEntries(MATRIX.map(c => [c.category, open])));
  };

  const allOpen = Object.values(openCategories).every(Boolean);

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full" style={{ background: "#00E5FF" }} />
          <p className="text-xs tracking-widest uppercase" style={{ color: "#00E5FF", fontFamily: "Inter" }}>Internal Blueprint</p>
        </div>
        <h1 className="text-2xl font-bold mb-1" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>Feature Matrix</h1>
        <p className="text-sm" style={{ color: "rgba(148,185,230,0.45)" }}>
          Master document — every feature mapped to its tier. This is the blueprint.
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mb-6 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.08)" }}>
        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.5)", fontFamily: "Inter" }}>Legend:</span>
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "#4ADE80" }} />
          <span className="text-xs" style={{ color: "rgba(148,185,230,0.6)" }}>Included</span>
        </div>
        <div className="flex items-center gap-1.5">
          <MinusCircle className="w-3.5 h-3.5" style={{ color: "#FACC15" }} />
          <span className="text-xs" style={{ color: "rgba(148,185,230,0.6)" }}>Partial / Limited View</span>
        </div>
        <div className="flex items-center gap-1.5">
          <XCircle className="w-3.5 h-3.5" style={{ color: "rgba(148,185,230,0.2)" }} />
          <span className="text-xs" style={{ color: "rgba(148,185,230,0.6)" }}>Not Available</span>
        </div>
        <div className="ml-auto">
          <button
            onClick={() => toggleAll(!allOpen)}
            className="text-xs px-3 py-1.5 rounded-lg"
            style={{ background: "rgba(56,189,248,0.08)", color: "#38BDF8", border: "1px solid rgba(56,189,248,0.15)" }}
          >
            {allOpen ? "Collapse All" : "Expand All"}
          </button>
        </div>
      </div>

      {/* Sticky Header */}
      <div
        className="sticky top-0 z-10 grid px-4 py-2.5 rounded-xl mb-3"
        style={{
          gridTemplateColumns: "1fr repeat(6, 80px)",
          background: "rgba(8,21,47,0.97)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(56,189,248,0.12)",
        }}
      >
        <span className="text-xs font-semibold" style={{ color: "rgba(148,185,230,0.5)", fontFamily: "Inter" }}>Feature</span>
        {TIERS.map(t => (
          <div key={t.key} className="text-center">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
              style={{ color: t.color, background: t.bg, border: `1px solid ${t.border}`, fontFamily: "Inter" }}
            >
              {t.label}
            </span>
          </div>
        ))}
      </div>

      {/* Categories */}
      {MATRIX.map(cat => (
        <CategorySection
          key={cat.category}
          {...cat}
          open={!!openCategories[cat.category]}
          onToggle={() => setOpenCategories(s => ({ ...s, [cat.category]: !s[cat.category] }))}
        />
      ))}

      {/* Footer note */}
      <div className="mt-8 p-4 rounded-xl text-center" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.06)" }}>
        <p className="text-xs" style={{ color: "rgba(148,185,230,0.35)", fontFamily: "Inter" }}>
          This matrix is the source of truth for feature gating across all tiers. Update this document when adding new features.
        </p>
      </div>
    </div>
  );
}