import { Link } from "react-router-dom";
import { ArrowRight, MessageSquare, Zap, TrendingUp, FileText, Brain } from "lucide-react";

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";
const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Meet Max ── dedicated AI section for trust + differentiation ──
// Headline options:
// A) "Meet Max. The AI that knows your whole restaurant."
// B) "Your best manager never takes a day off."
// C) "Max answers in seconds what used to take hours."

// ACTIVE: Option A — clearest product-market fit statement

const CHAT_EXAMPLES = [
  {
    q: "Who's working Saturday night?",
    a: "Sofia Torres (Bar, 5pm–1am), Darius Webb (Server, 4pm–11pm), Liam O'Brien (Busser, 4pm–10pm), and 3 others. Want me to check if you're under-staffed?",
  },
  {
    q: "What's our food cost this week?",
    a: "28.4% — 1.6% under your 30% target. Salmon is up $340 vs. last week. Want menu swap suggestions to offset it?",
  },
  {
    q: "What does our opening checklist include?",
    a: "Your FOH opening SOP (FOH-001) has 12 steps including: unlock doors, set table layouts, stock server stations, test POS, and run pre-shift briefing. Opening it now.",
  },
];

const CAPABILITIES = [
  { icon: MessageSquare, text: "Answer team questions in plain English" },
  { icon: Zap, text: "Pull answers from your real data instantly" },
  { icon: TrendingUp, text: "Proactive alerts for overtime and cost spikes" },
  { icon: FileText, text: "Generate reports, plans, and SOPs on demand" },
  { icon: Brain, text: "Trained on restaurant operations — not generic AI" },
];

export default function MaxSection() {
  return (
    <section id="max" className="py-24 px-5 bg-[#080806]">
      <div className="max-w-6xl mx-auto">

        {/* Section header */}
        <div className="text-center mb-16">
          <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-4" style={inter}>Your AI Partner</p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-[#f0ead8] leading-tight mb-4">
            Meet Max. The AI that knows<br />
            <em className="italic text-[#c9a96e]">your whole restaurant.</em>
          </h2>
          <p className="text-base text-[#f0ead8]/50 max-w-2xl mx-auto leading-relaxed" style={{ ...inter, fontWeight: 300 }}>
            Unlike generic AI tools, Max is connected to your live data — schedules, SOPs, costs, training, and inventory. Ask anything. Get a real answer.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 items-start">

          {/* Left: Live chat demo */}
          <div>
            <div className="bg-[#0d0b07] border border-[#c9a96e]/20 rounded-2xl overflow-hidden">
              {/* Chat header */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-[#c9a96e]/15">
                <img src={MAX_HEAD} alt="Max" className="w-9 h-9 rounded-full object-cover border border-[#c9a96e]/40" />
                <div>
                  <p className="text-sm font-medium text-[#f0ead8]">Max</p>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <p className="text-[10px] text-[#f0ead8]/40" style={inter}>Always on · Connected to your data</p>
                  </div>
                </div>
              </div>

              {/* Example conversations */}
              <div className="p-5 space-y-6">
                {CHAT_EXAMPLES.map((ex, i) => (
                  <div key={i} className="space-y-3">
                    {/* User message */}
                    <div className="flex justify-end">
                      <div className="bg-[#c9a96e]/15 border border-[#c9a96e]/20 rounded-2xl rounded-tr-none px-4 py-3 max-w-[85%]">
                        <p className="text-sm text-[#f0ead8]/80" style={inter}>"{ex.q}"</p>
                      </div>
                    </div>
                    {/* Max response */}
                    <div className="flex gap-2.5">
                      <img src={MAX_HEAD} alt="Max" className="w-7 h-7 rounded-full object-cover border border-[#c9a96e]/30 shrink-0 mt-0.5" />
                      <div className="bg-[#c9a96e] rounded-2xl rounded-tl-none px-4 py-3 max-w-[85%]">
                        <p className="text-xs text-[#0a0a0a] font-medium leading-relaxed" style={inter}>{ex.a}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Input placeholder */}
              <div className="px-5 pb-5">
                <div className="border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3">
                  <span className="text-sm text-[#f0ead8]/25" style={inter}>Ask Max anything…</span>
                  <div className="ml-auto w-7 h-7 bg-[#c9a96e] rounded-lg flex items-center justify-center">
                    <span className="text-[#0a0a0a] text-xs">↑</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Capabilities + CTA */}
          <div className="space-y-8">
            <div className="space-y-4">
              {CAPABILITIES.map(({ icon: Icon, text }, i) => (
                <div key={i} className="flex items-center gap-4 p-4 border border-white/8 rounded-xl bg-[#0d0b07] hover:border-[#c9a96e]/25 transition-colors">
                  <div className="w-9 h-9 rounded-lg border border-[#c9a96e]/25 bg-[#c9a96e]/8 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#c9a96e]" />
                  </div>
                  <span className="text-sm text-[#f0ead8]/70" style={inter}>{text}</span>
                </div>
              ))}
            </div>

            {/* Differentiator callout */}
            <div className="border border-[#c9a96e]/20 rounded-xl p-5 bg-[#c9a96e]/5">
              <p className="text-sm font-medium text-[#f0ead8] mb-2">Max vs. generic AI tools</p>
              <p className="text-sm text-[#f0ead8]/50 leading-relaxed" style={{ ...inter, fontWeight: 300 }}>
                ChatGPT doesn't know who's working Saturday or what your food cost was last Tuesday. Max does — because it's connected to your actual operation, not the internet.
              </p>
            </div>

            {/* CTA */}
            <Link to="/ai-assistant">
              <button className="group w-full inline-flex items-center justify-center gap-3 border border-[#c9a96e]/40 text-[#c9a96e] px-8 py-4 text-xs tracking-[0.25em] uppercase hover:bg-[#c9a96e] hover:text-[#0a0a0a] transition-all" style={inter}>
                Try Max for Free
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}