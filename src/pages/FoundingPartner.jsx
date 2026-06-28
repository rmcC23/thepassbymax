import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Star, Sparkles, Users, ArrowRight, Lock, Construction, Coffee, Pizza, IceCream, ChevronRight, Mail } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";

const SPOTS_REMAINING = 18; // out of 25
const DEADLINE = "December 31, 2026";

const BETA_PLANS = [
  {
    name: "Beta Starter",
    price: "Free",
    afterBeta: "$75/mo",
    discount: "25% off for life",
    color: "#4ADE80",
    bg: "rgba(74,222,128,0.06)",
    border: "rgba(74,222,128,0.2)",
    limits: "Up to 15 employees · 1 location",
    features: [
      "Scheduling & time clock",
      "Daily checklists",
      "SOPs & training library",
      "Manager logbook",
      "Max AI assistant",
      "Mobile app access",
    ],
  },
  {
    name: "Beta Professional",
    price: "Free",
    afterBeta: "$189/mo",
    discount: "25% off for life",
    color: "#00E5FF",
    bg: "rgba(0,229,255,0.06)",
    border: "rgba(0,229,255,0.2)",
    badge: "Most Popular",
    limits: "Unlimited employees · 1 location",
    features: [
      "Everything in Beta Starter",
      "Labor analytics dashboard",
      "Food cost & inventory tracking",
      "Performance reviews",
      "Payroll prep reports",
      "Max Executive Briefing (AI)",
      "Priority support",
    ],
  },
  {
    name: "Beta Growth Suite",
    price: "Free",
    afterBeta: "$299/location/mo",
    discount: "25% off for life",
    color: "#A78BFA",
    bg: "rgba(167,139,250,0.06)",
    border: "rgba(167,139,250,0.2)",
    limits: "Unlimited employees · Up to 3 locations",
    features: [
      "Everything in Beta Professional",
      "Multi-location dashboard",
      "Cross-location scheduling",
      "Consolidated labor reports",
      "FranchiseOS-lite analytics",
    ],
  },
  {
    name: "FranchiseOS",
    price: "Invite Only",
    afterBeta: "Custom",
    discount: "Contact us",
    color: "rgba(148,185,230,0.4)",
    bg: "rgba(255,255,255,0.02)",
    border: "rgba(56,189,248,0.1)",
    locked: true,
    limits: "Not public during beta",
    features: [
      "Available after beta validation",
      "For 4+ location operators",
      "Corporate & franchise groups",
      "Contact us for early access",
    ],
  },
];

const IDEAL_BUSINESSES = [
  { emoji: "🍦", label: "Ice cream shop" },
  { emoji: "🍕", label: "Pizza shop" },
  { emoji: "🥞", label: "Small diner" },
  { emoji: "☕", label: "Café" },
  { emoji: "🍽️", label: "Catering company" },
  { emoji: "💒", label: "Small wedding venue" },
  { emoji: "🥗", label: "Fast casual" },
  { emoji: "🍺", label: "Bar & grill" },
];

const WHAT_YOU_GET = [
  "Full access to your package — no feature limits",
  "Founding Partner pricing locked in forever",
  "Direct access to the MAX OS team",
  "Priority support (same-day response)",
  "Ability to influence the product roadmap",
  "First access to every new feature",
];

const WHAT_WE_GET = [
  "Monthly feedback calls (30 min)",
  "Bug reports and honest reviews",
  "A testimonial (if you're happy)",
  "Permission to use your logo / case study",
  "Screenshots or videos of real usage",
];

export default function FoundingPartner() {
  const [applying, setApplying] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [biz, setBiz] = useState("");
  const [plan, setPlan] = useState("Beta Professional");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleApply(e) {
    e.preventDefault();
    if (!name || !email || !biz) return;
    setLoading(true);
    try {
      await base44.entities.SupportTicket.create({
        subject: `Founding Partner Application — ${plan}`,
        category: "general",
        description: `Name: ${name}\nEmail: ${email}\nBusiness: ${biz}\nPlan requested: ${plan}`,
        status: "open",
        priority: "high",
        user_email: email,
        user_name: name,
      });
      setSubmitted(true);
    } catch {
      toast.error("Could not submit. Please email us at hello@maxos.app");
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>

      {/* Hero */}
      <div className="relative overflow-hidden px-5 md:px-12 py-16 md:py-24 max-w-5xl mx-auto text-center">
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(250,204,21,0.07), transparent 60%)" }} />

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest"
          style={{ background: "rgba(250,204,21,0.1)", border: "1px solid rgba(250,204,21,0.25)", color: "rgba(250,204,21,0.9)" }}>
          <Construction className="w-3 h-3" />
          MAX OS Beta Program
        </div>

        <h1 className="text-4xl md:text-6xl font-bold mb-4 leading-tight" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>
          Founding Partner Program
        </h1>
        <p className="text-lg md:text-xl max-w-2xl mx-auto mb-3 leading-relaxed" style={{ color: "rgba(148,185,230,0.65)" }}>
          We're opening the platform to a limited number of restaurants — <strong style={{ color: "#E2F0FF" }}>completely free through beta</strong> — in exchange for real feedback that shapes the product.
        </p>

        {/* Urgency */}
        <div className="inline-flex items-center gap-3 rounded-2xl px-5 py-3 mb-8"
          style={{ background: "rgba(250,204,21,0.07)", border: "1px solid rgba(250,204,21,0.2)" }}>
          <div className="text-center">
            <p className="text-2xl font-bold" style={{ color: "rgba(250,204,21,0.9)" }}>{SPOTS_REMAINING}</p>
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>spots left</p>
          </div>
          <div className="w-px h-8" style={{ background: "rgba(250,204,21,0.2)" }} />
          <div className="text-left">
            <p className="text-sm font-semibold" style={{ color: "rgba(250,204,21,0.9)" }}>First 25 locations free during beta</p>
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.45)" }}>Free through {DEADLINE}</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={() => setApplying(true)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all hover:scale-105"
            style={{ background: "rgba(250,204,21,0.15)", color: "rgba(250,204,21,0.9)", border: "1px solid rgba(250,204,21,0.3)" }}>
            <Star className="w-4 h-4" /> Apply for Founding Partner Access
          </button>
          <Link to="/pricing">
            <button className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all hover:opacity-70"
              style={{ background: "rgba(255,255,255,0.04)", color: "rgba(148,185,230,0.7)", border: "1px solid rgba(56,189,248,0.1)" }}>
              View Paid Plans <ChevronRight className="w-4 h-4" />
            </button>
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-5 md:px-12 pb-20 space-y-20">

        {/* Beta Plans */}
        <div>
          <div className="text-center mb-8">
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "rgba(148,185,230,0.4)" }}>Beta Plans</p>
            <h2 className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>Free Through December 31, 2026</h2>
            <p className="text-sm mt-2" style={{ color: "rgba(148,185,230,0.5)" }}>After launch, Founding Partners keep 25% off their plan — forever.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {BETA_PLANS.map(p => (
              <div key={p.name} className={`relative flex flex-col rounded-2xl p-5 ${p.locked ? "opacity-60" : ""}`}
                style={{ background: p.bg, border: `1px solid ${p.border}` }}>
                {p.badge && (
                  <div className="absolute -top-2.5 left-4">
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1"
                      style={{ background: p.color, color: "#050B1E" }}>
                      <Star className="w-2.5 h-2.5" /> {p.badge}
                    </span>
                  </div>
                )}
                {p.locked && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <Lock className="w-3 h-3" style={{ color: "rgba(148,185,230,0.4)" }} />
                    <span className="text-xs" style={{ color: "rgba(148,185,230,0.4)" }}>Not public during beta</span>
                  </div>
                )}
                <h3 className="text-sm font-bold mb-1" style={{ color: "#E2F0FF" }}>{p.name}</h3>
                <p className="text-3xl font-bold mb-0.5" style={{ color: p.color }}>{p.price}</p>
                <p className="text-xs mb-1" style={{ color: "rgba(148,185,230,0.4)" }}>After launch: {p.afterBeta}</p>
                <p className="text-xs mb-3" style={{ color: p.color, opacity: 0.8 }}>{p.discount}</p>
                <p className="text-xs mb-3 pb-3" style={{ color: "rgba(148,185,230,0.5)", borderBottom: `1px solid ${p.border}` }}>{p.limits}</p>
                <ul className="space-y-1.5 flex-1 mb-4">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs" style={{ color: "rgba(148,185,230,0.65)" }}>
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: p.locked ? "rgba(148,185,230,0.3)" : p.color }} />
                      {f}
                    </li>
                  ))}
                </ul>
                {!p.locked && (
                  <button onClick={() => { setPlan(p.name); setApplying(true); }}
                    className="w-full py-2 rounded-xl text-xs font-semibold transition-all hover:opacity-80"
                    style={{ background: `${p.color}15`, color: p.color, border: `1px solid ${p.color}30` }}>
                    Apply for This Plan
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Exchange */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl p-6" style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.15)" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#4ADE80" }}>What You Get</p>
            <ul className="space-y-3">
              {WHAT_YOU_GET.map(item => (
                <li key={item} className="flex items-start gap-2.5 text-sm" style={{ color: "rgba(148,185,230,0.75)" }}>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl p-6" style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.12)" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#00E5FF" }}>What We Ask In Return</p>
            <ul className="space-y-3">
              {WHAT_WE_GET.map(item => (
                <li key={item} className="flex items-start gap-2.5 text-sm" style={{ color: "rgba(148,185,230,0.75)" }}>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#00E5FF" }} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Ideal businesses */}
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "rgba(148,185,230,0.4)" }}>Ideal Founding Partners</p>
          <h2 className="text-2xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Who We're Recruiting First</h2>
          <p className="text-sm mb-8 max-w-xl mx-auto" style={{ color: "rgba(148,185,230,0.5)" }}>
            We're targeting forgiving, communicative small operators — not large chains. The goal is learning, not scale.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {IDEAL_BUSINESSES.map(b => (
              <div key={b.label} className="rounded-2xl p-4 text-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.08)" }}>
                <p className="text-3xl mb-2">{b.emoji}</p>
                <p className="text-sm font-medium" style={{ color: "rgba(148,185,230,0.8)" }}>{b.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 inline-flex items-center gap-2 text-xs px-4 py-2 rounded-xl" style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)", color: "rgba(239,68,68,0.7)" }}>
            <span>Not a fit during beta:</span>
            <span>Franchises · Large chains · 100+ employee operations · Enterprise-support needs</span>
          </div>
        </div>

        {/* Founding Member Pricing Lock */}
        <div className="rounded-2xl p-6 md:p-8 text-center" style={{ background: "linear-gradient(135deg, rgba(250,204,21,0.06), rgba(251,146,60,0.04))", border: "1px solid rgba(250,204,21,0.15)" }}>
          <Star className="w-6 h-6 mx-auto mb-3" style={{ color: "rgba(250,204,21,0.8)" }} />
          <h2 className="text-xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Founding Member Pricing Lock</h2>
          <p className="text-sm max-w-xl mx-auto mb-6" style={{ color: "rgba(148,185,230,0.6)" }}>
            After beta ends, MAX OS launches at full price. Founding Partners lock in <strong style={{ color: "rgba(250,204,21,0.9)" }}>25% off for life</strong> — as long as your subscription stays active.
          </p>
          <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
            {[
              { name: "Starter", full: "$75/mo", yours: "$56/mo" },
              { name: "Professional", full: "$189/mo", yours: "$142/mo" },
              { name: "Growth Suite", full: "$299/location", yours: "$224/location" },
            ].map(tier => (
              <div key={tier.name} className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(250,204,21,0.1)" }}>
                <p className="text-xs font-semibold mb-2" style={{ color: "#E2F0FF" }}>{tier.name}</p>
                <p className="text-xs line-through mb-0.5" style={{ color: "rgba(148,185,230,0.35)" }}>{tier.full}</p>
                <p className="text-lg font-bold" style={{ color: "rgba(250,204,21,0.9)" }}>{tier.yours}</p>
                <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>your rate, forever</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-3" style={{ color: "#E2F0FF" }}>Ready to be a Founding Partner?</h2>
          <p className="text-sm mb-6" style={{ color: "rgba(148,185,230,0.5)" }}>{SPOTS_REMAINING} spots remaining. Free through {DEADLINE}.</p>
          <button onClick={() => setApplying(true)}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-sm font-bold transition-all hover:scale-105"
            style={{ background: "rgba(250,204,21,0.15)", color: "rgba(250,204,21,0.9)", border: "1px solid rgba(250,204,21,0.3)" }}>
            <Star className="w-4 h-4" /> Apply Now — It's Free
          </button>
          <p className="mt-3 text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>
            Questions? Email <a href="mailto:hello@maxos.app" style={{ color: "#00E5FF" }}>hello@maxos.app</a>
          </p>
        </div>
      </div>

      {/* Application Modal */}
      {applying && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(5,11,30,0.85)", backdropFilter: "blur(12px)" }}
          onClick={e => { if (e.target === e.currentTarget) setApplying(false); }}>
          <div className="w-full max-w-md rounded-2xl p-6"
            style={{ background: "rgba(8,21,47,0.98)", border: "1px solid rgba(250,204,21,0.2)", boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>

            {submitted ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-10 h-10 mx-auto" style={{ color: "#4ADE80" }} />
                <h3 className="text-lg font-bold" style={{ color: "#E2F0FF" }}>Application Received!</h3>
                <p className="text-sm" style={{ color: "rgba(148,185,230,0.6)" }}>We'll review it and email you within 2 business days. Welcome to the founding partner family.</p>
                <button onClick={() => { setApplying(false); setSubmitted(false); }}
                  className="text-sm px-4 py-2 rounded-xl transition-all hover:opacity-70"
                  style={{ background: "rgba(74,222,128,0.1)", color: "#4ADE80", border: "1px solid rgba(74,222,128,0.2)" }}>
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-4">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-base font-bold" style={{ color: "#E2F0FF" }}>Founding Partner Application</h3>
                  <button type="button" onClick={() => setApplying(false)} style={{ color: "rgba(148,185,230,0.4)" }}>
                    <span className="text-lg leading-none">×</span>
                  </button>
                </div>
                <p className="text-xs" style={{ color: "rgba(148,185,230,0.45)" }}>We review every application. {SPOTS_REMAINING} spots remain.</p>

                {[
                  { label: "Your Name", value: name, set: setName, placeholder: "Joe Martino" },
                  { label: "Email Address", value: email, set: setEmail, placeholder: "joe@joespizza.com", type: "email" },
                  { label: "Business Name & Type", value: biz, set: setBiz, placeholder: "Joe's Pizza — neighborhood pizza shop" },
                ].map(field => (
                  <div key={field.label}>
                    <label className="text-xs font-semibold mb-1 block" style={{ color: "rgba(148,185,230,0.7)" }}>{field.label}</label>
                    <input
                      type={field.type || "text"}
                      required
                      value={field.value}
                      onChange={e => field.set(e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.15)", color: "#E2F0FF" }}
                    />
                  </div>
                ))}

                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "rgba(148,185,230,0.7)" }}>Plan</label>
                  <select value={plan} onChange={e => setPlan(e.target.value)}
                    className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.15)", color: "#E2F0FF" }}>
                    <option>Beta Starter</option>
                    <option>Beta Professional</option>
                    <option>Beta Growth Suite</option>
                  </select>
                </div>

                <button type="submit" disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-80 disabled:opacity-50"
                  style={{ background: "rgba(250,204,21,0.15)", color: "rgba(250,204,21,0.9)", border: "1px solid rgba(250,204,21,0.3)" }}>
                  {loading ? "Submitting..." : "Submit Application"}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}