import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Play } from "lucide-react";

const HERO_IMG = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/77801f6b6_generated_image.png";
const MAX_ARMS = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/5f3764adf_generated_image.png";
const inter = { fontFamily: "Inter, sans-serif" };

// ─── HEADLINE OPTIONS (pick one to activate) ───────────────────────────────
// Option A: Pain-first / time-saving
// "Stop Running Your Restaurant. Start Managing It."
// Subhead: "The Pass gives independent restaurants and multi-unit operators one AI-powered platform to handle scheduling, training, SOPs, and daily operations — in less time than your morning briefing."

// Option B: Outcome-first / results
// "Run a Tighter Restaurant. Save 10+ Hours a Week."
// Subhead: "Scheduling, training, SOPs, tasks, and your AI manager Max — all in one place. Built for the operators who can't afford to slow down."

// Option C: Challenger / competitor displacement
// "Your Restaurant Deserves Better Than Spreadsheets."
// Subhead: "The Pass replaces your scattered tools with one connected system — scheduling, training, SOPs, checklists, and Max AI — so your team runs the same way every shift."

// Option D: AI-forward
// "Meet Max. Your Restaurant's First AI Manager."
// Subhead: "Max handles your scheduling, training, SOPs, and daily tasks while you focus on the floor. One platform. Every shift. Every location."

// Option E: Simplicity / ease
// "Everything Your Restaurant Needs. Nothing It Doesn't."
// Subhead: "From scheduling your weekend crew to training a new hire, The Pass keeps your whole operation running smoothly — powered by Max AI."

// ── ACTIVE HEADLINE (Option B — outcome-first, highest conversion intent) ──
const HEADLINE_LINE1 = "Run a Tighter";
const HEADLINE_LINE2 = "Restaurant.";
const SUBHEADLINE = "Save 10+ hours a week on scheduling, training, and daily operations. The Pass gives your team one place for everything — powered by Max AI.";
const PROOF_LINE = "Used by independent restaurants and multi-unit operators.";

export default function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-5 pt-20 pb-12 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img src={HERO_IMG} alt="" className="w-full h-full object-cover scale-105" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/85 via-[#0a0a0a]/65 to-[#0a0a0a]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/50 via-transparent to-[#0a0a0a]/30" />
      </div>

      {/* Max figure — desktop only */}
      <div className="absolute right-0 bottom-0 hidden xl:block h-[80vh] w-auto z-10 pointer-events-none">
        <img src={MAX_ARMS} alt="Max AI" className="h-full w-auto object-contain object-bottom drop-shadow-2xl opacity-80" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto">

        {/* Trust badge */}
        <div className="inline-flex items-center gap-2 border border-[#c9a96e]/30 px-4 py-2 rounded-full mb-8 bg-[#c9a96e]/5 backdrop-blur-sm">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] tracking-[0.25em] text-[#c9a96e] uppercase" style={inter}>AI-Powered Restaurant OS · Free Trial Available</span>
        </div>

        {/* Headline */}
        <h1 className="text-[13vw] sm:text-[10vw] md:text-8xl font-light tracking-tight text-[#f0ead8] leading-none mb-2">
          {HEADLINE_LINE1}
        </h1>
        <h1 className="text-[13vw] sm:text-[10vw] md:text-8xl font-light tracking-tight text-[#c9a96e] italic leading-none mb-8">
          {HEADLINE_LINE2}
        </h1>

        {/* Subheadline */}
        <p className="text-lg sm:text-xl md:text-2xl font-light text-[#f0ead8]/70 max-w-2xl mx-auto leading-relaxed mb-4" style={inter}>
          {SUBHEADLINE}
        </p>

        {/* Social proof line */}
        <p className="text-sm text-[#f0ead8]/35 mb-10 tracking-wide" style={inter}>
          {PROOF_LINE}
        </p>

        {/* Primary + Secondary CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <Link to="/demo">
            <button className="group inline-flex items-center gap-3 bg-[#c9a96e] text-[#0a0a0a] px-10 py-4 text-xs tracking-[0.3em] uppercase font-semibold hover:bg-[#dfc08a] transition-all duration-300 w-full sm:w-auto justify-center" style={inter}>
              Start Free Trial
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
          <a href="#demo">
            <button className="group inline-flex items-center gap-2.5 border border-white/20 text-[#f0ead8]/65 hover:text-[#f0ead8] hover:border-white/40 px-8 py-4 text-xs tracking-[0.25em] uppercase transition-all w-full sm:w-auto justify-center" style={inter}>
              <Play className="w-3.5 h-3.5" />
              Watch Demo
            </button>
          </a>
        </div>

        {/* Micro-trust row */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {["No credit card", "Setup in minutes", "Cancel anytime"].map(t => (
            <span key={t} className="text-[11px] text-[#f0ead8]/35 tracking-wide flex items-center gap-1.5" style={inter}>
              <span className="text-emerald-400">✓</span> {t}
            </span>
          ))}
        </div>
      </div>

      {/* Scroll cue */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce opacity-25">
        <ChevronDown className="w-5 h-5 text-[#c9a96e]" />
      </div>
    </section>
  );
}