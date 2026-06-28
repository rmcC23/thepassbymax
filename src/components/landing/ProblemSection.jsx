const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Why The Pass — agitate the problem, then position the solution ──
// Headline: "Running a restaurant shouldn't feel like chaos."
// Subhead: "Most operators are managing their team on group chats, their costs on spreadsheets, and their training on printouts. That's not a system. That's survival mode."

const PAIN_POINTS = [
  {
    icon: "📋",
    pain: "Staff don't follow the same procedures twice",
    cost: "Inconsistency kills your reputation — one bad shift undoes a hundred good ones.",
  },
  {
    icon: "📅",
    pain: "Scheduling takes hours and still causes conflicts",
    cost: "Every overtime dollar and missed shift is money you didn't budget for.",
  },
  {
    icon: "📂",
    pain: "Training is scattered across binders and group chats",
    cost: "New hires take weeks to get up to speed — and they still get it wrong.",
  },
  {
    icon: "🔁",
    pain: "Tasks fall through the cracks every shift",
    cost: "Opening and closing procedures depend entirely on who's working — not on a system.",
  },
];

export default function ProblemSection() {
  return (
    <section id="why" className="py-24 px-5 bg-[#080806]">
      <div className="max-w-5xl mx-auto">

        {/* Section label */}
        <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-5 text-center" style={inter}>The Problem</p>

        {/* Headline */}
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-[#f0ead8] text-center leading-tight mb-4">
          Running a restaurant<br />shouldn't feel like chaos.
        </h2>

        {/* Subheadline */}
        <p className="text-base md:text-lg text-[#f0ead8]/50 text-center max-w-2xl mx-auto leading-relaxed mb-16" style={{ ...inter, fontWeight: 300 }}>
          Most operators are managing their team on group chats, their SOPs in binders, and their schedules in spreadsheets. That's not a system. That's survival mode.
        </p>

        {/* Pain points grid */}
        <div className="grid sm:grid-cols-2 gap-5 mb-16">
          {PAIN_POINTS.map((p, i) => (
            <div key={i} className="border border-white/8 bg-[#0d0b07] p-6 rounded-xl">
              <div className="text-2xl mb-4">{p.icon}</div>
              <h3 className="text-base font-medium text-[#f0ead8]/85 mb-2">{p.pain}</h3>
              <p className="text-sm text-[#f0ead8]/40 leading-relaxed" style={inter}>{p.cost}</p>
            </div>
          ))}
        </div>

        {/* Bridge to solution */}
        <div className="text-center border border-[#c9a96e]/20 rounded-2xl p-8 bg-[#c9a96e]/5">
          <p className="text-[10px] tracking-[0.3em] text-[#c9a96e] uppercase mb-4" style={inter}>The Solution</p>
          <h3 className="text-2xl md:text-3xl font-light text-[#f0ead8] mb-4">
            One platform. Every shift. Every location.
          </h3>
          <p className="text-base text-[#f0ead8]/55 max-w-xl mx-auto leading-relaxed" style={{ ...inter, fontWeight: 300 }}>
            The Pass brings your scheduling, SOPs, training, tasks, and AI together — so your operation runs the same way whether you're there or not.
          </p>
        </div>

      </div>
    </section>
  );
}