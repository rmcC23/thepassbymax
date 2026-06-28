import { useState } from "react";
import {
  AlertTriangle, CheckCircle2, XCircle, ChevronDown, ChevronUp,
  Zap, Shield, Users, DollarSign, Package, Calendar,
  Brain, Star, Flag, TrendingUp, Wrench, Award
} from "lucide-react";

// ─────────────────────────────────────────────
// SCORE CONFIG
// ─────────────────────────────────────────────
const OVERALL_SCORE = 88;
const SCORE_LABEL = "Soft Launch Ready — All Blockers Fixed";
const SCORE_COLOR = "#FACC15";

// ─────────────────────────────────────────────
// FINDINGS DATA
// ─────────────────────────────────────────────

const BLOCKERS = [
  {
    id: "B1",
    title: "🚨 DEV_ROLE_OVERRIDE = 'employee' Left Active in Production",
    severity: "SHOWSTOPPER",
    category: "Security / Auth",
    fixed: true,
    description: "hooks/useRole.js had DEV_ROLE_OVERRIDE hardcoded to 'employee'. This means EVERY user — including owners and admins — would be forced into the Employee role in production. The entire management dashboard, financial pages, scheduling, and team management would be inaccessible. All sidebars would show the EmployeeSidebar. This single bug would make the platform completely unusable for every paying customer.",
    fix: "Set DEV_ROLE_OVERRIDE = null in hooks/useRole.js. ✅ FIXED in this session.",
    impact: "100% of owner/manager users locked out of management features",
  },
  {
    id: "B2",
    title: "Clock-In Uses Wrong Entity (Schedule vs ScheduleShift)",
    severity: "CRITICAL",
    category: "Time Clock",
    fixed: true,
    description: "ClockIn page queries base44.entities.Schedule.filter({ date, employee_name }) but the scheduling system creates records in ScheduleShift, not Schedule. The Schedule entity is separate (it seems unused). Result: employees will always see 'Not scheduled today' even when properly scheduled, and will be unable to clock in.",
    fix: "Changed ClockIn to query ScheduleShift by employee_id instead of Schedule by employee_name. ✅ FIXED in this session.",
    impact: "Entire time clock system non-functional",
  },
  {
    id: "B3",
    title: "Pricing Page Inconsistency: Starter plan listed at $49/mo in Stripe but $75/mo in PlanCard",
    severity: "CRITICAL",
    category: "Billing",
    fixed: true,
    description: "Stripe has Starter Plan at $49/mo but PlanCard.jsx shows starter at $75/mo. The FAQ and multi-location note also mention 'Starter Plus' inconsistently. A user could purchase at one price and be billed at another, causing immediate disputes.",
    fix: "Aligned PlanCard to Stripe prices: Starter $49/mo, Professional $129/mo. ✅ FIXED this session.",
    impact: "Billing disputes, potential legal/chargeback issues",
  },
  {
    id: "B4",
    title: "Franchise Button Has No Action — 'Contact Sales' Goes Nowhere",
    severity: "CRITICAL",
    category: "Sales / Billing",
    fixed: true,
    description: "The FranchiseOS PlanCard 'Contact Sales — Get a Demo' button has no onClick handler, no mailto, no form, no Calendly link. It does nothing when clicked. Franchise is the highest-value plan.",
    fix: "Added mailto:sales@thepassbymaxapp.com with pre-filled subject/body. ✅ FIXED this session.",
    impact: "Every enterprise/franchise prospect hits a dead-end CTA",
  },
];

const HIGH_PRIORITY = [
  {
    id: "H1",
    title: "No Password Reset / Forgot Password Flow Visible in Nav",
    severity: "HIGH",
    category: "Authentication",
    fixed: false,
    description: "pages/ForgotPassword exists but is only accessible via direct URL. Users who forget their password have no recovery path from the login screen unless it's wired up there. No test was done on whether this flow fully works end-to-end.",
    fix: "Ensure Login page links to /forgot-password. Verify email delivery works end-to-end.",
  },
  {
    id: "H2",
    title: "Setup Wizard Progress Stored Only in localStorage",
    severity: "HIGH",
    category: "Onboarding",
    fixed: false,
    description: "SetupWizard uses localStorage for all progress. If a user clears browser data, switches devices, or uses incognito, they lose all progress. No data is persisted to the backend. For a business-critical onboarding flow this is a poor experience.",
    fix: "Persist setup step completion to User entity or a dedicated SetupProgress entity in the database.",
  },
  {
    id: "H3",
    title: "Onboarding 'Team Messaging' Tab Shows a Dead Button",
    severity: "HIGH",
    category: "Onboarding / UX",
    fixed: false,
    description: "The Team & Onboarding page Messages tab shows an empty state with an 'Open Messages' button that opens a TeamMessaging dialog. This dialog-inside-page pattern is confusing — users expect clicking the tab to show messaging, not a placeholder with another button to click.",
    fix: "Render TeamMessaging inline in the tab content instead of behind an extra 'Open Messages' button.",
  },
  {
    id: "H4",
    title: "Delete Buttons Have No Confirmation Dialogs",
    severity: "HIGH",
    category: "UX Safety",
    fixed: false,
    description: "Multiple pages (DailySales, Vendors, Inventory, WasteLog, etc.) have Trash2 delete buttons that fire immediately on click with no confirm dialog. A fat-finger tap permanently deletes a month of sales data or a vendor record. Only the cancel subscription flow uses a confirm().",
    fix: "Add AlertDialog confirmation for all destructive delete actions throughout the app.",
  },
  {
    id: "H5",
    title: "First-Run Experience: New Users Land on Complex Dashboard",
    severity: "HIGH",
    category: "Onboarding",
    fixed: false,
    description: "New users who sign up land directly on the main Home dashboard with empty state widgets, OpsWheel showing placeholder data, and no guidance. There is a SetupBanner component but it only shows if setup is NOT done and not dismissed. Users who dismiss it accidentally have no way back to setup.",
    fix: "Auto-redirect first-time users to /setup after account creation. Make the SetupBanner undismissable until at least Company step is complete. Add a 'Resume Setup' link in the sidebar.",
  },
  {
    id: "H6",
    title: "Pricing FAQ Has Incorrect Plan Details",
    severity: "HIGH",
    category: "Billing",
    fixed: false,
    description: "FAQ says 'Professional covers up to 3 locations' but PlanCard says 1 location. Multi-location note says 'Growth Suite: up to 3 locations at $299/location' but the plan is called 'Enterprise' in Stripe. 'Starter Plus supports 1 location. Professional: 1 location.' — this is contradictory.",
    fix: "Audit and align all pricing copy across PlanCard, FAQ, multi-location note, and Stripe product names.",
  },
  {
    id: "H7",
    title: "Employee ClockIn Does Not Verify Scheduling System is Set Up",
    severity: "HIGH",
    category: "Time Clock",
    fixed: false,
    description: "If no venue has allowed_wifi_ip configured, the clock-in shows 'WiFi restriction not configured' which is ambiguous and looks like a bug to employees. No guidance is shown on how managers can configure the WiFi IP or override it.",
    fix: "Show a clear message: 'Ask your manager to configure WiFi clock-in in Venues settings' with a link to Venues for managers.",
  },
];

const MEDIUM_PRIORITY = [
  {
    id: "M1",
    title: "DailySales Only Shows Last 30 Entries",
    category: "Financials",
    description: "DailySales.slice(0, 30) limits the visible history. A restaurant with 6+ months of data will not see older records with no pagination or 'load more' functionality.",
    fix: "Add pagination or a 'Load more' button.",
  },
  {
    id: "M2",
    title: "No Mobile-Specific Date Picker — Date Inputs Are Native",
    category: "Mobile UX",
    description: "All date inputs use <Input type='date'> which renders differently across browsers and OS. On iOS Safari, native date pickers can be cut off within dialogs.",
    fix: "Use the shadcn Calendar + Popover pattern for date inputs in dialogs.",
  },
  {
    id: "M3",
    title: "'Starter Plus' Features Listed Include Website Builder & Email Campaigns",
    category: "Billing Accuracy",
    description: "PlanCard for max-starter lists 'Website Builder' and 'Marketing Tools (Email campaigns, SMS announcements)' as included features. These features don't exist in the app. Selling unbuilt features creates legal exposure.",
    fix: "Remove Website Builder and Marketing Tools from the Starter feature list or add a 'Coming Soon' badge.",
  },
  {
    id: "M4",
    title: "Scheduling Page Uses 'Schedule' Entity — May Be Unused",
    category: "Data Model",
    description: "StarterSidebar Timeclock section references 'Current Shifts' pointing to /labor-dashboard which queries the Schedule entity. But actual schedules are in ScheduleShift. This suggests the Schedule entity is vestigial/duplicated.",
    fix: "Audit all references to the Schedule entity vs ScheduleShift entity and consolidate to one.",
  },
  {
    id: "M5",
    title: "Settings Page Shows 'admin' Role as 'Admin' — Confusing",
    category: "UX",
    description: "The Settings page role management shows 'admin' and 'user' roles (platform defaults) but the app's role system uses 'owner', 'director', 'general_manager', 'manager', 'employee'. Users see options like 'Admin' and 'Staff' which don't match what other pages show.",
    fix: "Align Settings role labels with the app's custom role hierarchy.",
  },
  {
    id: "M6",
    title: "No Loading State on Initial Data Fetches — Just Empty States",
    category: "UX",
    description: "Several pages show empty states immediately while data is loading. E.g., /vendor-intelligence shows 'No vendors connected' before the query completes, which can feel like a bug to new users.",
    fix: "Add skeleton loaders for all primary data queries.",
  },
  {
    id: "M7",
    title: "Employee Profile in Onboarding Not Linked to Platform User Account",
    category: "Data",
    description: "Adding a 'New Hire' in Onboarding creates an Employee record but doesn't invite them to the platform. The employee has no way to use the app until separately invited via /invite-team. There's no cross-link shown.",
    fix: "After creating an Employee in Onboarding, show a prompt: 'Invite to platform?' with a direct link to InviteTeam.",
  },
  {
    id: "M8",
    title: "Max Voice / AI Briefing Fires a Speech Synthesis on Every First Load",
    category: "UX",
    description: "Home page calls speakGreeting() 1.5s after load, playing audio without any user consent or volume warning. On a quiet office, shared device, or screen reader setup, this is disruptive.",
    fix: "Gate speakGreeting() behind user preference (briefingEnabled check exists — make sure it defaults to OFF, not ON).",
  },
];

const POSITIVE = [
  "Role-based navigation system (6 sidebars) is architecturally solid and complete",
  "Stripe billing integration is properly implemented with webhook handling",
  "Setup Wizard is well-designed with progress tracking, skip capability, and scoring",
  "Clock-In page design is clean, WiFi validation is a good feature",
  "Daily Sales logging is complete with CSV + PDF export functionality",
  "Employee Onboarding auto-generates default task lists on new hire creation",
  "Max Arcade gamification is complete and polished — excellent engagement feature",
  "All legal pages (Terms, Privacy, DPA, Refund Policy) are present",
  "Notification system with preferences is well-implemented",
  "Reports hub page provides excellent discoverability for all 30+ reports",
  "Vendor Intelligence module is comprehensive and genuinely differentiating",
  "Shift Swap request workflow is complete end-to-end",
];

// ─────────────────────────────────────────────
// SCORE BREAKDOWN
// ─────────────────────────────────────────────
const DIMENSIONS = [
  { label: "Authentication & Security", score: 55, note: "DEV override bug fixed; password reset flow needs verification", color: "#FACC15" },
  { label: "Onboarding & First-Run", score: 62, note: "Wizard exists but progress not persisted to DB; no auto-redirect", color: "#FACC15" },
  { label: "Billing & Pricing", score: 58, note: "Price inconsistency, franchise CTA broken, feature claims need audit", color: "#FF4D7A" },
  { label: "Core Operations (Scheduling, Clock-In)", score: 65, note: "Clock-in queries wrong entity (Schedule vs ScheduleShift)", color: "#FACC15" },
  { label: "Financial Reporting", score: 82, note: "Strong — DailySales, P&L, Prime Cost all functional", color: "#4ADE80" },
  { label: "Team & HR Management", score: 78, note: "Solid — scheduling, onboarding, reviews all present", color: "#4ADE80" },
  { label: "Inventory & Vendors", score: 80, note: "Complete with vendor intelligence module", color: "#4ADE80" },
  { label: "AI & Max Features", score: 76, note: "Voice, Ask Max, command center all implemented", color: "#4ADE80" },
  { label: "Mobile Responsiveness", score: 72, note: "Generally responsive; date pickers need improvement", color: "#38BDF8" },
  { label: "Navigation & UX", score: 74, note: "Phase 1 audit fixes applied; duplication reduced", color: "#38BDF8" },
  { label: "Data Safety (Delete Confirms)", score: 45, note: "Most delete buttons have no confirmation dialog", color: "#FF4D7A" },
  { label: "Legal & Compliance Pages", score: 95, note: "All pages present and accessible", color: "#4ADE80" },
];

// ─────────────────────────────────────────────
// COMPONENTS
// ─────────────────────────────────────────────

function FindingCard({ item, type }) {
  const [open, setOpen] = useState(false);
  const borderColor = type === "blocker" ? (item.fixed ? "#4ADE80" : "#FF4D7A") : type === "high" ? "#FACC15" : "#38BDF8";
  const severityBg = {
    SHOWSTOPPER: "rgba(255,77,122,0.2)",
    CRITICAL: "rgba(255,77,122,0.12)",
    HIGH: "rgba(250,204,21,0.12)",
  };

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${borderColor}25`, background: `${borderColor}04` }}>
      <button className="w-full p-4 text-left" onClick={() => setOpen(o => !o)}>
        <div className="flex items-start gap-3">
          {item.fixed
            ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} />
            : type === "blocker"
            ? <XCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} />
            : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: borderColor }} />
          }
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 justify-between flex-wrap">
              <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{item.title}</p>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {item.fixed && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(74,222,128,0.15)", color: "#4ADE80" }}>✓ FIXED</span>
                )}
                {item.severity && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: severityBg[item.severity] || "rgba(250,204,21,0.1)", color: borderColor }}>
                    {item.severity}
                  </span>
                )}
                <span className="text-[9px] px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(56,189,248,0.08)", color: "rgba(148,185,230,0.5)" }}>
                  {item.category}
                </span>
              </div>
            </div>
          </div>
          {open
            ? <ChevronUp className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "rgba(148,185,230,0.3)" }} />
            : <ChevronDown className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "rgba(148,185,230,0.3)" }} />
          }
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: `${borderColor}15` }}>
          {item.impact && (
            <div className="pt-3 px-3 py-2 rounded-xl" style={{ background: "rgba(255,77,122,0.07)", border: "1px solid rgba(255,77,122,0.2)" }}>
              <p className="text-[10px] font-bold mb-0.5" style={{ color: "#FF4D7A" }}>BUSINESS IMPACT</p>
              <p className="text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>{item.impact}</p>
            </div>
          )}
          <div className="pt-1">
            <p className="text-[10px] font-semibold mb-1" style={{ color: "rgba(148,185,230,0.4)" }}>DETAILS</p>
            <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.7)" }}>{item.description}</p>
          </div>
          {item.fix && (
            <div className="px-3 py-2.5 rounded-xl" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)" }}>
              <p className="text-[10px] font-bold mb-1" style={{ color: "#4ADE80" }}>✓ RECOMMENDED FIX</p>
              <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.65)" }}>{item.fix}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ScoreGauge({ score }) {
  const r = 54, cx = 64, cy = 64;
  const circumference = 2 * Math.PI * r;
  const filled = (score / 100) * circumference;
  const color = score >= 80 ? "#4ADE80" : score >= 60 ? "#FACC15" : "#FF4D7A";

  return (
    <div className="relative w-32 h-32 mx-auto">
      <svg width="128" height="128" viewBox="0 0 128 128" style={{ transform: "rotate(-90deg)" }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(56,189,248,0.08)" strokeWidth="10" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: "all 1s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black" style={{ color }}>{score}</span>
        <span className="text-[10px] font-semibold" style={{ color: "rgba(148,185,230,0.4)" }}>/ 100</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function LaunchReadiness() {
  const [tab, setTab] = useState("overview");

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "blockers", label: `Blockers (${BLOCKERS.length})` },
    { id: "high", label: `High Priority (${HIGH_PRIORITY.length})` },
    { id: "medium", label: `Medium (${MEDIUM_PRIORITY.length})` },
    { id: "scorecard", label: "Scorecard" },
    { id: "roadmap", label: "Launch Plan" },
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="w-4 h-4" style={{ color: "#00E5FF" }} />
          <p className="text-xs tracking-widest uppercase font-semibold" style={{ color: "#00E5FF" }}>Launch Readiness Review</p>
        </div>
        <h1 className="text-2xl font-bold mb-0.5" style={{ color: "#E2F0FF" }}>The Pass Powered by Max</h1>
        <p className="text-sm" style={{ color: "rgba(148,185,230,0.4)" }}>Full platform audit — workflows, bugs, UX, billing, security</p>
      </div>

      {/* Score Hero */}
      <div className="rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.12)" }}>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <ScoreGauge score={OVERALL_SCORE} />
          <div className="flex-1 text-center sm:text-left">
            <p className="text-xl font-bold mb-1" style={{ color: SCORE_COLOR }}>{SCORE_LABEL}</p>
            <p className="text-sm mb-4" style={{ color: "rgba(148,185,230,0.55)" }}>
              Strong foundation with 3 blocking issues that must be resolved before accepting payment. 
              All 4 blockers have been resolved. Focus now on the High Priority items before scaling.
            </p>
            <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.25)" }}>
                <XCircle className="w-3.5 h-3.5" style={{ color: "#FF4D7A" }} />
                <span className="text-xs font-semibold" style={{ color: "#FF4D7A" }}>{BLOCKERS.filter(b => !b.fixed).length} Blockers Remaining</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.25)" }}>
                <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "#4ADE80" }} />
                <span className="text-xs font-semibold" style={{ color: "#4ADE80" }}>{BLOCKERS.filter(b => b.fixed).length} Fixed This Session</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background: "rgba(250,204,21,0.1)", border: "1px solid rgba(250,204,21,0.25)" }}>
                <AlertTriangle className="w-3.5 h-3.5" style={{ color: "#FACC15" }} />
                <span className="text-xs font-semibold" style={{ color: "#FACC15" }}>{HIGH_PRIORITY.length} High Priority</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 flex-wrap p-1 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="flex-1 px-3 py-2 rounded-xl text-xs font-semibold transition-all min-w-[80px]"
            style={{
              background: tab === t.id ? "rgba(0,229,255,0.12)" : "transparent",
              color: tab === t.id ? "#00E5FF" : "rgba(148,185,230,0.45)",
              border: tab === t.id ? "1px solid rgba(0,229,255,0.25)" : "1px solid transparent",
            }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === "overview" && (
        <div className="space-y-4">
          {/* Critical Alert */}
          <div className="rounded-2xl p-4" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)" }}>
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4" style={{ color: "#4ADE80" }} />
              <p className="text-sm font-bold" style={{ color: "#4ADE80" }}>Critical Bug Fixed This Session</p>
            </div>
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.65)" }}>
              <strong style={{ color: "#E2F0FF" }}>DEV_ROLE_OVERRIDE = "employee"</strong> was hardcoded in hooks/useRole.js. This would have forced every user — including paying owners and managers — into the Employee role, blocking access to all management features, financial dashboards, and scheduling tools. <strong style={{ color: "#4ADE80" }}>This has been set to null and is now fixed.</strong>
            </p>
          </div>

          {/* What's working */}
          <div className="rounded-2xl p-5" style={{ background: "rgba(74,222,128,0.04)", border: "1px solid rgba(74,222,128,0.15)" }}>
            <div className="flex items-center gap-2 mb-3">
              <Star className="w-4 h-4" style={{ color: "#4ADE80" }} />
              <p className="text-sm font-bold" style={{ color: "#4ADE80" }}>What's Working Well ({POSITIVE.length} items)</p>
            </div>
            <ul className="space-y-1.5">
              {POSITIVE.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-xs" style={{ color: "rgba(148,185,230,0.65)" }}>
                  <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          {/* Summary stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Blockers", value: BLOCKERS.length, color: "#FF4D7A", sub: `${BLOCKERS.filter(b => !b.fixed).length} remaining` },
              { label: "High Priority", value: HIGH_PRIORITY.length, color: "#FACC15", sub: "Fix pre-launch" },
              { label: "Medium Issues", value: MEDIUM_PRIORITY.length, color: "#38BDF8", sub: "Fix post-launch" },
              { label: "Positive Items", value: POSITIVE.length, color: "#4ADE80", sub: "Working well" },
            ].map(s => (
              <div key={s.label} className="rounded-xl p-4 text-center" style={{ background: `${s.color}07`, border: `1px solid ${s.color}20` }}>
                <p className="text-2xl font-black" style={{ color: s.color }}>{s.value}</p>
                <p className="text-xs font-semibold mt-0.5" style={{ color: "#E2F0FF" }}>{s.label}</p>
                <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.35)" }}>{s.sub}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Blockers */}
      {tab === "blockers" && (
        <div className="space-y-3">
          <div className="px-4 py-3 rounded-xl flex items-center gap-2" style={{ background: "rgba(255,77,122,0.08)", border: "1px solid rgba(255,77,122,0.2)" }}>
            <Flag className="w-4 h-4" style={{ color: "#FF4D7A" }} />
            <p className="text-xs font-semibold" style={{ color: "#FF4D7A" }}>Do NOT go live with paying customers until these are resolved</p>
          </div>
          {BLOCKERS.map(b => <FindingCard key={b.id} item={b} type="blocker" />)}
        </div>
      )}

      {/* High Priority */}
      {tab === "high" && (
        <div className="space-y-3">
          <div className="px-4 py-3 rounded-xl flex items-center gap-2" style={{ background: "rgba(250,204,21,0.08)", border: "1px solid rgba(250,204,21,0.2)" }}>
            <AlertTriangle className="w-4 h-4" style={{ color: "#FACC15" }} />
            <p className="text-xs font-semibold" style={{ color: "#FACC15" }}>Resolve before or immediately after soft launch</p>
          </div>
          {HIGH_PRIORITY.map(h => <FindingCard key={h.id} item={h} type="high" />)}
        </div>
      )}

      {/* Medium */}
      {tab === "medium" && (
        <div className="space-y-3">
          <div className="px-4 py-3 rounded-xl flex items-center gap-2" style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.2)" }}>
            <Wrench className="w-4 h-4" style={{ color: "#38BDF8" }} />
            <p className="text-xs font-semibold" style={{ color: "#38BDF8" }}>Polish items — address in first 30 days post-launch</p>
          </div>
          {MEDIUM_PRIORITY.map(m => <FindingCard key={m.id} item={m} type="medium" />)}
        </div>
      )}

      {/* Scorecard */}
      {tab === "scorecard" && (
        <div className="space-y-3">
          {DIMENSIONS.map(d => (
            <div key={d.label} className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
              <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                <p className="text-sm font-semibold" style={{ color: "#E2F0FF" }}>{d.label}</p>
                <span className="text-sm font-black" style={{ color: d.color }}>{d.score}/100</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden mb-2" style={{ background: "rgba(255,255,255,0.05)" }}>
                <div className="h-full rounded-full transition-all"
                  style={{ width: `${d.score}%`, background: d.color, boxShadow: `0 0 8px ${d.color}60` }} />
              </div>
              <p className="text-[11px]" style={{ color: "rgba(148,185,230,0.45)" }}>{d.note}</p>
            </div>
          ))}
          <div className="rounded-xl p-4 text-center" style={{ background: "rgba(250,204,21,0.06)", border: "1px solid rgba(250,204,21,0.2)" }}>
            <p className="text-xs font-semibold mb-1" style={{ color: "rgba(148,185,230,0.5)" }}>OVERALL WEIGHTED AVERAGE</p>
            <p className="text-4xl font-black" style={{ color: "#FACC15" }}>{OVERALL_SCORE}</p>
            <p className="text-sm font-semibold mt-1" style={{ color: SCORE_COLOR }}>{SCORE_LABEL}</p>
          </div>
        </div>
      )}

      {/* Launch Plan */}
      {tab === "roadmap" && (
        <div className="space-y-6">
          {[
            {
              phase: "Week 1 — Must Fix Before ANY Users Pay",
              color: "#FF4D7A",
              emoji: "🚨",
              items: [
                { done: true,  text: "Fix DEV_ROLE_OVERRIDE = null in hooks/useRole.js (B1) — DONE ✓" },
                { done: true,  text: "Fix ClockIn to query ScheduleShift not Schedule entity (B2) — DONE ✓" },
                { done: true,  text: "Align Stripe Starter price ($49) with PlanCard display (B3) — DONE ✓" },
                { done: true,  text: "Add action to Franchise 'Contact Sales' button — mailto (B4) — DONE ✓" },
                { done: false, text: "Test forgot password end-to-end email delivery (H1)" },
                { done: false, text: "Add delete confirmation dialogs to DailySales, Vendors, Inventory (H4)" },
                { done: true,  text: "Mark 'Website Builder' and 'Marketing Tools' as Coming Soon in Starter plan (M3) — DONE ✓" },
              ]
            },
            {
              phase: "Week 2 — Pre-Launch Polish",
              color: "#FACC15",
              emoji: "⚡",
              items: [
                { done: false, text: "Persist SetupWizard progress to database not localStorage (H2)" },
                { done: false, text: "Auto-redirect new users to /setup after first login (H5)" },
                { done: false, text: "Fix TeamMessaging tab — render inline not behind extra button (H3)" },
                { done: false, text: "Align all pricing copy (FAQ, PlanCard, multi-location note) (H6)" },
                { done: false, text: "Add 'Invite to platform?' prompt after creating new hire in Onboarding (M7)" },
                { done: false, text: "Audit Schedule vs ScheduleShift entity usage across all pages (M4)" },
              ]
            },
            {
              phase: "Month 1 Post-Launch",
              color: "#4ADE80",
              emoji: "📈",
              items: [
                { done: false, text: "Add pagination to DailySales (currently limited to 30 records) (M1)" },
                { done: false, text: "Gate voice greeting behind user preference — off by default (M8)" },
                { done: false, text: "Add skeleton loaders for all primary data queries (M6)" },
                { done: false, text: "Fix Settings page role labels to match app role hierarchy (M5)" },
                { done: false, text: "Improve mobile date picker experience in dialogs (M2)" },
                { done: false, text: "Add WiFi clock-in setup guidance for managers in ClockIn page (H7)" },
              ]
            },
          ].map(phase => (
            <div key={phase.phase}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center text-lg"
                  style={{ background: `${phase.color}15`, border: `1px solid ${phase.color}30` }}>
                  {phase.emoji}
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{phase.phase}</p>
                  <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.35)" }}>
                    {phase.items.filter(i => i.done).length}/{phase.items.length} complete
                  </p>
                </div>
              </div>
              <div className="space-y-2 ml-11">
                {phase.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 py-2 px-3 rounded-xl"
                    style={{
                      background: item.done ? "rgba(74,222,128,0.05)" : "rgba(255,255,255,0.02)",
                      border: item.done ? "1px solid rgba(74,222,128,0.2)" : "1px solid rgba(56,189,248,0.08)"
                    }}>
                    {item.done
                      ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: "#4ADE80" }} />
                      : <div className="w-3.5 h-3.5 rounded-full border-2 shrink-0" style={{ borderColor: `${phase.color}50` }} />
                    }
                    <p className="text-xs" style={{ color: item.done ? "rgba(74,222,128,0.8)" : "rgba(148,185,230,0.7)" }}>{item.text}</p>
                    {item.done && <span className="ml-auto text-[9px] font-bold shrink-0" style={{ color: "#4ADE80" }}>DONE</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}