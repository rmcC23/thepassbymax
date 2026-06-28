import { Link } from "react-router-dom";
import { ArrowRight, Play, Calendar, BookOpen, Bot, ClipboardList } from "lucide-react";

const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Demo CTA ── mid-page conversion moment ──
// Headline options:
// A) "See it before you commit."
// B) "Try The Pass before you buy."
// C) "Explore a fully loaded restaurant in 3 minutes."

const DEMO_MODULES = [
  { icon: Calendar, label: "Scheduling", desc: "Live shift grid with labor cost tracking" },
  { icon: BookOpen, label: "SOP Library", desc: "5 pre-written procedures with assignments" },
  { icon: ClipboardList, label: "Daily Checklists", desc: "Opening, closing, and custom tasks" },
  { icon: Bot, label: "Ask Max", desc: "AI connected to all your demo data" },
];

export default function DemoSection() {
  return (
    <section id="demo" className="py-24 px-5 bg-[#0a0a0a]">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-4" style={inter}>No Commitment</p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-[#f0ead8] leading-tight mb-4">
            See it before you commit.
          </h2>
          <p className="text-base text-[#f0ead8]/50 max-w-xl mx-auto leading-relaxed" style={{ ...inter, fontWeight: 300 }}>
            Explore a fully loaded restaurant demo with real schedules, SOPs, training, and analytics. No credit card. No setup. Just 3 minutes.
          </p>
        </div>

        {/* Demo preview card */}
        <div className="border border-[#c9a96e]/20 rounded-2xl overflow-hidden bg-[#0d0b07]">
          {/* Card header */}
          <div className="bg-gradient-to-r from-[#c9a96e]/10 to-transparent border-b border-[#c9a96e]/15 px-7 py-5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-[10px] tracking-[0.25em] uppercase text-[#c9a96e]/70 mb-1" style={inter}>Interactive Demo</p>
                <h3 className="text-lg font-light text-[#f0ead8]">The Ember Bistro — Sample Restaurant</h3>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#f0ead8]/40" style={inter}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Live demo environment
              </div>
            </div>
          </div>

          {/* Demo modules */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/8">
            {DEMO_MODULES.map((mod, i) => {
              const Icon = mod.icon;
              return (
              <div key={i} className="p-6 text-center hover:bg-white/3 transition-colors">
                <Icon className="w-6 h-6 text-[#c9a96e] mx-auto mb-3" />
                <p className="text-sm font-medium text-[#f0ead8] mb-1">{mod.label}</p>
                <p className="text-xs text-[#f0ead8]/40 leading-relaxed" style={inter}>{mod.desc}</p>
              </div>
              );
            })}
          </div>

          {/* CTA */}
          <div className="px-7 py-6 border-t border-white/8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-sm text-[#f0ead8]/40" style={inter}>
              <span>✓ 10 demo employees</span>
              <span>✓ Full week of shifts</span>
              <span>✓ 5 SOPs loaded</span>
              <span>✓ Max AI connected</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link to="/demo">
                <button className="group inline-flex items-center gap-2 bg-[#c9a96e] text-[#0a0a0a] px-8 py-3.5 text-[11px] tracking-[0.2em] uppercase font-semibold hover:bg-[#dfc08a] transition-all" style={inter}>
                  Launch Demo
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* Guided tour note */}
        <p className="text-center text-xs text-[#f0ead8]/25 mt-5 flex items-center justify-center gap-2" style={inter}>
          <Play className="w-3 h-3" />
          Includes a 7-step guided tour of every key feature
        </p>
      </div>
    </section>
  );
}