import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Calendar, BookOpen, ClipboardList, GraduationCap, Bot, BarChart2 } from "lucide-react";

const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Core Features ── each feature speaks to a specific operator pain ──
const FEATURES = [
  {
    id: "scheduling",
    icon: Calendar,
    tag: "Labor Management",
    headline: "Build your schedule in minutes. Not hours.",
    body: "Stop texting your team one by one to fill shifts. The Pass gives you a drag-and-drop weekly scheduler with real-time labor cost tracking, overtime alerts, and one-tap staff notifications — all from your phone.",
    bullets: [
      "Weekly schedule grid with labor cost bar",
      "Overtime warnings before they happen",
      "Shift swap requests with manager approval",
      "Staff availability and time-off tracking",
      "AI Max Scheduler generates draft schedules automatically",
    ],
    cta: "See Scheduling",
    link: "/scheduling",
    color: "from-blue-500/15 to-transparent",
    accent: "#60a5fa",
    stat: { num: "4hrs", desc: "saved per schedule, per week" },
  },
  {
    id: "sops",
    icon: BookOpen,
    tag: "SOPs & Procedures",
    headline: "Your team does it right. Every time.",
    body: "Stop hoping your team remembers the procedure. SOPs in The Pass are organized, searchable, version-controlled, and assignable — with acknowledgement tracking and Max AI to answer questions instantly.",
    bullets: [
      "Centralized SOP library by department and category",
      "Required acknowledgement and quiz completion",
      "Version history — always on the latest",
      "Ask Max to find any procedure instantly",
      "Assign SOPs to roles or individuals",
    ],
    cta: "Explore SOPs",
    link: "/sops",
    color: "from-violet-500/15 to-transparent",
    accent: "#a78bfa",
    stat: { num: "100%", desc: "team alignment on procedures" },
  },
  {
    id: "training",
    icon: GraduationCap,
    tag: "Team Training",
    headline: "Train new hires before their first shift.",
    body: "The Max Training Center delivers structured lessons with built-in quizzes — accessible anywhere, on any device. Managers see completion progress in real time. No more training binders. No more guessing.",
    bullets: [
      "Structured learning paths for every role",
      "AI-generated quizzes from your own content",
      "Real-time completion tracking for managers",
      "Training tied directly to your SOP library",
      "Max AI answers training questions on the spot",
    ],
    cta: "See Training",
    link: "/training-center",
    color: "from-pink-500/15 to-transparent",
    accent: "#f472b6",
    stat: { num: "50%", desc: "faster new hire onboarding" },
  },
  {
    id: "tasks",
    icon: ClipboardList,
    tag: "Daily Checklists",
    headline: "Your opening and closing runs itself.",
    body: "Every shift runs the same way with daily checklists for opening, closing, cleaning, and custom tasks. Assign by role, track completion in real time, and get notified when something slips — before it becomes a problem.",
    bullets: [
      "Opening, closing, cleaning, and custom checklists",
      "Role-based assignments — auto-generated every shift",
      "Real-time completion visibility for managers",
      "Timestamped records for accountability",
      "Max AI sends reminders and flags missed items",
    ],
    cta: "See Checklists",
    link: "/daily-checklists",
    color: "from-orange-500/15 to-transparent",
    accent: "#fb923c",
    stat: { num: "Zero", desc: "missed opening procedures" },
  },
  {
    id: "max",
    icon: Bot,
    tag: "Max AI Assistant",
    headline: "Ask Max. Get answers in seconds.",
    body: "Max is connected to every corner of your operation — your schedules, SOPs, training, costs, and inventory. Ask anything in plain English and get a direct answer with a link to the source. No searching. No guessing.",
    bullets: [
      "\"Who's working Friday night?\" — answered instantly",
      "\"What's our food safety SOP?\" — finds it in seconds",
      "\"Summarize this week's labor cost\" — done",
      "Proactive alerts for overtime, missed tasks, and cost spikes",
      "Voice-enabled for hands-free use on the floor",
    ],
    cta: "Chat with Max",
    link: "/ai-assistant",
    color: "from-amber-500/15 to-transparent",
    accent: "#c9a96e",
    stat: { num: "24/7", desc: "AI available every shift" },
  },
  {
    id: "analytics",
    icon: BarChart2,
    tag: "Labor & Cost Analytics",
    headline: "Know your numbers before service starts.",
    body: "Real-time labor %, food cost %, prime cost, and sales-per-labor-hour — all updated live. Max flags problems before they hit your P&L and tells you exactly what to do about it.",
    bullets: [
      "Live labor % vs. revenue target",
      "Food cost and prime cost tracking",
      "Sales per labor hour by shift and department",
      "AI-generated weekly flash report",
      "Budget vs. actual at a glance",
    ],
    cta: "See Analytics",
    link: "/labor-analytics-dashboard",
    color: "from-emerald-500/15 to-transparent",
    accent: "#34d399",
    stat: { num: "3–5%", desc: "average food cost savings" },
  },
];

export default function FeaturesSection() {
  const [active, setActive] = useState(0);
  const f = FEATURES[active];
  const Icon = f.icon;

  return (
    <section id="features" className="py-24 px-5 bg-[#0a0a0a]">
      <div className="max-w-7xl mx-auto">

        {/* Section header */}
        <div className="text-center mb-14">
          <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-4" style={inter}>What's Inside</p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-[#f0ead8] leading-tight mb-4">
            Six systems. One platform.
          </h2>
          <p className="text-base text-[#f0ead8]/45 max-w-xl mx-auto" style={{ ...inter, fontWeight: 300 }}>
            Everything your team needs to run a consistent, efficient, and profitable operation — without switching between apps.
          </p>
        </div>

        {/* Feature nav tabs — mobile: horizontal scroll, desktop: wrap */}
        <div className="flex gap-2 mb-10 overflow-x-auto pb-1 -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap md:justify-center scrollbar-none">
          {FEATURES.map((feat, i) => {
            const FIcon = feat.icon;
            return (
              <button
                key={feat.id}
                onClick={() => setActive(i)}
                className={`flex items-center gap-2 px-4 py-2.5 text-[11px] tracking-wider uppercase border transition-all shrink-0 whitespace-nowrap ${
                  active === i
                    ? "border-[#c9a96e] bg-[#c9a96e]/10 text-[#c9a96e]"
                    : "border-white/10 text-[#f0ead8]/40 hover:border-white/25 hover:text-[#f0ead8]/70"
                }`}
                style={inter}
              >
                <FIcon className="w-3.5 h-3.5" />
                {feat.tag}
              </button>
            );
          })}
        </div>

        {/* Active feature panel */}
        <div key={f.id} className={`grid md:grid-cols-2 gap-10 items-start rounded-2xl border border-white/8 p-6 md:p-10 bg-gradient-to-br ${f.color} bg-[#0d0b07]`}>
          {/* Left: copy */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center border" style={{ borderColor: `${f.accent}30`, backgroundColor: `${f.accent}15` }}>
                <Icon className="w-4 h-4" style={{ color: f.accent }} />
              </div>
              <span className="text-[10px] tracking-[0.3em] uppercase border px-3 py-1 rounded-full" style={{ ...inter, color: f.accent, borderColor: `${f.accent}30` }}>
                {f.tag}
              </span>
            </div>

            <h3 className="text-2xl md:text-3xl font-light text-[#f0ead8] leading-snug mb-4">{f.headline}</h3>
            <p className="text-base text-[#f0ead8]/55 leading-relaxed mb-7" style={{ ...inter, fontWeight: 300 }}>{f.body}</p>

            {/* Bullets */}
            <ul className="space-y-3 mb-8">
              {f.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-3">
                  <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: f.accent }} />
                  <span className="text-sm text-[#f0ead8]/65" style={inter}>{b}</span>
                </li>
              ))}
            </ul>

            {/* Stat + CTA */}
            <div className="flex items-center gap-5 flex-wrap">
              <div className="rounded-xl border px-5 py-3" style={{ borderColor: `${f.accent}25`, backgroundColor: `${f.accent}08` }}>
                <div className="text-2xl font-light" style={{ color: f.accent }}>{f.stat.num}</div>
                <div className="text-[10px] tracking-wide text-[#f0ead8]/35 uppercase mt-0.5" style={inter}>{f.stat.desc}</div>
              </div>
              <Link to={f.link}>
                <button className="group inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase border px-5 py-3 hover:bg-[#c9a96e] hover:border-[#c9a96e] hover:text-[#0a0a0a] transition-all text-[#c9a96e] border-[#c9a96e]/30" style={inter}>
                  {f.cta} <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </Link>
            </div>
          </div>

          {/* Right: placeholder for screenshot / visual */}
          <div className="rounded-xl border border-white/8 bg-[#080806] aspect-[4/3] flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 60% 40%, ${f.accent}10, transparent 70%)` }} />
            <div className="text-center relative z-10">
              <Icon className="w-12 h-12 mx-auto mb-4 opacity-20" style={{ color: f.accent }} />
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#f0ead8]/20" style={inter}>Screenshot coming soon</p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}