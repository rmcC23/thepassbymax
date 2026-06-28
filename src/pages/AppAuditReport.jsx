import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, CheckCircle2, Clock, Zap, ChevronDown, ChevronUp,
  XCircle, ArrowRight, Layers, Navigation, Copy, Wrench, TrendingUp,
  Flag, Star, Circle
} from "lucide-react";

// ── Data ──────────────────────────────────────────────────────────

const CRITICAL = [
  {
    id: "C1",
    title: "Duplicate Dashboard Pages Per Role",
    impact: "Confusing",
    category: "Duplicate",
    details: "There are 6 separate home/dashboard pages: Home, ManagerHome, OwnerHome, FranchiseHome, SupervisorHome, EmployeeHome — plus ManagerDashboard (Operations Center). The '/' route renders Home for all admin/MaxOS users while role-specific dashboards exist at separate URLs but are never the landing page for those roles. ManagerDashboard (/manager-dashboard) duplicates ManagerHome (/manager-home) almost entirely.",
    affected: ["/", "/manager-home", "/manager-dashboard", "/owner-home", "/franchise-home", "/supervisor-home"],
    fix: "Map '/' to the correct role-specific home via the router OR redirect on mount. Merge ManagerDashboard into ManagerHome — they serve the same audience. The MaxOSSidebar lists both 'Dashboard' (/) AND 'Operations Center' (/manager-dashboard) under HOME — this is redundant.",
    effort: "Medium",
  },
  {
    id: "C2",
    title: "Ask Max Appears 3x in MaxOS Sidebar",
    impact: "Confusing",
    category: "Duplicate",
    details: "The MaxOSSidebar has 'Ask Max' listed under both the MAX COMMAND CENTER section and again under MAX AI section. The MAX COMMAND CENTER also has 'Command Center' (/max-command-center) which is a separate page from 'Ask Max' (/ai-assistant), and a Voice Assistant entry — creating 3 different ways to talk to Max visible simultaneously.",
    affected: ["/max-command-center", "/ai-assistant", "/voice-assistant"],
    fix: "Remove the duplicate 'Ask Max' from MAX AI section. Keep it only in MAX COMMAND CENTER. Rename the MaxAI section to 'AI Tools' and remove items already in Command Center.",
    effort: "Low",
  },
  {
    id: "C3",
    title: "Training Center + Training Library = Same Feature",
    impact: "Confusing",
    category: "Duplicate",
    details: "Both /training-center and /training-library appear in every sidebar that has training. 'Training Library' is also a sub-feature of 'Training Center'. Users see two items in nav that appear identical, with no clear distinction between them.",
    affected: ["/training-center", "/training-library"],
    fix: "Merge Training Library into Training Center as a tab. Remove /training-library from all sidebars. Keep one nav item: 'Training'.",
    effort: "Low",
  },
  {
    id: "C4",
    title: "Daily Checklists + Tasks/Checklists = Overlapping Modules",
    impact: "Confusing",
    category: "Duplicate",
    details: "/daily-checklists and /tasks-checklists are separate pages both in the nav. The MaxOS sidebar has BOTH 'Tasks' (/tasks-checklists) AND 'Checklists' (/daily-checklists) under DAILY OPERATIONS. ManagerDashboard also has a ChecklistsPanel that points to /daily-checklists. Users don't know which to use.",
    affected: ["/daily-checklists", "/tasks-checklists"],
    fix: "Consolidate into one page with tabs: 'Tasks' tab and 'Checklists' tab. Remove one nav item from all sidebars. Keep /tasks-checklists as the canonical URL.",
    effort: "Medium",
  },
  {
    id: "C5",
    title: "SOPs + Training Library + Recipes All Show in Different Sections",
    impact: "Fragmented UX",
    category: "Navigation",
    details: "SOPs (/sops), Training Library (/training-library), and Recipes (/recipes) are all knowledge-base content but appear scattered across TEAM MANAGEMENT, MAX AI, and GROWTH sections. Recipe Library appears under GROWTH but is actually an operational tool.",
    affected: ["/sops", "/training-library", "/recipes"],
    fix: "Create a 'Knowledge Base' nav group containing: SOPs, Training, Recipes, Menu Builder. Remove these from their current scattered positions.",
    effort: "Low",
  },
  {
    id: "C6",
    title: "Venue Reports + Labor Dashboard + LaborReports = 3 Labor Report Pages",
    impact: "Confusing",
    category: "Duplicate",
    details: "/venue-reports, /labor-dashboard, and /labor-reports are three separate pages covering overlapping labor data. StarterSidebar puts /venue-reports under BOTH Timeclock (as 'Timecards') AND Financials (as 'Weekly Sales'). LaborDashboard (/labor-dashboard) is only in StarterSidebar.",
    affected: ["/venue-reports", "/labor-dashboard", "/labor-reports"],
    fix: "Merge into a single Labor & Attendance hub with sub-tabs. Remove individual nav entries. Expose one 'Labor Reports' link per sidebar.",
    effort: "Medium",
  },
  {
    id: "C7",
    title: "Website Builder Link Goes to /landing (Landing Page Preview)",
    impact: "Broken Feature",
    category: "Broken",
    details: "The MaxOS sidebar GROWTH section contains 'Website Builder' pointing to /landing. This route renders the app's public landing/marketing page, NOT a website builder tool. Users expecting to build their restaurant website land on the app's own marketing page.",
    affected: ["/landing"],
    fix: "Remove 'Website Builder' from the nav entirely, or replace it with an actual website builder feature. The /landing route should be excluded from authenticated nav.",
    effort: "Low",
  },
  {
    id: "C8",
    title: "MaxCommandCenter Page vs MaxCommandCenter Component",
    impact: "Confusing",
    category: "Duplicate",
    details: "There is a /max-command-center PAGE and a MaxCommandCenter COMPONENT embedded in EmployeeHome. The page at /max-command-center is separate from the embedded component. The MaxOS sidebar links to the page but the MaxOSSidebar description says 'Command Center' — while the EmployeeHome embeds the component directly. These are two different things with the same name.",
    affected: ["/max-command-center"],
    fix: "Rename the embedded component to 'AskMaxWidget' or 'MaxAIWidget' to distinguish it from the full Command Center page.",
    effort: "Low",
  },
];

const IMPORTANT = [
  {
    id: "I1",
    title: "Staff Availability Appears Twice in StarterSidebar",
    impact: "Redundant",
    category: "Duplicate",
    details: "StarterSidebar lists /staff-availability under both Schedule (as 'Availability') AND Employees (as 'Availability'). Same page, same label, two menu positions.",
    affected: ["/staff-availability"],
    fix: "Keep it only under Schedule. Remove from Employees section.",
    effort: "Low",
  },
  {
    id: "I2",
    title: "Invoices + Accounts Payable + Invoice Reader = 3 Invoice Features",
    impact: "Fragmented",
    category: "Duplicate",
    details: "/invoice-reader (AI invoice scanning), /accounts-payable (AP management), and 'Invoices' (/invoice-reader) all handle invoices. MaxOS sidebar shows both 'Invoices' and 'Accounts Payable' under FINANCIALS as separate items.",
    affected: ["/invoice-reader", "/accounts-payable"],
    fix: "Merge Invoice Reader into Accounts Payable as a tab called 'Scan Invoice'. One nav item: 'Accounts Payable'.",
    effort: "Medium",
  },
  {
    id: "I3",
    title: "Food Cost (3 pages) + Dish Costing + Recipe Adjuster All Overlap",
    impact: "Fragmented",
    category: "Duplicate",
    details: "/food-cost, /food-cost-dashboard, /dish-costing, and /recipe-adjuster are four separate food-cost-related pages. MaxOS sidebar has both 'Food Cost' (FINANCIALS) and 'Dish Costing' + 'Recipe Adjuster' (MAX AI). FoodCost Calculator (/food-cost) is a simpler version of DishCosting (/dish-costing).",
    affected: ["/food-cost", "/food-cost-dashboard", "/dish-costing", "/recipe-adjuster"],
    fix: "Consolidate /food-cost and /dish-costing into one page with tabs. Move /recipe-adjuster as a sub-tab of the Recipe Library. Sidebar should show: 'Food Cost Dashboard' and 'Recipe Costing'.",
    effort: "Medium",
  },
  {
    id: "I4",
    title: "Max Scheduler vs AI Scheduling Marketplace Add-On vs Scheduling Page",
    impact: "Confusing",
    category: "Duplicate",
    details: "/max-scheduler (Max AI builds the schedule) and /scheduling (main scheduling page) both exist. Marketplace also has an 'AI Scheduling' add-on that references the same concept. MaxOSSidebar has 'Max Scheduler' under MAX AI and 'Scheduling' under DAILY OPERATIONS — users don't know the difference.",
    affected: ["/max-scheduler", "/scheduling"],
    fix: "Make Max Scheduler a tab WITHIN the Scheduling page (e.g., 'AI Build' tab). Remove the separate /max-scheduler page or redirect to /scheduling#ai-builder.",
    effort: "Medium",
  },
  {
    id: "I5",
    title: "Manager Logbook + Daily Journal + End of Shift = 3 Manager Writing Tools",
    impact: "Fragmented",
    category: "Duplicate",
    details: "/manager-logbook, /daily-journal, and /end-of-shift are three separate places managers are expected to write notes. All overlap in purpose.",
    affected: ["/manager-logbook", "/daily-journal", "/end-of-shift"],
    fix: "Create a unified 'Manager Log' page with tabs: Daily Entry, Shift Report, Logbook History. Reduce to one nav item.",
    effort: "Medium",
  },
  {
    id: "I6",
    title: "Notifications Page + Notification Preferences = Orphaned Settings",
    impact: "Incomplete",
    category: "Navigation",
    details: "/notification-preferences exists but is not linked from /notifications or the sidebar. Users can only find it via direct URL. The MaxOS footer links to /notifications but not preferences.",
    affected: ["/notifications", "/notification-preferences"],
    fix: "Add a 'Notification Settings' link inside the /notifications page. Remove /notification-preferences as a standalone route — integrate it as a settings modal.",
    effort: "Low",
  },
  {
    id: "I7",
    title: "Widgets Page (/widgets) Not in Any Navigation",
    impact: "Hidden Feature",
    category: "Navigation",
    details: "/widgets exists and has a route in App.jsx but does not appear in any sidebar or bottom dock for any role. It's a completely orphaned page.",
    affected: ["/widgets"],
    fix: "Add 'Dashboard Widgets' to Settings, or link from the main Home dashboard with a 'Customize' button.",
    effort: "Low",
  },
  {
    id: "I8",
    title: "MaxAvatars vs MaxAvatarSelect = Two Avatar Pages",
    impact: "Confusing",
    category: "Duplicate",
    details: "/max-avatars and /max-avatar-select are two separate avatar-related pages. MaxOSSidebar footer links to /max-avatar-select. Settings page also has avatar selection. Three paths to change an avatar.",
    affected: ["/max-avatars", "/max-avatar-select"],
    fix: "Consolidate to a single /avatar-settings page. Remove /max-avatars or redirect it. Remove from footer, add as profile setting.",
    effort: "Low",
  },
  {
    id: "I9",
    title: "LaborAnalyticsDashboard Not in Any Primary Navigation",
    impact: "Hidden Feature",
    category: "Navigation",
    details: "/labor-analytics-dashboard is under MAX AI in MaxOSSidebar but missing from all other sidebars including ManagerSidebar and OwnerSidebar — who are the primary users of labor analytics.",
    affected: ["/labor-analytics-dashboard"],
    fix: "Add to OwnerSidebar and ManagerSidebar under Financials or a combined Labor section.",
    effort: "Low",
  },
  {
    id: "I10",
    title: "Shift Reports Page vs End of Shift = Near-Duplicate Workflows",
    impact: "Confusing",
    category: "Duplicate",
    details: "/shift-reports and /end-of-shift both handle shift-end documentation. ManagerDashboard's ShiftReportsPanel links to /clock-in (wrong link — should go to /shift-reports).",
    affected: ["/shift-reports", "/end-of-shift"],
    fix: "Merge into one page. Fix the broken ManagerDashboard link that sends users to /clock-in instead of /shift-reports.",
    effort: "Medium",
  },
];

const FUTURE = [
  {
    id: "F1",
    title: "Unify Role-Specific Home Pages with a Single Smart Dashboard",
    details: "Replace 6 role-specific home pages with one smart '/' route that dynamically renders the right widgets based on role. This would reduce code dramatically and make the app easier to maintain.",
    effort: "High",
  },
  {
    id: "F2",
    title: "Global Search Across All Pages",
    details: "With 80+ pages, users need a CMD+K or spotlight-style search to find features fast. Currently there's no global navigation search.",
    effort: "Medium",
  },
  {
    id: "F3",
    title: "Onboarding Wizard as True First-Run Experience",
    details: "/setup and /onboarding both exist. New users are not automatically sent to setup. There's no gating or progress tracker visible in the main nav post-setup.",
    effort: "Medium",
  },
  {
    id: "F4",
    title: "Consolidate All AI Features Into a Single 'Max' Section",
    details: "AI features are split across: MAX COMMAND CENTER, MAX AI, floating buttons, and individual page integrations. A single consolidated 'Max Intelligence' section in nav would clarify the value proposition.",
    effort: "Medium",
  },
  {
    id: "F5",
    title: "Remove or Rebrand /feature-matrix, /founding-partner, /demo Pages",
    details: "These marketing/internal pages are in the authenticated app shell with full navigation. They should either be moved to public routes or removed from the nav-accessible app.",
    effort: "Low",
  },
  {
    id: "F6",
    title: "Consolidate All Inventory Features Into Tabbed Hub",
    details: "/inventory, /order-guide, /purchase-orders, /waste-log, /theoretical-actual, /price-trends, /vendors, /vendor-intelligence are 8 separate pages all under inventory. A tabbed hub would eliminate nav clutter.",
    effort: "High",
  },
  {
    id: "F7",
    title: "MultiUnitDashboard + FranchiseOS + FranchiseHome = Three Executive Pages",
    details: "/multi-unit, /franchise-os, and /franchise-home all serve franchise/multi-unit operators. They should be merged into one Franchise Command Center with tabs.",
    effort: "Medium",
  },
  {
    id: "F8",
    title: "Video Rooms Feature Needs Real Integration",
    details: "/video-rooms appears to be a stub feature. If it uses a real video provider it needs proper setup instructions; if not, it should be hidden from navigation until complete.",
    effort: "Medium",
  },
];

const STATS = [
  { label: "Total Routes", value: "80+", color: "#00E5FF" },
  { label: "Critical Issues", value: CRITICAL.length, color: "#FF4D7A" },
  { label: "Important Issues", value: IMPORTANT.length, color: "#FACC15" },
  { label: "Future Enhancements", value: FUTURE.length, color: "#4ADE80" },
  { label: "Phase 1 Fixed", value: "10", color: "#4ADE80" },
  { label: "Orphaned Pages", value: 1, color: "#F97316" },
];

const EFFORT_COLORS = { Low: "#4ADE80", Medium: "#FACC15", High: "#FF4D7A" };
const CAT_COLORS = {
  Duplicate: "#FF4D7A",
  Navigation: "#FACC15",
  Broken: "#F97316",
  Fragmented: "#A78BFA",
  Incomplete: "#38BDF8",
};

function IssueCard({ issue, priority }) {
  const [open, setOpen] = useState(false);
  const borderColor = priority === "critical" ? "#FF4D7A" : priority === "important" ? "#FACC15" : "#4ADE80";

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${borderColor}22`, background: `${borderColor}04` }}>
      <button className="w-full p-4 text-left" onClick={() => setOpen(o => !o)}>
        <div className="flex items-start gap-3">
          <span className="text-[10px] font-black px-2 py-1 rounded-lg shrink-0 mt-0.5"
            style={{ background: `${borderColor}15`, color: borderColor }}>{issue.id}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{issue.title}</p>
              <div className="flex items-center gap-2 shrink-0">
                {issue.category && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: `${CAT_COLORS[issue.category]}15`, color: CAT_COLORS[issue.category] }}>
                    {issue.category}
                  </span>
                )}
                {issue.effort && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: `${EFFORT_COLORS[issue.effort]}15`, color: EFFORT_COLORS[issue.effort] }}>
                    {issue.effort} effort
                  </span>
                )}
              </div>
            </div>
          </div>
          {open ? <ChevronUp className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }} />
                : <ChevronDown className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }} />}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: `${borderColor}18` }}>
          <div className="pt-3">
            <p className="text-xs font-semibold mb-1" style={{ color: "rgba(148,185,230,0.5)" }}>PROBLEM</p>
            <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.75)" }}>{issue.details}</p>
          </div>

          {issue.affected && (
            <div>
              <p className="text-xs font-semibold mb-1.5" style={{ color: "rgba(148,185,230,0.5)" }}>AFFECTED ROUTES</p>
              <div className="flex flex-wrap gap-1.5">
                {issue.affected.map(path => (
                  <Link key={path} to={path}
                    className="text-[10px] font-mono px-2 py-1 rounded-lg hover:opacity-80 transition-opacity"
                    style={{ background: "rgba(255,255,255,0.06)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.15)" }}>
                    {path}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {issue.fix && (
            <div className="px-3 py-2.5 rounded-xl" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.18)" }}>
              <p className="text-[10px] font-semibold mb-1" style={{ color: "#4ADE80" }}>✓ RECOMMENDED FIX</p>
              <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.7)" }}>{issue.fix}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FutureCard({ issue }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: "rgba(74,222,128,0.04)", border: "1px solid rgba(74,222,128,0.15)" }}>
      <div className="flex items-start gap-3">
        <span className="text-[10px] font-black px-2 py-1 rounded-lg shrink-0"
          style={{ background: "rgba(74,222,128,0.12)", color: "#4ADE80" }}>{issue.id}</span>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{issue.title}</p>
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full"
              style={{ background: `${EFFORT_COLORS[issue.effort]}15`, color: EFFORT_COLORS[issue.effort] }}>
              {issue.effort} effort
            </span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.55)" }}>{issue.details}</p>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────
export default function AppAuditReport() {
  const [activeSection, setActiveSection] = useState("overview");

  const sections = [
    { id: "overview",   label: "Overview" },
    { id: "critical",   label: `Critical (${CRITICAL.length})` },
    { id: "important",  label: `Important (${IMPORTANT.length})` },
    { id: "future",     label: `Future (${FUTURE.length})` },
    { id: "roadmap",    label: "Roadmap" },
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Wrench className="w-4 h-4" style={{ color: "#00E5FF" }} />
          <p className="text-xs tracking-widest uppercase font-semibold" style={{ color: "#00E5FF" }}>Internal Audit</p>
        </div>
        <h1 className="text-2xl font-bold mb-1" style={{ color: "#E2F0FF" }}>App Audit Report</h1>
        <p className="text-sm" style={{ color: "rgba(148,185,230,0.45)" }}>
          Full analysis of duplicates, broken flows, navigation issues, and launch readiness
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-6">
        {STATS.map(s => (
          <div key={s.label} className="rounded-xl p-3 text-center" style={{ background: `${s.color}08`, border: `1px solid ${s.color}18` }}>
            <p className="text-xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-[9px] leading-tight mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 flex-wrap mb-6 p-1 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
        {sections.map(s => (
          <button key={s.id} onClick={() => setActiveSection(s.id)}
            className="flex-1 px-3 py-2 rounded-xl text-xs font-semibold transition-all min-w-[80px]"
            style={{
              background: activeSection === s.id ? "rgba(0,229,255,0.12)" : "transparent",
              color: activeSection === s.id ? "#00E5FF" : "rgba(148,185,230,0.45)",
              border: activeSection === s.id ? "1px solid rgba(0,229,255,0.25)" : "1px solid transparent",
            }}>
            {s.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeSection === "overview" && (
        <div className="space-y-4">
          <div className="rounded-2xl p-5" style={{ background: "rgba(255,77,122,0.06)", border: "1px solid rgba(255,77,122,0.2)" }}>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4" style={{ color: "#FF4D7A" }} />
              <p className="text-sm font-bold" style={{ color: "#FF4D7A" }}>Top Findings Summary</p>
            </div>
            <ul className="space-y-2 text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>
              <li className="flex items-start gap-2"><XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} /> The app has <strong style={{ color: "#E2F0FF" }}>6 separate home/dashboard pages</strong> for different roles, but the router sends ALL admin users to the same Home page regardless of role.</li>
              <li className="flex items-start gap-2"><XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} /> <strong style={{ color: "#E2F0FF" }}>Ask Max appears twice</strong> in the MaxOS sidebar — once in Command Center and again in MAX AI.</li>
              <li className="flex items-start gap-2"><XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} /> <strong style={{ color: "#E2F0FF" }}>Training Center and Training Library</strong> are two menu items for the same feature.</li>
              <li className="flex items-start gap-2"><XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} /> <strong style={{ color: "#E2F0FF" }}>"Website Builder"</strong> in the nav links to the app's own public landing/marketing page — not a website builder tool.</li>
              <li className="flex items-start gap-2"><XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} /> <strong style={{ color: "#E2F0FF" }}>3 invoice-related pages</strong>, 3 labor report pages, 3 manager writing tools, 4 food cost pages — each as separate nav items.</li>
              <li className="flex items-start gap-2"><XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} /> <strong style={{ color: "#E2F0FF" }}>Widgets page (/widgets)</strong> exists in the app but appears in no navigation — completely orphaned.</li>
            </ul>
          </div>

          <div className="rounded-2xl p-5" style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.18)" }}>
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4" style={{ color: "#4ADE80" }} />
              <p className="text-sm font-bold" style={{ color: "#4ADE80" }}>What's Working Well</p>
            </div>
            <ul className="space-y-2 text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} /> Role-based navigation is architecturally solid — separate sidebars per role is the right pattern.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} /> Favorites system in MaxOSSidebar is a great UX feature for power users.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} /> Employee portal (EmployeeHome, MySchedule, MaxArcade) is well scoped and separate from management tools.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} /> Reports page is an excellent hub — all reports in one organized directory.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} /> Marketplace/add-on model is clear and well-designed.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} /> Max Arcade gamification is complete and polished as a standalone feature.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Critical */}
      {activeSection === "critical" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl mb-2"
            style={{ background: "rgba(255,77,122,0.08)", border: "1px solid rgba(255,77,122,0.2)" }}>
            <Flag className="w-4 h-4" style={{ color: "#FF4D7A" }} />
            <p className="text-xs font-semibold" style={{ color: "#FF4D7A" }}>
              Fix before launch — these directly hurt user experience and first impressions
            </p>
          </div>
          {CRITICAL.map(issue => <IssueCard key={issue.id} issue={issue} priority="critical" />)}
        </div>
      )}

      {/* Important */}
      {activeSection === "important" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl mb-2"
            style={{ background: "rgba(250,204,21,0.08)", border: "1px solid rgba(250,204,21,0.2)" }}>
            <AlertTriangle className="w-4 h-4" style={{ color: "#FACC15" }} />
            <p className="text-xs font-semibold" style={{ color: "#FACC15" }}>
              Fix in first sprint post-launch — reduces confusion and support overhead
            </p>
          </div>
          {IMPORTANT.map(issue => <IssueCard key={issue.id} issue={issue} priority="important" />)}
        </div>
      )}

      {/* Future */}
      {activeSection === "future" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl mb-2"
            style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
            <Star className="w-4 h-4" style={{ color: "#4ADE80" }} />
            <p className="text-xs font-semibold" style={{ color: "#4ADE80" }}>
              Strategic improvements for v2 — high polish, lower urgency
            </p>
          </div>
          {FUTURE.map(issue => <FutureCard key={issue.id} issue={issue} />)}
        </div>
      )}

      {/* Roadmap */}
      {activeSection === "roadmap" && (
        <div className="space-y-6">
          {/* Phase 1 */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,77,122,0.15)", border: "1px solid rgba(255,77,122,0.3)" }}>
                <span className="text-sm font-black" style={{ color: "#FF4D7A" }}>1</span>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>Phase 1 — Pre-Launch Fixes</p>
                <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>Estimated: 2–3 days · All low/medium effort</p>
              </div>
            </div>
            <div className="space-y-2 ml-11">
              {[
                { id: "C2", label: "Remove duplicate Ask Max from MAX AI sidebar section" },
                { id: "C3", label: "Merge Training Library into Training Center — one nav item" },
                { id: "C7", label: "Remove 'Website Builder' nav link (points to marketing page)" },
                { id: "C8", label: "Rename MaxCommandCenter component to avoid confusion with page" },
                { id: "I1", label: "Remove duplicate Staff Availability from StarterSidebar Employees" },
                { id: "I6", label: "Link Notification Preferences from Notifications page" },
                { id: "I7", label: "Add Widgets page to Settings or Home with a 'Customize' link" },
                { id: "I8", label: "Consolidate MaxAvatars + MaxAvatarSelect to one page" },
                { id: "I9", label: "Add Labor Analytics to OwnerSidebar and ManagerSidebar" },
                { id: "I10", label: "Fix broken ManagerDashboard link (/clock-in → /shift-reports)" },
              ].map(item => (
                <div key={item.id} className="flex items-center gap-2.5 py-2 px-3 rounded-xl"
                  style={{ background: "rgba(74,222,128,0.04)", border: "1px solid rgba(74,222,128,0.18)" }}>
                  <CheckCircle2 className="w-3 h-3 shrink-0" style={{ color: "#4ADE80" }} />
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "rgba(74,222,128,0.12)", color: "#4ADE80" }}>{item.id}</span>
                  <p className="text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>{item.label}</p>
                  <span className="ml-auto text-[9px] font-bold" style={{ color: "#4ADE80" }}>DONE ✓</span>
                </div>
              ))}
            </div>
          </div>

          {/* Phase 2 */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "rgba(250,204,21,0.15)", border: "1px solid rgba(250,204,21,0.3)" }}>
                <span className="text-sm font-black" style={{ color: "#FACC15" }}>2</span>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>Phase 2 — Consolidation Sprint</p>
                <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>Estimated: 1–2 weeks · Medium effort items</p>
              </div>
            </div>
            <div className="space-y-2 ml-11">
              {[
                { id: "C1", label: "Fix role-based routing — redirect users to their role-specific home on login" },
                { id: "C4", label: "Merge Daily Checklists + Tasks into one tabbed page" },
                { id: "C5", label: "Create Knowledge Base nav group (SOPs, Training, Recipes)" },
                { id: "C6", label: "Merge Venue Reports + Labor Dashboard + Labor Reports into Labor hub" },
                { id: "I2", label: "Merge Invoice Reader into Accounts Payable as a tab" },
                { id: "I3", label: "Consolidate Food Cost + Dish Costing into one page with tabs" },
                { id: "I4", label: "Move Max Scheduler into Scheduling page as AI tab" },
                { id: "I5", label: "Merge Manager Logbook + Daily Journal + End of Shift into Manager Log" },
              ].map(item => (
                <div key={item.id} className="flex items-center gap-2.5 py-2 px-3 rounded-xl"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
                  <Circle className="w-3 h-3 shrink-0" style={{ color: "rgba(148,185,230,0.3)" }} />
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "rgba(250,204,21,0.12)", color: "#FACC15" }}>{item.id}</span>
                  <p className="text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Phase 3 */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.3)" }}>
                <span className="text-sm font-black" style={{ color: "#4ADE80" }}>3</span>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>Phase 3 — Strategic V2 Enhancements</p>
                <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>Post-launch · Higher effort, high ROI</p>
              </div>
            </div>
            <div className="space-y-2 ml-11">
              {[
                { id: "F1", label: "Smart unified Dashboard that renders role-appropriate widgets" },
                { id: "F2", label: "Global CMD+K search across all 80+ features" },
                { id: "F4", label: "Consolidated 'Max Intelligence' AI section in all sidebars" },
                { id: "F6", label: "Inventory Hub — all 8 inventory pages as tabs in one view" },
                { id: "F7", label: "Franchise Command Center — merge multi-unit + franchise-os + franchise-home" },
                { id: "F3", label: "Gated first-run onboarding — auto-redirect new users to /setup" },
                { id: "F5", label: "Move /feature-matrix, /founding-partner, /demo off authenticated nav" },
                { id: "F8", label: "Video Rooms — complete integration or remove from nav" },
              ].map(item => (
                <div key={item.id} className="flex items-center gap-2.5 py-2 px-3 rounded-xl"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
                  <Circle className="w-3 h-3 shrink-0" style={{ color: "rgba(148,185,230,0.3)" }} />
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "rgba(74,222,128,0.12)", color: "#4ADE80" }}>{item.id}</span>
                  <p className="text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Effort legend */}
          <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
            <p className="text-xs font-semibold mb-3" style={{ color: "rgba(148,185,230,0.5)" }}>EFFORT LEGEND</p>
            <div className="flex gap-4 flex-wrap">
              {[["Low", "#4ADE80", "< 1 hour"], ["Medium", "#FACC15", "1–4 hours"], ["High", "#FF4D7A", "1–3 days"]].map(([label, color, time]) => (
                <div key={label} className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: `${color}15`, color }}>{label}</span>
                  <span className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>{time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}