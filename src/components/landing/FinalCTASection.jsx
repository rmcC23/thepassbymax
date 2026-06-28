import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";
const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Final CTA ──
// Headline options:
// A) "Your restaurant deserves a better system."
// B) "Ready to stop running on chaos?"
// C) "One platform. Every shift. Every location."
// D) "Start running a tighter restaurant — today."

// ACTIVE: Option D — action-oriented, echoes hero headline for consistency

export default function FinalCTASection() {
  return (
    <section className="relative py-36 px-5 text-center overflow-hidden bg-[#080806]">
      {/* Grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, #c9a96e 0, #c9a96e 1px, transparent 0, transparent 80px), repeating-linear-gradient(90deg, #c9a96e 0, #c9a96e 1px, transparent 0, transparent 80px)"
        }}
      />
      {/* Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#c9a96e]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Max avatar */}
      <div className="relative z-10 flex justify-center mb-8">
        <div className="relative">
          <div className="absolute inset-0 bg-[#c9a96e]/20 rounded-full blur-2xl scale-150" />
          <img src={MAX_HEAD} alt="Max" className="relative w-16 h-16 rounded-full object-cover border-2 border-[#c9a96e]/50" />
        </div>
      </div>

      <div className="relative z-10 max-w-3xl mx-auto">
        {/* Pre-headline */}
        <p className="text-[10px] tracking-[0.4em] text-[#c9a96e] uppercase mb-7" style={inter}>
          ✦ &nbsp; Start Today · No Credit Card &nbsp; ✦
        </p>

        {/* Headline */}
        <h2 className="text-5xl md:text-7xl font-light text-[#f0ead8] uppercase tracking-[0.08em] leading-none mb-3">
          Start running a
        </h2>
        <h2 className="text-5xl md:text-7xl font-light text-[#c9a96e] italic leading-none mb-10">
          tighter restaurant.
        </h2>

        {/* Supporting copy */}
        <p className="text-base text-[#f0ead8]/45 mb-3 leading-relaxed max-w-xl mx-auto" style={{ ...inter, fontWeight: 300 }}>
          Join operators who've replaced scattered tools, binders, and group chats with one connected system — powered by Max AI.
        </p>
        <p className="text-xs text-[#f0ead8]/25 tracking-widest mb-12" style={inter}>
          Scheduling · SOPs · Training · Tasks · AI — all in one place.
        </p>

        {/* Primary CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <Link to="/demo">
            <button className="group inline-flex items-center gap-3 bg-[#c9a96e] text-[#0a0a0a] px-12 py-5 text-xs tracking-[0.3em] uppercase font-semibold hover:bg-[#dfc08a] transition-all duration-300 w-full sm:w-auto justify-center" style={inter}>
              Start Free Trial
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
          <Link to="/demo">
            <button className="group inline-flex items-center gap-3 border border-white/20 text-[#f0ead8]/60 hover:text-[#f0ead8] hover:border-white/40 px-10 py-5 text-xs tracking-[0.25em] uppercase transition-all w-full sm:w-auto justify-center" style={inter}>
              Explore Demo First
            </button>
          </Link>
        </div>

        {/* Risk removers */}
        <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2">
          {["Free to start", "No credit card", "Setup in minutes", "Cancel anytime"].map((tag, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[10px] tracking-widest text-[#f0ead8]/30 uppercase" style={inter}>
              <Check className="w-3 h-3 text-[#c9a96e]" /> {tag}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}