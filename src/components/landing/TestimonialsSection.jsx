import { Star } from "lucide-react";

const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Social Proof / Testimonials ──
// Headline options:
// A) "What operators are saying"
// B) "Real results from real restaurants"
// C) "From the people who run the kitchen"

const TESTIMONIALS = [
  {
    quote: "Max cut my food cost reporting from 3 hours to 10 minutes. I don't know how I ran a kitchen without it.",
    name: "Chef Marcus D.",
    role: "Executive Chef",
    type: "Fine Dining, 85 covers",
    avatar: "MD",
    highlight: "3 hours → 10 minutes",
  },
  {
    quote: "The scheduling tool alone saved us hundreds in overtime every week. The whole team loves the shift swap feature.",
    name: "Sarah K.",
    role: "General Manager",
    type: "Casual Dining, 3 locations",
    avatar: "SK",
    highlight: "Hundreds saved weekly",
  },
  {
    quote: "We run 4 outlets and finally have one dashboard for everything. Our SOPs are consistent across all locations for the first time.",
    name: "Tommy R.",
    role: "F&B Director",
    type: "Hotel Group, 4 outlets",
    avatar: "TR",
    highlight: "4 outlets, 1 system",
  },
  {
    quote: "New hires actually complete training before their first shift now. Max handles the questions I used to answer 10 times a day.",
    name: "Keisha M.",
    role: "Kitchen Manager",
    type: "Fast Casual, 2 locations",
    avatar: "KM",
    highlight: "Training before first shift",
  },
  {
    quote: "I used to dread Monday morning numbers. Now Max sends me the weekly flash report before I even get to the restaurant.",
    name: "David L.",
    role: "Owner / Operator",
    type: "Independent Restaurant",
    avatar: "DL",
    highlight: "Automated weekly report",
  },
  {
    quote: "The daily checklists changed everything. Every shift opens the same way. My team stopped asking 'what should I do first?'",
    name: "Ana P.",
    role: "FOH Manager",
    type: "Upscale Casual",
    avatar: "AP",
    highlight: "Every shift, same standard",
  },
];

export default function TestimonialsSection() {
  return (
    <section className="py-24 px-5 bg-[#080806]">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="text-center mb-14">
          <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-4" style={inter}>From The Field</p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-[#f0ead8] leading-tight mb-4">
            Real results from real restaurants.
          </h2>
          <p className="text-base text-[#f0ead8]/45 max-w-xl mx-auto" style={{ ...inter, fontWeight: 300 }}>
            Independent restaurants, multi-unit groups, and hotel F&B teams — all running tighter operations with The Pass.
          </p>
        </div>

        {/* Testimonials grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="border border-[#c9a96e]/12 bg-[#0d0b07] rounded-2xl p-6 hover:border-[#c9a96e]/30 transition-colors flex flex-col">
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => <Star key={j} className="w-3 h-3 fill-[#c9a96e] text-[#c9a96e]" />)}
              </div>

              {/* Highlight stat */}
              <div className="inline-flex mb-4">
                <span className="text-[10px] tracking-[0.15em] uppercase border border-[#c9a96e]/25 text-[#c9a96e] px-3 py-1 rounded-full" style={inter}>
                  {t.highlight}
                </span>
              </div>

              {/* Quote */}
              <p className="text-sm text-[#f0ead8]/60 leading-relaxed italic flex-1 mb-6" style={inter}>
                "{t.quote}"
              </p>

              {/* Attribution */}
              <div className="flex items-center gap-3 pt-4 border-t border-white/8">
                <div className="w-9 h-9 rounded-full bg-[#c9a96e]/15 border border-[#c9a96e]/25 flex items-center justify-center shrink-0">
                  <span className="text-[#c9a96e] text-xs font-medium" style={inter}>{t.avatar}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-[#f0ead8]">{t.name}</p>
                  <p className="text-[10px] text-[#f0ead8]/35" style={inter}>{t.role} · {t.type}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}