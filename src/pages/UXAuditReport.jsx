import { useState } from "react";
import {
  AlertTriangle, CheckCircle2, XCircle, ChevronDown, ChevronUp,
  User, Navigation, Layers, BookOpen, Zap, MessageSquare,
  Eye, Lightbulb, Clock, Star, TrendingUp, Target
} from "lucide-react";

// ─────────────────────────────────────────────
// DATA
// ─────────────────────────────────────────────

const PERSONA = {
  name: "Maria",
  background: "First-time restaurant owner. Opened a 45-seat casual Italian spot 3 months ago. Hired 12 staff. No tech background. Overwhelmed by spreadsheets and verbal scheduling.",
  goals: ["Get staff scheduled without chaos", "Know if she's making money", "Stop chasing employees about tasks"],
  fears: ["Wasting money on software she can't use", "Getting confused and giving up", "Her team not adopting it"],
};

const SCORE = {
  overall: 62,
  label: "Needs UX Attention Before Mass Adoption",
  color: "#FACC15",
  dimensions: [
    { label: "First-Run Experience",     score: 45, color: "#FF4D7A",  note: "No auto-redirect to setup; new users land on an empty, jargon-heavy dashboard" },
    { label: "Onboarding Wizard",        score: 72, color: "#FACC15",  note: "Good structure, but progress lost if browser cleared; no re-entry prompt" },
    { label: "Navigation Clarity",       score: 55, color: "#FF4D7A",  note: "MaxOS sidebar has 40+ items across 7 collapsed sections — paralysis for new users" },
    { label: "Terminology",              score: 58, color: "#FACC15",  note: "'Prime Cost', 'Theoretical vs Actual', 'FranchiseOS' — confusing for a first-time owner" },
    { label: "Task Completion Speed",    score: 70, color: "#FACC15",  note: "Core flows (add employee, log sales) are 3–4 clicks — acceptable but improvable" },
    { label: "Empty State Quality",      score: 40, color: "#FF4D7A",  note: "Most pages show a blank icon + label with no actionable next step" },
    { label: "Feedback & Confirmation",  score: 65, color: "#FACC15",  note: "Some toasts exist; no success celebrations or progress acknowledgment" },
    { label: "Mobile Experience",        score: 68, color: "#FACC15",  note: "Bottom docks work well; some cards are too dense at mobile widths" },
    { label: "Error Recovery",           score: 50, color: "#FF4D7A",  note: "No undo on deletes; error messages are sometimes generic" },
    { label: "AI Discoverability",       score: 74, color: "#38BDF8",  note: "Ask Max prompts are good; voice dock may confuse non-tech users" },
  ]
};

const FRICTION_POINTS = [
  {
    id: "F1",
    screen: "First Login → Home Dashboard",
    severity: "critical",
    title: "New users land on the wrong page",
    userThought: "\"What am I looking at? There's nothing here. This looks like a sci-fi movie, not a restaurant app.\"",
    problem: "After signup, users are dropped onto the full admin Home dashboard — which shows empty charts, OpsWheel rings, a Command Center with a sci-fi aesthetic, and jargon like 'MAX ONLINE', 'Forecast Confidence: 94%', and 'MAX Activity Feed'. For a first-time owner, this reads as broken rather than powerful.",
    fix: "Auto-redirect first-time users to /setup. Detect 'first login' by checking if setup wizard has never been started (no localStorage key + no company data). Add a welcome modal on first load for users who somehow skip setup.",
    effort: "small",
  },
  {
    id: "F2",
    screen: "Navigation Sidebar (MaxOSSidebar)",
    severity: "critical",
    title: "Too many choices — analysis paralysis",
    userThought: "\"I see 40 menu items across 8 sections and I don't know what any of them do. I'm just looking for how to add my employees.\"",
    problem: "The MaxOSSidebar has 40+ navigation items across 8 collapsible sections. All sections are collapsed by default except HOME. Section names like 'MAX COMMAND CENTER', 'GROWTH', 'AI TOOLS' mean nothing to a new user. A new restaurant owner needs: Schedule, Employees, Sales, Tasks. Everything else is noise on day 1.",
    fix: "Add a 'Getting Started' section pinned at the top of the sidebar for users who haven't completed setup. Show only the 5 most essential links for the first 7 days: Dashboard, My Team, Schedule, Log Sales, Tasks. Expand to full nav after setup complete. Also: rename 'MAX COMMAND CENTER' to something human like 'Ask Max & Alerts'.",
    effort: "medium",
  },
  {
    id: "F3",
    screen: "Setup Wizard — All Steps",
    severity: "high",
    title: "Setup progress vanishes if browser is cleared or device changes",
    userThought: "\"I did half the setup on my phone yesterday. Now I'm on my laptop and it starts from scratch. Did I lose everything?\"",
    problem: "SetupWizard stores all progress in localStorage only. Switching devices, using incognito, clearing cache, or opening from a shared tablet resets everything. For a small restaurant owner who might use their phone at home and desktop at work, this is a real-world pain point.",
    fix: "Persist setup progress to the User entity using base44.auth.updateMe({ setup_progress: { completed: [], stepData: {} } }). On load, merge localStorage + server state taking the more complete one.",
    effort: "medium",
  },
  {
    id: "F4",
    screen: "Setup Wizard — StepCompany",
    severity: "medium",
    title: "Asking for 'Owner / GM Name' and 'Phone' feels like paperwork",
    userThought: "\"Wait, why do they need my phone number? I already gave my email when I signed up.\"",
    problem: "StepCompany asks for Restaurant Name, Cuisine Type, # of Locations, Owner Name, Phone, and Website. That's 6 fields. The only truly essential field is Restaurant Name. The rest can wait. Users feel like they're filling out a registration form, not setting up a tool. Website is especially jarring — most small restaurants don't have one.",
    fix: "Reduce StepCompany to just 2 required fields: Restaurant Name + Cuisine Type. Move phone/website to a 'Business Details' section in Settings. Pre-fill Owner Name from the authenticated user's full_name.",
    effort: "small",
  },
  {
    id: "F5",
    screen: "All Dashboards — Owner, Manager, Supervisor",
    severity: "high",
    title: "Empty states tell users nothing about what to do next",
    userThought: "\"The 'Business Scorecard' shows dashes everywhere. The 'Financial Snapshot' has buttons but when I click them, those pages are also empty. What do I actually DO to see numbers here?\"",
    problem: "When no data exists yet, every KPI card shows '—' or '$0'. The Owner dashboard has a Business Scorecard, Financial Snapshot with 6 links, and Executive Insights — but on day 1 they're all empty with no instruction. There's no 'Add your first day of sales to see this' type guidance anywhere.",
    fix: "Add contextual empty-state guides inside each card. E.g. inside Business Scorecard when todaySales === 0: a small row saying 'Log today's sales →' with a link to /daily-sales. Inside Financial Snapshot: a '2-min setup' callout explaining what feeds each metric. These should disappear once data exists.",
    effort: "medium",
  },
  {
    id: "F6",
    screen: "OwnerHome → 'Command Center' and 'Max Watchdog' cards",
    severity: "medium",
    title: "Two cards both link to the same page — feels broken",
    userThought: "\"There's a 'Command Center' and a 'Max Watchdog' card. I click both and they go to the same place. That seems like a mistake.\"",
    problem: "Both the 'Command Center' and 'Max Watchdog' cards on OwnerHome link to /max-command-center. They have different descriptions but the same destination. This makes the UI look like a bug.",
    fix: "Either differentiate the destinations (/max-command-center and /manager-dashboard) or merge these two cards into one 'Operations Center' card with a cleaner description.",
    effort: "tiny",
  },
  {
    id: "F7",
    screen: "Terminology throughout the app",
    severity: "high",
    title: "Restaurant industry jargon alienates new owners",
    userThought: "\"What is 'Prime Cost'? What's 'Theoretical vs Actual'? What does 'HACCP' mean? I'm just trying to run my restaurant, not get a culinary degree.\"",
    problem: "Navigation and page titles use terms that even some experienced operators don't know: 'Prime Cost' (sidebar), 'Theoretical vs Actual' (inventory), 'HACCP Assistant', 'Allergen Matrix', 'FranchiseOS', 'MaxOS'. First-time owners need plain language with explanations. Terms like 'Prime Cost' should include a tooltip: 'Food cost + labor cost combined — your most important metric.'",
    fix: "Add tooltip explanations (title= or hover cards) to all jargon terms in navigation. Rename 'Theoretical vs Actual' to 'Inventory Variance'. Rename 'HACCP Assistant' to 'Food Safety Logs'. Add 1-line descriptions under each nav section header. On first visit to complex pages, show a one-time banner explaining what the page does.",
    effort: "medium",
  },
  {
    id: "F8",
    screen: "MaxOSSidebar — Favorites section",
    severity: "low",
    title: "Favorites says 'Right-click any menu item to add to favorites' — wrong on mobile",
    userThought: "\"I tried right-clicking on my phone and nothing happened. How do I favorite things?\"",
    problem: "The empty favorites state shows the instruction 'Right-click any menu item to add to favorites'. On mobile, right-click doesn't exist. The actual mechanism (hover to see a ☆ star button) is desktop-only. Mobile users have no way to manage favorites and the instruction is wrong.",
    fix: "On mobile, show a long-press interaction hint or add a visible ☆ button next to each nav item always (not just on hover). Update the empty favorites copy to be device-appropriate.",
    effort: "small",
  },
  {
    id: "F9",
    screen: "OwnerSidebar — 'Financials' maps to /daily-sales",
    severity: "medium",
    title: "Navigation label mismatch — 'Financials' goes to Daily Sales entry form",
    userThought: "\"I clicked 'Financials' expecting to see how my business is performing. Instead I got a form to enter sales data. I wanted the dashboard, not data entry.\"",
    problem: "In OwnerSidebar, the 'Financials' nav item links to /daily-sales, which is a data entry form. A user clicking 'Financials' expects an overview of their financial health (P&L, revenue, costs). They get a form instead.",
    fix: "Change the 'Financials' link in OwnerSidebar to /venue-reports or /profit-loss (overview pages). Rename 'Daily Sales' to 'Log Sales' to make clear it's for data entry.",
    effort: "tiny",
  },
  {
    id: "F10",
    screen: "ClockIn Page",
    severity: "high",
    title: "Employees see 'WiFi restriction not configured' with no guidance",
    userThought: "\"My employees tried to clock in and it just says 'WiFi restriction not configured'. They thought the app was broken. I had to explain it myself but I also had no idea what that meant.\"",
    problem: "When no venue has allowed_wifi_ip set, employees see 'WiFi restriction not configured' next to a WiFi icon. This reads as a broken feature. There's no explanation that this is actually OK (clock-in still works), and no guidance for managers on how to configure it.",
    fix: "Change the message to 'Clock in from anywhere — WiFi restriction is off' with a green checkmark when not configured. Add a small 'How to restrict to business WiFi →' link for managers only. This transforms confusion into a feature explanation.",
    effort: "small",
  },
  {
    id: "F11",
    screen: "Delete actions across the entire app",
    severity: "high",
    title: "Destructive delete buttons fire immediately — no undo, no confirmation",
    userThought: "\"I accidentally tapped the trash icon on a sales entry and it was just gone. I didn't even get a 'Are you sure?'. I lost a whole day of data.\"",
    problem: "DailySales, Vendors, Inventory items, Onboarding Tasks, and other pages have red trash icon buttons that delete records immediately on click with no confirmation dialog. A mis-tap on mobile or a fat-finger click on desktop permanently destroys data.",
    fix: "Wrap all delete mutations in an AlertDialog with a clear 'This cannot be undone' warning. This is a one-time component refactor that can be applied globally.",
    effort: "medium",
  },
  {
    id: "F12",
    screen: "OwnerHome — 'Max Executive' section",
    severity: "low",
    title: "Suggested prompts are too advanced for day-1 users",
    userThought: "\"'What is my prime cost this week?' — I don't even know what prime cost is yet. These questions feel like they're for someone who's been using this for months.\"",
    problem: "The Max Executive prompt chips on OwnerHome include 'What is my prime cost this week?' and 'Where am I losing the most money?' — great for experienced users, but day-1 users have no data yet and don't know these terms. These questions will get 'I don't have enough data to answer that' responses, making Max feel useless on first use.",
    fix: "Detect if the user has fewer than 5 days of sales data. If so, show beginner prompts: 'How do I get started with The Pass?', 'What should I set up first?', 'How do I add my employees?', 'What is prime cost and why does it matter?'.",
    effort: "small",
  },
];

const QUICK_WINS = [
  { title: "Redirect new users to /setup on first login", effort: "2 hrs", impact: "🔴 Critical" },
  { title: "Fix 'Financials' nav link to go to /venue-reports instead of /daily-sales", effort: "5 min", impact: "🔴 High" },
  { title: "Fix Command Center + Watchdog both linking to same page on OwnerHome", effort: "5 min", impact: "🟡 Medium" },
  { title: "Fix ClockIn 'WiFi restriction not configured' message to be reassuring", effort: "15 min", impact: "🔴 High" },
  { title: "Change MaxOS Sidebar empty favorites copy to not say 'right-click' on mobile", effort: "10 min", impact: "🟡 Medium" },
  { title: "Reduce StepCompany to 2 required fields (name + cuisine)", effort: "20 min", impact: "🟡 Medium" },
  { title: "Show beginner Max prompts when user has < 5 days sales data", effort: "30 min", impact: "🟡 Medium" },
  { title: "Rename 'Theoretical vs Actual' → 'Inventory Variance' in sidebar", effort: "5 min", impact: "🟡 Medium" },
  { title: "Rename 'HACCP Assistant' → 'Food Safety Logs' in sidebar", effort: "5 min", impact: "🟡 Medium" },
  { title: "Add 'Log today's sales →' empty state prompt in Owner Business Scorecard", effort: "30 min", impact: "🟡 Medium" },
];

const WHAT_WORKS = [
  "Setup Wizard step structure is logical and well-ordered — matches how a real operator thinks",
  "Max prompts at the end of every home dashboard are genuinely helpful and well-chosen",
  "Role-based dashboards (Owner/Manager/Supervisor/Employee) are a major UX win",
  "Employee Home is clean, focused, and appropriate in scope",
  "Clock-in page is simple and functional with a clear visual hierarchy",
  "OwnerSidebar is much cleaner than MaxOSSidebar — right level of options for the role",
  "SupervisorHome 'Live Team Status' grid is exactly the right information at a glance",
  "The 'Continue →' setup banner is a good nudge mechanic",
  "Mobile bottom docks are well-designed and appropriate for their roles",
  "Max Arcade gamification is a brilliant retention and engagement tool",
];

// ─────────────────────────────────────────────
// COMPONENTS
// ─────────────────────────────────────────────

const SEVERITY_CONFIG = {
  critical: { label: "Critical", color: "#FF4D7A", bg: "rgba(255,77,122,0.1)" },
  high:     { label: "High",     color: "#FACC15", bg: "rgba(250,204,21,0.08)" },
  medium:   { label: "Medium",   color: "#38BDF8", bg: "rgba(56,189,248,0.08)" },
  low:      { label: "Low",      color: "#A78BFA", bg: "rgba(167,139,250,0.08)" },
};

const EFFORT_CONFIG = {
  tiny:   { label: "< 10 min", color: "#4ADE80" },
  small:  { label: "< 1 day",  color: "#38BDF8" },
  medium: { label: "1–3 days", color: "#FACC15" },
  large:  { label: "1+ week",  color: "#FF4D7A" },
};

function FrictionCard({ item }) {
  const [open, setOpen] = useState(false);
  const sev = SEVERITY_CONFIG[item.severity];
  const eff = EFFORT_CONFIG[item.effort];

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${sev.color}20`, background: `${sev.color}04` }}>
      <button className="w-full p-4 text-left" onClick={() => setOpen(o => !o)}>
        <div className="flex items-start gap-3">
          <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
            style={{ background: sev.bg, border: `1px solid ${sev.color}40` }}>
            <span className="text-[8px] font-black" style={{ color: sev.color }}>{item.id.replace("F","")}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.4)" }}>{item.screen}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: sev.bg, color: sev.color }}>{sev.label}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold" style={{ background: `${eff.color}12`, color: eff.color }}>Effort: {eff.label}</span>
            </div>
            <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{item.title}</p>
          </div>
          {open ? <ChevronUp className="w-4 h-4 shrink-0" style={{ color: "rgba(148,185,230,0.3)" }} />
                : <ChevronDown className="w-4 h-4 shrink-0" style={{ color: "rgba(148,185,230,0.3)" }} />}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: `${sev.color}12` }}>
          {/* User thought bubble */}
          <div className="mt-3 px-3 py-2.5 rounded-xl italic" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="flex items-center gap-2 mb-1">
              <User className="w-3 h-3" style={{ color: "#A78BFA" }} />
              <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: "#A78BFA" }}>Maria thinks:</span>
            </div>
            <p className="text-xs" style={{ color: "rgba(210,220,240,0.7)" }}>{item.userThought}</p>
          </div>

          <div>
            <p className="text-[10px] font-semibold mb-1" style={{ color: "rgba(148,185,230,0.4)" }}>PROBLEM</p>
            <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.7)" }}>{item.problem}</p>
          </div>

          <div className="px-3 py-2.5 rounded-xl" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)" }}>
            <p className="text-[10px] font-bold mb-1" style={{ color: "#4ADE80" }}>✓ RECOMMENDED FIX</p>
            <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.65)" }}>{item.fix}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreBar({ label, score, color, note }) {
  return (
    <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.07)" }}>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-xs font-semibold" style={{ color: "#E2F0FF" }}>{label}</p>
        <span className="text-sm font-black" style={{ color }}>{score}/100</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden mb-1.5" style={{ background: "rgba(255,255,255,0.05)" }}>
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: color, boxShadow: `0 0 6px ${color}60`, transition: "width 1s ease" }} />
      </div>
      <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>{note}</p>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────

export default function UXAuditReport() {
  const [tab, setTab] = useState("summary");

  const criticalCount = FRICTION_POINTS.filter(f => f.severity === "critical").length;
  const highCount = FRICTION_POINTS.filter(f => f.severity === "high").length;
  const mediumCount = FRICTION_POINTS.filter(f => f.severity === "medium").length;

  const tabs = [
    { id: "summary",   label: "Summary" },
    { id: "persona",   label: "User Persona" },
    { id: "friction",  label: `Friction Points (${FRICTION_POINTS.length})` },
    { id: "quickwins", label: `Quick Wins (${QUICK_WINS.length})` },
    { id: "scorecard", label: "Scorecard" },
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Eye className="w-4 h-4" style={{ color: "#A78BFA" }} />
          <p className="text-xs tracking-widest uppercase font-semibold" style={{ color: "#A78BFA" }}>UX Audit — First-Time Owner Perspective</p>
        </div>
        <h1 className="text-2xl font-bold mb-0.5" style={{ color: "#E2F0FF" }}>The Pass — Usability Review</h1>
        <p className="text-sm" style={{ color: "rgba(148,185,230,0.4)" }}>Evaluating every screen and workflow through the eyes of a first-time restaurant owner</p>
      </div>

      {/* Score hero */}
      <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(250,204,21,0.2)" }}>
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="text-center shrink-0">
            <div className="text-5xl font-black mb-1" style={{ color: SCORE.color }}>{SCORE.overall}</div>
            <div className="text-[10px] uppercase tracking-widest" style={{ color: "rgba(148,185,230,0.4)" }}>UX Score</div>
          </div>
          <div className="flex-1">
            <p className="text-base font-bold mb-2" style={{ color: SCORE.color }}>{SCORE.label}</p>
            <p className="text-xs mb-3" style={{ color: "rgba(148,185,230,0.55)" }}>
              The core product is solid and the role-based architecture is excellent. However, a first-time owner
              will struggle with the initial experience — too much complexity too soon, confusing terminology, 
              and empty dashboards with no guidance. 10 targeted fixes could push the score to 82+.
            </p>
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(255,77,122,0.1)", color: "#FF4D7A", border: "1px solid rgba(255,77,122,0.25)" }}>
                <XCircle className="w-3 h-3" /> {criticalCount} Critical
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(250,204,21,0.1)", color: "#FACC15", border: "1px solid rgba(250,204,21,0.25)" }}>
                <AlertTriangle className="w-3 h-3" /> {highCount} High
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(56,189,248,0.1)", color: "#38BDF8", border: "1px solid rgba(56,189,248,0.25)" }}>
                <AlertTriangle className="w-3 h-3" /> {mediumCount} Medium
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(74,222,128,0.1)", color: "#4ADE80", border: "1px solid rgba(74,222,128,0.25)" }}>
                <CheckCircle2 className="w-3 h-3" /> {WHAT_WORKS.length} Strengths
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
              background: tab === t.id ? "rgba(167,139,250,0.12)" : "transparent",
              color: tab === t.id ? "#A78BFA" : "rgba(148,185,230,0.45)",
              border: tab === t.id ? "1px solid rgba(167,139,250,0.25)" : "1px solid transparent",
            }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── SUMMARY ── */}
      {tab === "summary" && (
        <div className="space-y-4">
          {/* Top 3 issues */}
          <div className="rounded-2xl p-5" style={{ background: "rgba(255,77,122,0.04)", border: "1px solid rgba(255,77,122,0.18)" }}>
            <div className="flex items-center gap-2 mb-3">
              <XCircle className="w-4 h-4" style={{ color: "#FF4D7A" }} />
              <p className="text-sm font-bold" style={{ color: "#FF4D7A" }}>3 Changes That Would Have the Biggest Impact</p>
            </div>
            <div className="space-y-2.5">
              {[
                { n: 1, title: "Auto-redirect new users to the Setup Wizard on first login", why: "Right now, new users hit the most complex screen in the app with zero context. Every SaaS tool that does this well redirects to onboarding first. This single change could double early retention." },
                { n: 2, title: "Show a 'Getting Started' sidebar section for the first 7 days", why: "40+ nav items overwhelm first-time users. A temporary 'Start Here' section with 5 curated links (Add Team, Create Schedule, Log Sales, Set Up Tasks, Ask Max) reduces decision fatigue dramatically." },
                { n: 3, title: "Add empty-state CTAs on every dashboard card that has no data", why: "An empty '$0' scorecard is confusing. An empty scorecard that says 'Log today's sales to see this' + a link is a teacher. Every empty state should have an action." },
              ].map(item => (
                <div key={item.n} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-black text-xs" style={{ background: "rgba(255,77,122,0.15)", color: "#FF4D7A" }}>{item.n}</div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "#E2F0FF" }}>{item.title}</p>
                    <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "rgba(148,185,230,0.55)" }}>{item.why}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* What's working */}
          <div className="rounded-2xl p-5" style={{ background: "rgba(74,222,128,0.04)", border: "1px solid rgba(74,222,128,0.15)" }}>
            <div className="flex items-center gap-2 mb-3">
              <Star className="w-4 h-4" style={{ color: "#4ADE80" }} />
              <p className="text-sm font-bold" style={{ color: "#4ADE80" }}>What's Working Well ({WHAT_WORKS.length} strengths)</p>
            </div>
            <ul className="space-y-1.5">
              {WHAT_WORKS.map((w, i) => (
                <li key={i} className="flex items-start gap-2 text-xs" style={{ color: "rgba(148,185,230,0.65)" }}>
                  <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} />
                  {w}
                </li>
              ))}
            </ul>
          </div>

          {/* Journey map */}
          <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.1)" }}>
            <div className="flex items-center gap-2 mb-4">
              <Navigation className="w-4 h-4" style={{ color: "#38BDF8" }} />
              <p className="text-sm font-bold" style={{ color: "#38BDF8" }}>Maria's First 10 Minutes — Journey Map</p>
            </div>
            <div className="space-y-2">
              {[
                { step: "Signs up",             emotion: "😊 Excited",    status: "ok",   note: "Smooth auth flow" },
                { step: "Lands on Home Dashboard", emotion: "😕 Confused",  status: "bad",  note: "Sci-fi UI, empty charts, no guidance" },
                { step: "Looks at sidebar",     emotion: "😰 Overwhelmed", status: "bad",  note: "40+ items, all collapsed, jargon terms" },
                { step: "Finds 'Team' in sidebar", emotion: "😐 Okay",     status: "ok",   note: "Gets to employee list after 3 clicks" },
                { step: "Tries to add employee", emotion: "😊 OK",         status: "ok",   note: "Onboarding form works, tasks auto-created" },
                { step: "Goes back to dashboard", emotion: "😕 Still empty", status: "bad", note: "Nothing changed, feels unproductive" },
                { step: "Clicks 'Financials' in nav", emotion: "😡 Frustrated", status: "bad", note: "Gets a data ENTRY form, not a dashboard" },
                { step: "Finds Ask Max",        emotion: "😮 Interested",  status: "ok",   note: "Asks 'What is prime cost?' — gets a good answer" },
                { step: "Comes back next day",  emotion: "🤔 Unsure",      status: "warn", note: "Still no data, considers canceling" },
              ].map((row, i) => {
                const c = row.status === "ok" ? "#4ADE80" : row.status === "warn" ? "#FACC15" : "#FF4D7A";
                return (
                  <div key={i} className="flex items-center gap-3 text-xs">
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0" style={{ background: `${c}15`, color: c }}>{i + 1}</span>
                    <span className="w-40 shrink-0 font-medium" style={{ color: "#E2F0FF" }}>{row.step}</span>
                    <span className="w-28 shrink-0">{row.emotion}</span>
                    <span style={{ color: "rgba(148,185,230,0.5)" }}>{row.note}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── PERSONA ── */}
      {tab === "persona" && (
        <div className="space-y-4">
          <div className="rounded-2xl p-5" style={{ background: "rgba(167,139,250,0.05)", border: "1px solid rgba(167,139,250,0.2)" }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ background: "rgba(167,139,250,0.15)" }}>👩‍🍳</div>
              <div>
                <p className="text-lg font-bold" style={{ color: "#E2F0FF" }}>Meet Maria</p>
                <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>Primary Test Persona — First-Time Restaurant Owner</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed mb-4" style={{ color: "rgba(148,185,230,0.7)" }}>{PERSONA.background}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: "#4ADE80" }}>Her Goals</p>
                <ul className="space-y-1.5">
                  {PERSONA.goals.map((g, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>
                      <Target className="w-3 h-3 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} />{g}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: "#FF4D7A" }}>Her Fears</p>
                <ul className="space-y-1.5">
                  {PERSONA.fears.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs" style={{ color: "rgba(148,185,230,0.7)" }}>
                      <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" style={{ color: "#FF4D7A" }} />{f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.1)" }}>
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="w-4 h-4" style={{ color: "#FACC15" }} />
              <p className="text-sm font-bold" style={{ color: "#FACC15" }}>What Maria Needs in the First 10 Minutes</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                { icon: "✋", label: "Guided hand-holding", desc: "Tell me exactly what to do first. Don't show me 40 options." },
                { icon: "🏆", label: "An early win", desc: "Let me complete one thing that makes me feel like I accomplished something." },
                { icon: "💬", label: "Plain English", desc: "No 'HACCP', no 'Theoretical vs Actual', no 'FranchiseOS'. Just restaurant language." },
              ].map((n, i) => (
                <div key={i} className="rounded-xl p-3 text-center" style={{ background: "rgba(250,204,21,0.05)", border: "1px solid rgba(250,204,21,0.12)" }}>
                  <div className="text-2xl mb-2">{n.icon}</div>
                  <p className="text-xs font-bold mb-1" style={{ color: "#E2F0FF" }}>{n.label}</p>
                  <p className="text-[11px]" style={{ color: "rgba(148,185,230,0.5)" }}>{n.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── FRICTION POINTS ── */}
      {tab === "friction" && (
        <div className="space-y-3">
          <div className="px-4 py-2.5 rounded-xl" style={{ background: "rgba(255,77,122,0.06)", border: "1px solid rgba(255,77,122,0.15)" }}>
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.6)" }}>Click any item to expand the problem, user quote, and recommended fix. Sorted by severity.</p>
          </div>
          {FRICTION_POINTS.map(f => <FrictionCard key={f.id} item={f} />)}
        </div>
      )}

      {/* ── QUICK WINS ── */}
      {tab === "quickwins" && (
        <div className="space-y-3">
          <div className="px-4 py-2.5 rounded-xl mb-2" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,230,0.15)" }}>
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.6)" }}>Changes that can be made in under a day each, ranked by impact. Do these first.</p>
          </div>
          {QUICK_WINS.map((w, i) => (
            <div key={i} className="flex items-center gap-3 p-4 rounded-xl"
              style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0"
                style={{ background: "rgba(74,222,128,0.12)", color: "#4ADE80" }}>{i + 1}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium" style={{ color: "#E2F0FF" }}>{w.title}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "rgba(56,189,248,0.08)", color: "#38BDF8" }}>{w.effort}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "rgba(255,255,255,0.04)", color: "rgba(148,185,230,0.6)" }}>{w.impact}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── SCORECARD ── */}
      {tab === "scorecard" && (
        <div className="space-y-3">
          {SCORE.dimensions.map(d => (
            <ScoreBar key={d.label} label={d.label} score={d.score} color={d.color} note={d.note} />
          ))}
          <div className="rounded-xl p-4 text-center" style={{ background: "rgba(250,204,21,0.06)", border: "1px solid rgba(250,204,21,0.2)" }}>
            <p className="text-xs font-semibold mb-1" style={{ color: "rgba(148,185,230,0.5)" }}>OVERALL UX SCORE</p>
            <p className="text-4xl font-black" style={{ color: SCORE.color }}>{SCORE.overall}</p>
            <p className="text-sm font-semibold mt-1" style={{ color: SCORE.color }}>{SCORE.label}</p>
            <p className="text-xs mt-2" style={{ color: "rgba(148,185,230,0.4)" }}>Target: 80+ after implementing quick wins and 3 critical fixes</p>
          </div>
        </div>
      )}
    </div>
  );
}