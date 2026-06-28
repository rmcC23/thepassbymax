/**
 * Landing Page — The Pass Powered by Max
 * Conversion-optimized architecture for restaurant owners, GMs, and multi-unit operators.
 * Sections only — no custom visuals yet.
 *
 * Section order (conversion logic):
 *  1. NAV          — minimal, trust-focused, dual CTA
 *  2. HERO         — problem → solution → CTA above fold
 *  3. TRUST BAR    — logos / social proof (no guesswork)
 *  4. PAIN POINTS  — empathy-first: name the problems
 *  5. SOLUTION     — the platform overview / value prop
 *  6. FEATURES     — 6 core modules, benefit-led
 *  7. MAX AI       — the differentiator section
 *  8. STATS        — quantified outcomes
 *  9. WHO IT'S FOR — audience segmentation
 * 10. HOW IT WORKS — 3-step simplicity
 * 11. TESTIMONIALS — social proof with role/context
 * 12. PRICING HINT — reduce friction / "start free"
 * 13. FINAL CTA    — repeated CTA + objection handling
 * 14. FOOTER       — minimal, legal, nav
 */

import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Check, ChevronDown, Star, Zap, Brain, BarChart2,
  CalendarDays, Package, Users, ShieldCheck, FileText, MessageSquare,
  TrendingUp, Clock, Play, X, Menu, Phone, ChevronRight
} from "lucide-react";

// ─── Brand tokens ────────────────────────────────────────────────
const GOLD = "#c9a96e";
const DARK = "#0a0a0a";
const CREAM = "#f0ead8";
const DARK2 = "#0d0b07";
const inter = { fontFamily: "'Inter', system-ui, sans-serif" };
const serif = { fontFamily: "'Playfair Display', Georgia, serif" };

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";
const MAX_ARMS = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/5f3764adf_generated_image.png";

// ─── Data ────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
];

const PAIN_POINTS = [
  {
    icon: "📊",
    problem: "You don't know your real food cost until it's too late",
    solution: "Max tracks food cost live from every invoice — updated daily, not monthly.",
  },
  {
    icon: "📅",
    problem: "Scheduling takes hours and still causes call-outs",
    solution: "Build a week's schedule in minutes. Max flags overtime, conflicts, and gaps before you publish.",
  },
  {
    icon: "📋",
    problem: "Your SOPs are in a binder nobody reads",
    solution: "A digital SOP library your whole team can search, read, and acknowledge — on their phone.",
  },
  {
    icon: "👥",
    problem: "Onboarding new hires is slow and inconsistent",
    solution: "Automated onboarding checklists, training modules, and quizzes — done before day one.",
  },
  {
    icon: "🧾",
    problem: "Invoices pile up and nobody's checking prices",
    solution: "Max reads every invoice in seconds and flags price changes automatically.",
  },
  {
    icon: "🔥",
    problem: "You're running the restaurant — it's running you",
    solution: "Max handles the admin so you can lead, coach, and grow — not just survive.",
  },
];

const FEATURES = [
  {
    icon: BarChart2,
    tag: "Financial Control",
    title: "Know your numbers — always",
    body: "Live food cost %, labor %, prime cost, P&L, and budget tracking. Max reads invoices automatically and alerts you when costs drift.",
    bullets: [
      "AI invoice reader extracts every line item",
      "Daily food & liquor cost %",
      "Weekly prime cost reports",
      "Budget vs. actual — instant view",
    ],
  },
  {
    icon: CalendarDays,
    tag: "Scheduling & Labor",
    title: "Schedule smarter, not longer",
    body: "Drag-and-drop scheduling with live labor cost forecasting. Manage clock-ins, shift swaps, and overtime from any device.",
    bullets: [
      "Build a full week in under 10 minutes",
      "Mobile clock-in / out with geofencing",
      "Shift swap approvals in one tap",
      "Overtime alerts before they happen",
    ],
  },
  {
    icon: Users,
    tag: "HR & People",
    title: "Hire, train, and retain — one place",
    body: "From job postings to payroll. Applicant tracking, digital onboarding, training, reviews, time-off, and benefits.",
    bullets: [
      "Applicant tracking & job board posting",
      "Digital onboarding checklists",
      "Training library with Max AI quizzes",
      "Payroll and time-off management",
    ],
  },
];

const OUTCOMES = [
  { value: "75%", label: "Less Admin Time", sub: "Average reported by active users" },
  { value: "3–5%", label: "Food Cost Reduction", sub: "Within the first 90 days" },
  { value: "10 min", label: "Weekly Schedule", sub: "Down from hours of manual work" },
  { value: "40%", label: "Less Overtime", sub: "Through proactive scheduling alerts" },
];

const AUDIENCES = [
  {
    emoji: "🍽️",
    title: "Independent Restaurants",
    desc: "Finally have enterprise-level tools without enterprise-level cost or complexity. Get the systems that used to be only for big groups.",
    wins: ["Replace 8+ separate apps with one", "Control costs with live data", "Build a team that runs itself"],
  },
  {
    emoji: "🏢",
    title: "Multi-Unit Operators",
    desc: "See every location in one dashboard. Compare performance, standardize procedures, and manage people across all your venues.",
    wins: ["Single dashboard for all locations", "Standardized SOPs across venues", "Cross-location scheduling & reporting"],
  },
  {
    emoji: "👨‍💼",
    title: "Restaurant Managers & GMs",
    desc: "Stop drowning in spreadsheets. Max handles the reporting so you can spend time on the floor, coaching your team.",
    wins: ["Daily briefings auto-generated by Max", "Instant access to any SOP or recipe", "Schedule built and sent in minutes"],
  },
];

const STEPS = [
  {
    num: "01",
    title: "Set up your restaurant in minutes",
    desc: "Add your venue, employees, and departments. Import from spreadsheets or start fresh — Max guides you through it.",
  },
  {
    num: "02",
    title: "Connect your operations",
    desc: "Upload invoices, build schedules, load your SOPs. Max starts learning your restaurant immediately.",
  },
  {
    num: "03",
    title: "Let Max run the admin",
    desc: "Ask Max anything. Get cost reports, scheduling suggestions, and compliance alerts without lifting a finger.",
  },
];

const TESTIMONIALS = [
  {
    quote: "Max cut my food cost reporting from 3 hours to 10 minutes. I don't know how I ran a kitchen without it.",
    name: "Chef Marcus D.",
    role: "Executive Chef",
    restaurant: "Fine Dining · New York City",
    avatar: "MD",
    result: "⏱️ 12+ hours/week saved on admin",
  },
  {
    quote: "Scheduling used to take me all Sunday afternoon. Now it's done in 45 minutes and the team actually shows up on time.",
    name: "Sarah K.",
    role: "General Manager",
    restaurant: "Casual Dining · Atlanta, GA",
    avatar: "SK",
    result: "💰 $400/week in overtime eliminated",
  },
  {
    quote: "We run 4 outlets and finally have one dashboard instead of logging into 4 different systems. The invoice reader is magic.",
    name: "Tommy R.",
    role: "F&B Director",
    restaurant: "Hotel Group · Miami, FL",
    avatar: "TR",
    result: "📊 4 locations unified in one platform",
  },
];

const PRICING_TIERS = [
  {
    name: "Starter",
    price: "Free",
    sub: "For single-location operators getting started",
    features: ["1 venue", "Up to 15 employees", "Core scheduling & HR", "Basic food cost tools", "Max AI (limited)"],
    cta: "Start for Free",
    highlight: false,
  },
  {
    name: "Pro",
    price: "$99",
    sub: "/month · Billed monthly",
    features: ["1 venue", "Unlimited employees", "All 60+ tools unlocked", "Max AI — full access", "Invoice reader", "Advanced analytics", "Priority support"],
    cta: "Start Free Trial",
    highlight: true,
  },
  {
    name: "Multi-Unit",
    price: "Custom",
    sub: "For groups with 2+ locations",
    features: ["Unlimited venues", "Unlimited employees", "Cross-location dashboard", "Custom onboarding", "Dedicated account manager"],
    cta: "Book a Demo",
    highlight: false,
  },
];

const OBJECTION_ANSWERS = [
  { q: "Do I need to be tech-savvy?", a: "No. If you can use a smartphone, you can use The Pass. Max guides you in plain English." },
  { q: "How long does setup take?", a: "Most restaurants are live within 30 minutes. We have onboarding tools and a guided setup wizard." },
  { q: "Can I import my existing data?", a: "Yes. Spreadsheet import for employees, schedules, and inventory. Invoice upload for cost data." },
  { q: "Does my team need training?", a: "Max trains your team. Literally. Built-in training modules and AI quizzes for every role." },
];

const HERO_CHAT = [
  {
    q: "What's our food cost this week?",
    a: "28.4% — down 1.6% from last week. Salmon is your top cost driver at $340 over par. Want me to flag it for the next order guide?",
  },
  {
    q: "Who's working Saturday night and are we over on labor?",
    a: "4 servers, 2 bartenders, 3 line cooks. Projected labor: 29.1% — just under your 30% target. Carlos is 2hrs from overtime.",
  },
  {
    q: "Find our opening checklist for FOH.",
    a: "Here: 'FOH Opening — Daily Checklist'. 14 tasks, last completed 6:52 AM by Priya. 2 items flagged incomplete.",
  },
  {
    q: "Draft a training quiz on food safety for new hires.",
    a: "Done. 8-question quiz generated from your food safety SOP. Covers temp danger zone, FIFO, and handwashing. Ready to assign.",
  },
];

const TOOLS_SCROLL = [
  "Recipe Costing", "Dish Costing", "Menu Engineering", "Liquor Cost Dashboard",
  "Food Cost Dashboard", "Prime Cost Tracker", "P&L Reports", "Cost Sheet",
  "Daily Sales", "POS Import", "Budget Tracker", "Banquet Reports",
  "Daily Checklists", "Waste Log", "Temperature Logs", "HACCP Plans",
  "Allergen Matrix", "Incident Reports", "Equipment Log", "Vendor Portal",
  "Purchase Orders", "Order Guide", "Inventory", "Scheduling",
  "Labor Dashboard", "Labor Analytics", "Clock In / Out", "Shift Swaps",
  "Tip Calculator", "Payroll Runs", "Time Off", "Performance Reviews",
  "Training Library", "Max Training Center", "Applicant Tracking",
  "Onboarding", "Team Messaging", "Video Rooms", "AI Assistant",
  "Voice Assistant", "Invoice Reader", "Accounts Payable", "SOP Library",
];

// ─── Small reusable components ────────────────────────────────────

function GoldTag({ children }) {
  return (
    <span className="inline-block text-[9px] tracking-[0.3em] uppercase border border-[#c9a96e]/40 text-[#c9a96e] px-3 py-1 mb-5" style={inter}>
      {children}
    </span>
  );
}

function PrimaryButton({ children, href, to, className = "" }) {
  const cls = `inline-flex items-center gap-2 bg-[#c9a96e] text-[#0a0a0a] px-8 py-4 text-[11px] tracking-[0.25em] uppercase font-semibold hover:bg-[#dfc08a] transition-all duration-200 ${className}`;
  if (to) return <Link to={to}><button className={cls} style={inter}>{children}</button></Link>;
  if (href) return <a href={href}><button className={cls} style={inter}>{children}</button></a>;
  return <button className={cls} style={inter}>{children}</button>;
}

function GhostButton({ children, href, to, className = "" }) {
  const cls = `inline-flex items-center gap-2 border border-white/20 text-[#f0ead8]/60 hover:text-[#f0ead8] hover:border-white/40 px-8 py-4 text-[11px] tracking-[0.25em] uppercase transition-all ${className}`;
  if (to) return <Link to={to}><button className={cls} style={inter}>{children}</button></Link>;
  if (href) return <a href={href}><button className={cls} style={inter}>{children}</button></a>;
  return <button className={cls} style={inter}>{children}</button>;
}

function SectionDivider() {
  return <div className="border-t border-[#c9a96e]/8" />;
}

// ─── Intersection visibility hook ────────────────────────────────

function useFadeIn() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.08 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, visible];
}

// ─── Section components ───────────────────────────────────────────

function Nav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? "bg-[#0a0a0a]/98 border-b border-[#c9a96e]/12 shadow-lg" : "bg-transparent"}`}>
      <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/landing" className="flex items-center gap-2.5">
          <img src={MAX_HEAD} alt="Max" className="w-8 h-8 rounded-full object-cover border border-[#c9a96e]/40" />
          <div className="hidden sm:block">
            <p className="text-[8px] tracking-[0.3em] text-[#c9a96e]/60 uppercase leading-none" style={inter}>Powered By</p>
            <p className="text-sm tracking-[0.18em] text-[#f0ead8] uppercase font-light leading-none mt-0.5" style={serif}>The Pass</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(l => (
            <a key={l.label} href={l.href} className="text-[11px] tracking-[0.2em] uppercase text-[#f0ead8]/45 hover:text-[#f0ead8] transition-colors" style={inter}>{l.label}</a>
          ))}
        </div>

        {/* Desktop CTAs */}
        <div className="hidden md:flex items-center gap-3">
          <Link to="/login">
            <button className="text-[11px] tracking-[0.2em] uppercase text-[#f0ead8]/45 hover:text-[#f0ead8] transition-colors px-3 py-2" style={inter}>Sign In</button>
          </Link>
          <Link to="/login">
            <button className="bg-[#c9a96e] text-[#0a0a0a] px-5 py-2.5 text-[10px] tracking-[0.25em] uppercase font-semibold hover:bg-[#dfc08a] transition-all" style={inter}>
              Start Free Trial
            </button>
          </Link>
        </div>

        {/* Mobile menu button */}
        <button className="md:hidden p-2 text-[#f0ead8]/60 hover:text-[#f0ead8]" onClick={() => setMobileOpen(o => !o)}>
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0d0b07] border-t border-[#c9a96e]/10 px-5 py-6 space-y-4">
          {NAV_LINKS.map(l => (
            <a key={l.label} href={l.href} className="block text-sm text-[#f0ead8]/60 hover:text-[#f0ead8] py-2 border-b border-[#c9a96e]/8 transition-colors" style={inter} onClick={() => setMobileOpen(false)}>{l.label}</a>
          ))}
          <div className="pt-2 flex flex-col gap-3">
            <Link to="/login" onClick={() => setMobileOpen(false)}>
              <button className="w-full bg-[#c9a96e] text-[#0a0a0a] py-3.5 text-[11px] tracking-[0.25em] uppercase font-semibold hover:bg-[#dfc08a] transition-all" style={inter}>Start Free Trial</button>
            </Link>
            <Link to="/login" onClick={() => setMobileOpen(false)}>
              <button className="w-full border border-white/15 text-[#f0ead8]/50 py-3.5 text-[11px] tracking-[0.2em] uppercase transition-all hover:border-white/30 hover:text-[#f0ead8]" style={inter}>Sign In</button>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

/** SECTION 1 — HERO */
function HeroSection() {
  const [chatStep, setChatStep] = useState(0);

  // Auto-advance the Max chat demo
  useEffect(() => {
    const t = setInterval(() => setChatStep(s => (s + 1) % HERO_CHAT.length), 3200);
    return () => clearInterval(t);
  }, []);

  return (
    <section id="hero" className="relative min-h-screen flex flex-col justify-center px-5 pt-24 pb-16 overflow-hidden bg-[#0a0a0a]">
      {/* Atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(201,169,110,0.09),transparent)]" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#c9a96e]/20 to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto w-full">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">

          {/* ── LEFT: Copy ── */}
          <div className="text-center lg:text-left">
            {/* Eyebrow */}
            <div className="inline-flex items-center gap-2 border border-[#c9a96e]/25 px-3.5 py-1.5 rounded-full mb-8 bg-[#c9a96e]/5">
              <div className="w-1.5 h-1.5 rounded-full bg-[#c9a96e] animate-pulse shrink-0" />
              <span className="text-[9px] tracking-[0.28em] text-[#c9a96e] uppercase" style={inter}>Restaurant OS · Powered by Max AI</span>
            </div>

            {/* Headline options:
                A) "Your restaurant has a $40k labor problem. Max solves it."
                B) "Run your restaurant. Stop drowning in admin."
                C) "One platform. Every shift, cost, and SOP — under control."
                D) "Your managers spend 3 hours a day on admin. Max cuts it to 20 minutes."
                → SELECTED: C-D hybrid — specific, outcome, no buzzwords
            */}
            <h1 className="text-[#f0ead8] font-light leading-[1.08] mb-6" style={{ ...serif, fontSize: "clamp(2.8rem, 5.5vw, 4.75rem)" }}>
              Save 12+ hours a week.<br />
              Cut food costs 3–5%.<br />
              <em className="text-[#c9a96e] italic">Build teams that run themselves.</em>
            </h1>

            {/* Subheadline — ROI-focused, specific */}
            <p className="text-[#f0ead8]/55 leading-relaxed mb-3 max-w-xl mx-auto lg:mx-0" style={{ ...inter, fontSize: "clamp(1rem, 1.8vw, 1.15rem)" }}>
              The Pass combines scheduling, food cost tracking, compliance, and AI coaching in one app. Most restaurants see ROI within 30 days. Start free — no credit card required.
            </p>

            {/* Outcome proof strip */}
            <div className="flex flex-wrap gap-x-5 gap-y-2 justify-center lg:justify-start mb-10">
              {[
                { stat: "75%", label: "less admin time" },
                { stat: "10 min", label: "weekly schedule" },
                { stat: "3–5%", label: "food cost saved" },
              ].map((o, i) => (
                <div key={i} className="flex items-baseline gap-1.5" style={inter}>
                  <span className="text-[#c9a96e] font-semibold text-sm">{o.stat}</span>
                  <span className="text-[#f0ead8]/35 text-[11px] tracking-wide">{o.label}</span>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3 mb-8">
              <Link to="/login">
                <button
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#c9a96e] text-[#0a0a0a] px-8 py-4 text-[11px] tracking-[0.25em] uppercase font-bold hover:bg-[#dfc08a] transition-all duration-200 shadow-[0_0_40px_rgba(201,169,110,0.25)]"
                  style={inter}
                >
                  Start Free — No Card Needed <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
              <a href="#how-it-works">
                <button
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-white/15 text-[#f0ead8]/50 hover:text-[#f0ead8] hover:border-white/35 px-7 py-4 text-[11px] tracking-[0.22em] uppercase transition-all"
                  style={inter}
                >
                  <Play className="w-3.5 h-3.5" /> See a 2-min demo
                </button>
              </a>
            </div>

            {/* Friction removers */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
              {["Free to start", "Live in 30 minutes", "No long-term contract"].map((t, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[10px] tracking-widest text-[#f0ead8]/25 uppercase" style={inter}>
                  <Check className="w-3 h-3 text-[#c9a96e] shrink-0" /> {t}
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT: Max AI live card ── */}
          <div className="hidden lg:flex flex-col items-center justify-center">
            <div className="relative w-full max-w-md">
              {/* Glow */}
              <div className="absolute -inset-6 bg-[#c9a96e]/6 rounded-3xl blur-3xl pointer-events-none" />

              {/* Card */}
              <div className="relative border border-[#c9a96e]/20 bg-[#0d0b07] rounded-2xl overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="flex items-center gap-3 px-6 py-4 border-b border-[#c9a96e]/10 bg-[#0a0908]">
                  <img src={MAX_HEAD} alt="Max" className="w-9 h-9 rounded-full object-cover border border-[#c9a96e]/40 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#f0ead8] leading-none" style={inter}>Max</p>
                    <p className="text-[10px] text-[#c9a96e] mt-0.5" style={inter}>● Connected to your restaurant</p>
                  </div>
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#c9a96e]/20" />
                    <div className="w-2.5 h-2.5 rounded-full bg-[#c9a96e]/20" />
                    <div className="w-2.5 h-2.5 rounded-full bg-[#c9a96e]/40" />
                  </div>
                </div>

                {/* Chat area */}
                <div className="px-5 py-5 space-y-3 min-h-[240px] flex flex-col justify-end">
                  {/* User question */}
                  <div className="flex justify-end">
                    <div className="bg-[#c9a96e]/10 border border-[#c9a96e]/20 rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[75%]">
                      <p className="text-[12px] text-[#f0ead8]/70 leading-relaxed" style={inter}>
                        {HERO_CHAT[chatStep].q}
                      </p>
                    </div>
                  </div>
                  {/* Max answer */}
                  <div className="flex items-start gap-2.5">
                    <img src={MAX_HEAD} alt="" className="w-6 h-6 rounded-full object-cover border border-[#c9a96e]/30 shrink-0 mt-1" />
                    <div className="bg-[#c9a96e] rounded-2xl rounded-tl-sm px-4 py-2.5 max-w-[80%]">
                      <p className="text-[12px] text-[#0a0a0a] font-medium leading-relaxed" style={inter}>
                        {HERO_CHAT[chatStep].a}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Chat dot nav */}
                <div className="flex justify-center gap-1.5 pb-4">
                  {HERO_CHAT.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setChatStep(i)}
                      className={`h-1 rounded-full transition-all ${i === chatStep ? "bg-[#c9a96e] w-5" : "bg-[#c9a96e]/20 w-1"}`}
                    />
                  ))}
                </div>

                {/* Input bar (static, decorative) */}
                <div className="flex items-center gap-3 px-5 py-3.5 border-t border-[#c9a96e]/10 bg-[#0a0908]">
                  <div className="flex-1 bg-[#1a1508]/60 border border-[#c9a96e]/15 rounded-xl px-3.5 py-2.5">
                    <p className="text-[11px] text-[#f0ead8]/20 italic" style={inter}>Ask Max anything about your restaurant…</p>
                  </div>
                  <div className="w-8 h-8 bg-[#c9a96e] rounded-xl flex items-center justify-center shrink-0">
                    <ArrowRight className="w-3.5 h-3.5 text-[#0a0a0a]" />
                  </div>
                </div>
              </div>

              {/* Floating outcome chips */}
              <div className="absolute -left-4 top-12 bg-[#0d0b07] border border-[#c9a96e]/25 rounded-xl px-3.5 py-2.5 shadow-lg">
                <p className="text-[10px] text-[#c9a96e] font-semibold" style={inter}>↓ 3.2%</p>
                <p className="text-[9px] text-[#f0ead8]/40 tracking-wide" style={inter}>Food cost this week</p>
              </div>
              <div className="absolute -right-4 bottom-20 bg-[#0d0b07] border border-[#c9a96e]/25 rounded-xl px-3.5 py-2.5 shadow-lg">
                <p className="text-[10px] text-[#c9a96e] font-semibold" style={inter}>8 min</p>
                <p className="text-[9px] text-[#f0ead8]/40 tracking-wide" style={inter}>Last schedule built</p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Scroll cue */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 opacity-25 animate-bounce">
        <ChevronDown className="w-5 h-5 text-[#c9a96e]" />
      </div>
    </section>
  );
}

/** SECTION 2 — TRUST BAR
 *  Purpose: Immediate social proof. Borrowed credibility.
 *  Named restaurants or publication mentions would go here.
 */
function TrustBarSection() {
  return (
    <section id="trust" className="border-y border-[#c9a96e]/10 bg-[#0d0b07] py-5 px-5 overflow-hidden">
      <div className="max-w-5xl mx-auto">
        <p className="text-center text-[9px] tracking-[0.35em] uppercase text-[#f0ead8]/25 mb-5" style={inter}>
          Trusted by restaurant teams across the country
        </p>
        {/* Placeholder for logos or review badges */}
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
          {["Fine Dining · NYC", "BBQ Group · Texas", "Hotel F&B · Miami", "Fast Casual · Chicago", "Seafood Bar · Boston"].map((name, i) => (
            <span key={i} className="text-[11px] tracking-[0.15em] text-[#f0ead8]/20 uppercase" style={inter}>{name}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 3 — PAIN POINTS
 *  Purpose: Mirror the prospect's daily struggles.
 *  Empathy drives engagement. Each card names a pain → names the fix.
 */
function PainPointsSection() {
  const [ref, visible] = useFadeIn();
  return (
    <section
      id="pain-points"
      ref={ref}
      className={`py-24 md:py-32 px-5 bg-[#0a0a0a] transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <GoldTag>Sound familiar?</GoldTag>
          <h2 className="font-light text-[#f0ead8] leading-tight" style={{ ...serif, fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            Restaurant management is broken.<br />
            <em className="text-[#c9a96e] italic">Max fixes it.</em>
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#c9a96e]/8">
          {PAIN_POINTS.map((p, i) => (
            <div key={i} className="bg-[#0a0a0a] p-7 md:p-9 hover:bg-[#0d0b07] transition-colors group">
              <div className="text-3xl mb-5">{p.emoji}</div>
              <p className="text-[#f0ead8]/55 text-sm leading-relaxed mb-4 italic" style={inter}>"{p.problem}"</p>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#c9a96e] shrink-0 mt-0.5" />
                <p className="text-[#f0ead8]/80 text-sm leading-relaxed font-light" style={inter}>{p.solution}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 4 — PLATFORM OVERVIEW (THE SOLUTION)
 *  Purpose: High-level "what is The Pass" with category cards.
 *  6 modules, benefit-led, scannable.
 */
function FeaturesSection() {
  const [ref, visible] = useFadeIn();
  const [active, setActive] = useState(null);

  return (
    <section
      id="features"
      ref={ref}
      className={`py-24 md:py-32 px-5 bg-[#080806] transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <GoldTag>The Platform</GoldTag>
          <h2 className="font-light text-[#f0ead8] uppercase tracking-wide mb-5" style={{ ...serif, fontSize: "clamp(2rem, 5vw, 3.75rem)" }}>
            Everything Your Restaurant Needs
          </h2>
          <p className="text-[#f0ead8]/40 text-base max-w-xl mx-auto" style={inter}>
            Three core systems, fully connected, powered by Max. Click any card to see what's inside.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            const isActive = active === i;
            return (
              <div
                key={i}
                onClick={() => setActive(isActive ? null : i)}
                className={`border cursor-pointer transition-all duration-300 p-7 ${isActive ? "border-[#c9a96e]/50 bg-[#c9a96e]/5" : "border-[#c9a96e]/12 bg-[#0d0b07] hover:border-[#c9a96e]/30"}`}
              >
                <div className={`w-9 h-9 border flex items-center justify-center mb-5 transition-colors ${isActive ? "border-[#c9a96e] bg-[#c9a96e]/10" : "border-[#c9a96e]/25"}`}>
                  <Icon className="w-4 h-4 text-[#c9a96e]" />
                </div>
                <p className="text-[9px] tracking-[0.3em] uppercase text-[#c9a96e] mb-2" style={inter}>{f.tag}</p>
                <h3 className="text-lg font-light text-[#f0ead8] mb-3" style={serif}>{f.title}</h3>
                <p className="text-sm text-[#f0ead8]/45 leading-relaxed mb-4" style={inter}>{f.body}</p>
                {isActive && (
                  <ul className="space-y-2 border-t border-[#c9a96e]/15 pt-4 mt-2">
                    {f.bullets.map((b, j) => (
                      <li key={j} className="flex items-start gap-2.5 text-sm text-[#f0ead8]/70" style={inter}>
                        <Check className="w-3.5 h-3.5 text-[#c9a96e] shrink-0 mt-0.5" /> {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-14 text-center flex flex-col items-center gap-4">
          <PrimaryButton to="/login">
            Start Free — No Card Needed <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
          <a href="#features" className="text-[11px] tracking-[0.2em] uppercase text-[#c9a96e]/50 hover:text-[#c9a96e] transition-colors" style={inter}>
            See all 60+ tools included →
          </a>
        </div>
      </div>
    </section>
  );
}

/** SECTION 5 — MAX AI DIFFERENTIATOR
 *  Purpose: The unique angle. Max is why The Pass wins.
 *  Shows what AI means in practice — not hype, but specifics.
 */
function MaxSection() {
  const [ref, visible] = useFadeIn();
  const CHAT_EXAMPLES = [
    { q: "What's our food cost this week?", a: "Your food cost is 28.4% — 1.6% under budget. Top driver: Salmon (+$340 vs last week). Want me to suggest a menu swap?" },
    { q: "Who's working Saturday night?", a: "Saturday PM: 4 servers, 2 bartenders, 3 line cooks. Carlos and Zoe are approaching overtime — I'd recommend not adding shifts." },
    { q: "Find our handwashing SOP.", a: "Found: 'FOH-003 — Handwashing Protocol'. Last reviewed 14 days ago. 3 of 8 assigned staff haven't acknowledged it yet." },
  ];
  const [chatIdx, setChatIdx] = useState(0);

  return (
    <section
      id="max"
      ref={ref}
      className={`py-24 md:py-32 px-5 bg-[#0a0a0a] transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-center">
        {/* Left: Max chat demo */}
        <div className="order-2 md:order-1">
          <div className="border border-[#c9a96e]/20 bg-[#0d0b07] p-6 md:p-8">
            {/* Header */}
            <div className="flex items-center gap-3 mb-7 pb-5 border-b border-[#c9a96e]/10">
              <img src={MAX_HEAD} alt="Max" className="w-10 h-10 rounded-full object-cover border border-[#c9a96e]/40" />
              <div>
                <p className="text-sm font-medium text-[#f0ead8]" style={inter}>Max</p>
                <p className="text-[10px] text-[#c9a96e]" style={inter}>● Online · Connected to your data</p>
              </div>
            </div>

            {/* Question selector */}
            <div className="flex flex-wrap gap-2 mb-6">
              {CHAT_EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setChatIdx(i)}
                  className={`text-[10px] px-3 py-1.5 border transition-all tracking-wide` + (chatIdx === i ? " border-[#c9a96e] text-[#c9a96e] bg-[#c9a96e]/8" : " border-white/10 text-[#f0ead8]/35 hover:border-white/25")}
                  style={inter}
                >
                  {i === 0 ? "💰 Cost" : i === 1 ? "📅 Schedule" : "📋 SOP"}
                </button>
              ))}
            </div>

            {/* Chat bubbles */}
            <div className="space-y-4">
              <div className="bg-[#c9a96e]/8 border border-[#c9a96e]/15 p-4 text-sm text-[#f0ead8]/65 italic" style={inter}>
                "{CHAT_EXAMPLES[chatIdx].q}"
              </div>
              <div className="bg-[#c9a96e] p-4 ml-6">
                <p className="text-[#0a0a0a] text-sm leading-relaxed font-medium" style={inter}>{CHAT_EXAMPLES[chatIdx].a}</p>
              </div>
            </div>

            <p className="text-[10px] text-[#f0ead8]/20 mt-5 tracking-widest" style={inter}>Max is connected to your live restaurant data</p>
          </div>
        </div>

        {/* Right: Copy */}
        <div className="order-1 md:order-2">
          <GoldTag>Meet Max</GoldTag>
          <h2 className="font-light text-[#f0ead8] leading-tight mb-6" style={{ ...serif, fontSize: "clamp(2rem, 4.5vw, 3.25rem)" }}>
            Your AI restaurant manager, <em className="text-[#c9a96e] italic">always on</em>
          </h2>
          <p className="text-[#f0ead8]/50 text-base leading-relaxed mb-8" style={inter}>
            Max isn't a generic chatbot. It's trained on restaurant operations and connected directly to your live data — invoices, schedules, inventory, SOPs, and sales. Ask anything in plain English.
          </p>
          <div className="space-y-4 mb-10">
            {[
              { icon: MessageSquare, text: "Ask about your actual costs, schedules, and team in plain English" },
              { icon: Zap, text: "Get answers in seconds — not reports in 3 days" },
              { icon: TrendingUp, text: "Proactive alerts: overtime risks, cost spikes, missed completions" },
              { icon: FileText, text: "Generate SOPs, training quizzes, and reports on demand" },
              { icon: ShieldCheck, text: "Instantly surface compliance, allergen, and safety info" },
            ].map(({ icon: Icon, text }, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-7 h-7 border border-[#c9a96e]/25 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-3.5 h-3.5 text-[#c9a96e]" />
                </div>
                <span className="text-sm text-[#f0ead8]/60 leading-relaxed" style={inter}>{text}</span>
              </div>
            ))}
          </div>
          <PrimaryButton to="/login">
            Try Max Free <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
        </div>
      </div>
    </section>
  );
}

/** SECTION 6 — TOOLS MARQUEE
 *  Purpose: Show breadth. "60+ tools" is a credibility signal.
 */
function ToolsMarqueeSection() {
  return (
    <section className="py-16 border-y border-[#c9a96e]/10 bg-[#0d0b07] overflow-hidden">
      <p className="text-center text-[9px] tracking-[0.4em] uppercase text-[#c9a96e] mb-8" style={inter}>
        60+ Professional Tools — All Inside The Pass
      </p>
      <div className="relative overflow-hidden">
        <div className="flex gap-10 whitespace-nowrap" style={{ animation: "scroll-left 45s linear infinite" }}>
          {[...TOOLS_SCROLL, ...TOOLS_SCROLL].map((t, i) => (
            <span key={i} className="text-[11px] text-[#f0ead8]/20 tracking-[0.15em] uppercase shrink-0 hover:text-[#c9a96e] transition-colors cursor-default" style={inter}>
              ✦ {t}
            </span>
          ))}
        </div>
      </div>
      <style>{`@keyframes scroll-left { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
    </section>
  );
}

/** SECTION 7 — QUANTIFIED OUTCOMES
 *  Purpose: Numbers tell the story fast. Result-focused.
 */
function OutcomesSection() {
  const [ref, visible] = useFadeIn();
  return (
    <section
      ref={ref}
      className={`py-20 md:py-28 px-5 bg-[#080806] border-y border-[#c9a96e]/8 transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-5xl mx-auto">
        <p className="text-center text-[9px] tracking-[0.35em] uppercase text-[#c9a96e] mb-12" style={inter}>Real Results From Real Restaurants</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#c9a96e]/8">
          {OUTCOMES.map((o, i) => (
            <div key={i} className="bg-[#080806] text-center py-10 px-4">
              <p className="text-4xl md:text-5xl font-light text-[#c9a96e] tracking-tight mb-2" style={serif}>{o.value}</p>
              <p className="text-sm font-medium text-[#f0ead8]/70 mb-1.5" style={inter}>{o.label}</p>
              <p className="text-[10px] text-[#f0ead8]/25 tracking-wide" style={inter}>{o.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 8 — WHO IT'S FOR
 *  Purpose: Audience segmentation. Each visitor self-identifies.
 *  Independent owner, multi-unit, GM — each gets their hook.
 */
function AudienceSection() {
  const [ref, visible] = useFadeIn();
  return (
    <section
      id="who-its-for"
      ref={ref}
      className={`py-24 md:py-32 px-5 bg-[#0a0a0a] transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <GoldTag>Built For You</GoldTag>
          <h2 className="font-light text-[#f0ead8]" style={{ ...serif, fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            Whether you run one kitchen<br />or twenty
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {AUDIENCES.map((a, i) => (
            <div key={i} className="border border-[#c9a96e]/12 bg-[#0d0b07] p-8 hover:border-[#c9a96e]/30 transition-colors">
              <div className="text-4xl mb-5">{a.emoji}</div>
              <h3 className="text-xl font-light text-[#f0ead8] mb-3" style={serif}>{a.title}</h3>
              <p className="text-sm text-[#f0ead8]/45 leading-relaxed mb-6" style={inter}>{a.desc}</p>
              <ul className="space-y-2.5">
                {a.wins.map((w, j) => (
                  <li key={j} className="flex items-start gap-2.5 text-sm text-[#f0ead8]/65" style={inter}>
                    <ChevronRight className="w-3.5 h-3.5 text-[#c9a96e] shrink-0 mt-0.5" /> {w}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 9 — HOW IT WORKS
 *  Purpose: Remove the "setup fear". 3-step simplicity.
 *  Conversion objection: "Is this complicated to implement?"
 */
function HowItWorksSection() {
  const [ref, visible] = useFadeIn();
  return (
    <section
      id="how-it-works"
      ref={ref}
      className={`py-24 md:py-32 px-5 bg-[#080806] border-y border-[#c9a96e]/8 transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <GoldTag>Setup in Minutes</GoldTag>
          <h2 className="font-light text-[#f0ead8]" style={{ ...serif, fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            Three steps to a smarter restaurant
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-px bg-[#c9a96e]/8">
          {STEPS.map((s, i) => (
            <div key={i} className="bg-[#080806] p-8 md:p-10">
              <p className="text-5xl font-light text-[#c9a96e]/20 mb-6 leading-none" style={serif}>{s.num}</p>
              <h3 className="text-lg font-light text-[#f0ead8] mb-3" style={serif}>{s.title}</h3>
              <p className="text-sm text-[#f0ead8]/45 leading-relaxed" style={inter}>{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 text-center">
          <PrimaryButton to="/login">
            Get Started Today <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
          <p className="text-[10px] text-[#f0ead8]/20 mt-4 tracking-widest" style={inter}>No credit card. No long-term contract. Cancel anytime.</p>
        </div>
      </div>
    </section>
  );
}

/** SECTION 10 — TESTIMONIALS
 *  Purpose: Social proof with specificity.
 *  Role + outcome = believability.
 */
function TestimonialsSection() {
  const [ref, visible] = useFadeIn();
  return (
    <section
      id="testimonials"
      ref={ref}
      className={`py-24 md:py-32 px-5 bg-[#0a0a0a] transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <GoldTag>From The Field</GoldTag>
          <h2 className="font-light text-[#f0ead8]" style={{ ...serif, fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            What restaurant teams are saying
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="border border-[#c9a96e]/12 bg-[#0d0b07] p-8 hover:border-[#c9a96e]/25 transition-colors flex flex-col">
              <div className="flex gap-0.5 mb-5">
                {[...Array(5)].map((_, j) => <Star key={j} className="w-3.5 h-3.5 fill-[#c9a96e] text-[#c9a96e]" />)}
              </div>
              <p className="text-[#f0ead8]/60 text-sm leading-relaxed italic mb-6 flex-1" style={inter}>"{t.quote}"</p>
              {/* Quantified result */}
              <div className="bg-[#c9a96e]/8 border border-[#c9a96e]/20 px-3 py-2 mb-6">
                <p className="text-[11px] tracking-wide text-[#c9a96e] font-medium" style={inter}>{t.result}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#c9a96e]/15 border border-[#c9a96e]/25 flex items-center justify-center shrink-0">
                  <span className="text-[#c9a96e] text-xs font-semibold" style={inter}>{t.avatar}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-[#f0ead8]" style={inter}>{t.name}</p>
                  <p className="text-[10px] text-[#f0ead8]/45" style={inter}>{t.role}</p>
                  <p className="text-[10px] text-[#f0ead8]/25 tracking-wide" style={inter}>{t.restaurant}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 11 — PRICING
 *  Purpose: Reduce friction. Anchor on free. Highlight Pro.
 *  "Start Free" is the primary conversion goal.
 */
function PricingSection() {
  const [ref, visible] = useFadeIn();
  return (
    <section
      id="pricing"
      ref={ref}
      className={`py-24 md:py-32 px-5 bg-[#080806] border-t border-[#c9a96e]/8 transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <GoldTag>Simple Pricing</GoldTag>
          <h2 className="font-light text-[#f0ead8] mb-4" style={{ ...serif, fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            Start free. Scale when you're ready.
          </h2>
          <p className="text-[#f0ead8]/40 text-base" style={inter}>No hidden fees. No locked-in contracts. Cancel any time.</p>
        </div>

        {/* Guarantee badge */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex items-center gap-3 border border-[#c9a96e]/30 bg-[#c9a96e]/5 px-5 py-3">
            <ShieldCheck className="w-4 h-4 text-[#c9a96e] shrink-0" />
            <p className="text-[11px] tracking-[0.15em] text-[#c9a96e] uppercase" style={inter}>
              30-day money-back guarantee · See results or get a full refund
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {PRICING_TIERS.map((tier, i) => (
            <div key={i} className={`p-8 border transition-all ${tier.highlight ? "border-[#c9a96e] bg-[#c9a96e]/5" : "border-[#c9a96e]/12 bg-[#0d0b07]"}`}>
              {tier.highlight && (
                <p className="text-[9px] tracking-[0.3em] uppercase text-[#c9a96e] mb-3" style={inter}>Most Popular</p>
              )}
              <h3 className="text-xl font-light text-[#f0ead8] mb-1.5" style={serif}>{tier.name}</h3>
              <p className="text-3xl font-light text-[#c9a96e] mb-1" style={serif}>{tier.price}</p>
              <p className="text-[11px] text-[#f0ead8]/30 mb-7" style={inter}>{tier.sub}</p>
              <ul className="space-y-2.5 mb-8">
                {tier.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2.5 text-sm text-[#f0ead8]/60" style={inter}>
                    <Check className="w-3.5 h-3.5 text-[#c9a96e] shrink-0 mt-0.5" /> {f}
                  </li>
                ))}
              </ul>
              <Link to="/login">
                <button
                  className={`w-full py-3.5 text-[11px] tracking-[0.25em] uppercase font-semibold transition-all ${tier.highlight ? "bg-[#c9a96e] text-[#0a0a0a] hover:bg-[#dfc08a]" : "border border-[#c9a96e]/25 text-[#c9a96e] hover:bg-[#c9a96e]/8"}`}
                  style={inter}
                >
                  {tier.cta}
                </button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 12 — OBJECTION HANDLING / FAQ
 *  Purpose: Remove final barriers before conversion.
 *  Short, confident answers to the real objections.
 */
function ObjectionsSection() {
  const [ref, visible] = useFadeIn();
  const [open, setOpen] = useState(null);
  return (
    <section
      id="faq"
      ref={ref}
      className={`py-24 md:py-28 px-5 bg-[#0a0a0a] border-t border-[#c9a96e]/8 transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-14">
          <GoldTag>Common Questions</GoldTag>
          <h2 className="font-light text-[#f0ead8]" style={{ ...serif, fontSize: "clamp(1.8rem, 4vw, 3rem)" }}>
            You probably want to know…
          </h2>
        </div>
        <div className="space-y-px">
          {OBJECTION_ANSWERS.map((item, i) => (
            <div key={i} className="border-b border-[#c9a96e]/10">
              <button
                className="w-full flex items-center justify-between py-5 text-left text-[#f0ead8]/80 hover:text-[#f0ead8] transition-colors"
                onClick={() => setOpen(open === i ? null : i)}
              >
                <span className="text-sm font-light pr-4" style={inter}>{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-[#c9a96e] shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && (
                <p className="text-sm text-[#f0ead8]/45 leading-relaxed pb-5 pr-6" style={inter}>{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 13 — FINAL CTA
 *  Purpose: Last chance to convert. Repeat the main offer.
 *  Address the two conversion goals: trial + demo.
 */
function FinalCTASection() {
  const [ref, visible] = useFadeIn();
  return (
    <section
      ref={ref}
      className={`relative py-32 md:py-40 px-5 text-center overflow-hidden bg-[#080806] transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      {/* Background: subtle grid + radial glow */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: "repeating-linear-gradient(0deg, #c9a96e 0, #c9a96e 1px, transparent 0, transparent 80px), repeating-linear-gradient(90deg, #c9a96e 0, #c9a96e 1px, transparent 0, transparent 80px)" }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#c9a96e]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-2xl mx-auto">
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="absolute inset-0 bg-[#c9a96e]/20 rounded-full blur-2xl scale-150" />
            <img src={MAX_HEAD} alt="Max" className="relative w-16 h-16 rounded-full object-cover border-2 border-[#c9a96e]/50" />
          </div>
        </div>

        <GoldTag>✦ &nbsp; Your Restaurant OS Awaits &nbsp; ✦</GoldTag>

        <h2 className="font-light text-[#f0ead8] uppercase tracking-wide mb-3" style={{ ...serif, fontSize: "clamp(2.5rem, 7vw, 5rem)" }}>
          Ready to Run
        </h2>
        <h2 className="font-light text-[#c9a96e] italic leading-none mb-8" style={{ ...serif, fontSize: "clamp(2.5rem, 7vw, 5rem)" }}>
          Smarter?
        </h2>

        <p className="text-[#f0ead8]/45 text-base leading-relaxed mb-10 max-w-xl mx-auto" style={inter}>
          Join restaurants already using The Pass to cut costs, save hours, and build teams that run themselves. Start free — no commitment required.
        </p>

        {/* Single primary CTA */}
        <div className="flex flex-col items-center gap-4 mb-10">
          <PrimaryButton to="/login" className="min-w-[240px] justify-center shadow-[0_0_50px_rgba(201,169,110,0.3)]">
            Start Free Trial — No Card Needed <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
          <a href="#how-it-works" className="flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-[#f0ead8]/30 hover:text-[#f0ead8]/60 transition-colors" style={inter}>
            <Play className="w-3 h-3" /> See a 2-min demo
          </a>
        </div>

        {/* Final friction removers */}
        <div className="flex flex-wrap items-center justify-center gap-6">
          {["Free to start", "Setup in 30 min", "No credit card", "Cancel anytime"].map((t, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[10px] tracking-widest text-[#f0ead8]/25 uppercase" style={inter}>
              <Check className="w-3 h-3 text-[#c9a96e]" /> {t}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** SECTION 14 — FOOTER */
function FooterSection() {
  return (
    <footer className="border-t border-[#c9a96e]/10 py-10 bg-[#080806]">
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="flex items-center gap-3">
          <img src={MAX_HEAD} alt="Max" className="w-7 h-7 rounded-full object-cover border border-[#c9a96e]/30" />
          <span className="text-sm tracking-[0.2em] text-[#f0ead8]/25 uppercase" style={inter}>The Pass · Powered by Max</span>
        </div>
        <div className="flex gap-6">
          {["Features", "Pricing", "Sign In"].map((l, i) => (
            <a key={i} href="#" className="text-[11px] tracking-widest uppercase text-[#f0ead8]/25 hover:text-[#f0ead8]/50 transition-colors" style={inter}>{l}</a>
          ))}
        </div>
        <p className="text-[11px] text-[#f0ead8]/15 tracking-widest" style={inter}>© 2026 The Pass. All rights reserved.</p>
      </div>
    </footer>
  );
}

// ─── Main Export ──────────────────────────────────────────────────

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f0ead8] overflow-x-hidden">
      <Nav />
      <HeroSection />
      <TrustBarSection />
      <PainPointsSection />
      <FeaturesSection />
      <MaxSection />
      <TestimonialsSection />
      <OutcomesSection />
      <AudienceSection />
      <HowItWorksSection />
      <PricingSection />
      <ObjectionsSection />
      <FinalCTASection />
      <FooterSection />
    </div>
  );
}