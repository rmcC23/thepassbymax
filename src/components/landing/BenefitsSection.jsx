const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Benefits — audience-specific value props ──
// Headline: "Built for every role in your restaurant"
// Audience: Owner, GM, Manager, Multi-unit Operator

const AUDIENCES = [
  {
    role: "Restaurant Owner",
    emoji: "👔",
    headline: "Finally, full visibility — without being there.",
    benefits: [
      "See labor %, food cost, and prime cost from your phone",
      "Know your daily sales and budget status in real time",
      "Get a weekly flash report from Max every Monday",
      "Trust your team runs the same way whether you're there or not",
    ],
  },
  {
    role: "General Manager",
    emoji: "📊",
    headline: "Spend less time on admin. More time on the floor.",
    benefits: [
      "Build the weekly schedule in minutes — not hours",
      "Assign SOPs, track acknowledgements, and manage training",
      "Daily checklists ensure every shift opens and closes right",
      "Max answers team questions so you don't have to",
    ],
  },
  {
    role: "Kitchen Manager",
    emoji: "👨‍🍳",
    headline: "Consistent execution. Every service.",
    benefits: [
      "SOPs organized by department — always current, never lost",
      "Train BOH staff with structured lessons and quizzes",
      "Track prep lists, waste logs, and temperature logs in one place",
      "Max surfaces food cost alerts before they hit your P&L",
    ],
  },
  {
    role: "Multi-Unit Operator",
    emoji: "🏢",
    headline: "One standard. Every location.",
    benefits: [
      "Push SOPs and training to all locations at once",
      "Compare labor % and sales across your portfolio",
      "Consistent opening and closing procedures everywhere",
      "Max is your on-call manager at every location, 24/7",
    ],
  },
];

export default function BenefitsSection() {
  return (
    <section className="py-24 px-5 bg-[#0d0b07]">
      <div className="max-w-6xl mx-auto">

        {/* Section header */}
        <div className="text-center mb-14">
          <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-4" style={inter}>Built For You</p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-[#f0ead8] leading-tight mb-4">
            Built for every role<br />in your restaurant.
          </h2>
          <p className="text-base text-[#f0ead8]/45 max-w-xl mx-auto" style={{ ...inter, fontWeight: 300 }}>
            Whether you're an owner checking numbers from home or a GM building next week's schedule, The Pass works the way you do.
          </p>
        </div>

        {/* Audience cards */}
        <div className="grid sm:grid-cols-2 gap-6">
          {AUDIENCES.map((a, i) => (
            <div key={i} className="border border-white/8 bg-[#080806] rounded-2xl p-7 hover:border-[#c9a96e]/25 transition-colors">
              <div className="flex items-center gap-3 mb-5">
                <span className="text-3xl">{a.emoji}</span>
                <div>
                  <p className="text-[9px] tracking-[0.3em] text-[#c9a96e]/70 uppercase mb-0.5" style={inter}>For the</p>
                  <p className="text-base font-medium text-[#f0ead8]">{a.role}</p>
                </div>
              </div>
              <h3 className="text-lg font-light text-[#f0ead8]/90 leading-snug mb-5">{a.headline}</h3>
              <ul className="space-y-3">
                {a.benefits.map((b, j) => (
                  <li key={j} className="flex items-start gap-3">
                    <span className="text-[#c9a96e] mt-0.5 text-xs shrink-0">✓</span>
                    <span className="text-sm text-[#f0ead8]/55 leading-relaxed" style={inter}>{b}</span>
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