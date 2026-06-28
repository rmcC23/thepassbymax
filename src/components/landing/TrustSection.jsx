import { Shield, Lock, RefreshCw, HeartHandshake, Clock, Headphones } from "lucide-react";

const inter = { fontFamily: "Inter, sans-serif" };

// ── SECTION: Trust & Risk Reversal ──
// Purpose: Remove buying anxiety before the final CTA
// Focus: Security, support, ease of setup, cancellation

const TRUST_ITEMS = [
  {
    icon: Shield,
    title: "Your data is safe",
    desc: "Enterprise-grade encryption. Your operational data, staff records, and financials are private and secure.",
  },
  {
    icon: Clock,
    title: "Up and running in minutes",
    desc: "No lengthy onboarding calls. Load your team, set up your schedule, and be operational the same day.",
  },
  {
    icon: RefreshCw,
    title: "Cancel any time",
    desc: "No long-term contracts. No cancellation fees. Month-to-month with full flexibility.",
  },
  {
    icon: HeartHandshake,
    title: "Built for restaurants",
    desc: "Every feature was designed with restaurant operators — not adapted from generic business software.",
  },
  {
    icon: Headphones,
    title: "Real support when you need it",
    desc: "Chat with Max for instant answers, or reach our team directly. We're here during your service hours.",
  },
  {
    icon: Lock,
    title: "Role-based access control",
    desc: "Owners see everything. Staff see only what they need. Granular permissions keep your data organized.",
  },
];

const FAQ = [
  {
    q: "How long does setup take?",
    a: "Most restaurants are operational within the same day. Add your team, load your schedule, and you're live. We have a step-by-step setup wizard that walks you through everything.",
  },
  {
    q: "Do my staff need to download an app?",
    a: "The Pass works in any browser — mobile or desktop. No app store required. Staff can clock in, view their schedule, and complete training from any device.",
  },
  {
    q: "Can I use it for multiple locations?",
    a: "Yes. The Pass supports multi-unit operators with location-specific schedules, SOPs, and reporting — plus a consolidated view across all locations.",
  },
  {
    q: "What if I already use other software?",
    a: "The Pass connects with your POS for sales imports, and Max can read invoices from any supplier. Most operators run it alongside their existing POS — it fills the gaps they don't cover.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes — start free with no credit card required. Explore the full platform with demo data loaded, or bring your own team data. No commitment until you're ready.",
  },
];

export default function TrustSection() {
  return (
    <section className="py-24 px-5 bg-[#0d0b07]">
      <div className="max-w-6xl mx-auto space-y-20">

        {/* Trust pillars */}
        <div>
          <div className="text-center mb-12">
            <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-4" style={inter}>Why Operators Trust Us</p>
            <h2 className="text-3xl sm:text-4xl font-light text-[#f0ead8] leading-tight">
              We built it for restaurants.<br />We stand behind it.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TRUST_ITEMS.map(({ icon: Icon, title, desc }, i) => (
              <div key={i} className="flex gap-4 p-5 border border-white/10 rounded-xl bg-[#080806]">
                <div className="w-9 h-9 rounded-lg border border-[#c9a96e]/20 bg-[#c9a96e]/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-[#c9a96e]" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-[#f0ead8] mb-1.5">{title}</h3>
                  <p className="text-sm text-[#f0ead8]/45 leading-relaxed" style={{ ...inter, fontWeight: 300 }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div>
          <div className="text-center mb-10">
            <p className="text-[10px] tracking-[0.35em] text-[#c9a96e] uppercase mb-4" style={inter}>Common Questions</p>
            <h2 className="text-2xl sm:text-3xl font-light text-[#f0ead8]">
              Questions? We've got answers.
            </h2>
          </div>

          <div className="max-w-3xl mx-auto space-y-4">
            {FAQ.map((item, i) => (
              <div key={i} className="border border-white/10 rounded-xl p-6 bg-[#080806]">
                <h3 className="text-base font-medium text-[#f0ead8] mb-3">{item.q}</h3>
                <p className="text-sm text-[#f0ead8]/50 leading-relaxed" style={{ ...inter, fontWeight: 300 }}>{item.a}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}