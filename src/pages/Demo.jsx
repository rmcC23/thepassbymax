import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import {
  Play, RotateCcw, Sparkles, ChevronRight, CheckCircle2,
  Users, Calendar, BookOpen, BarChart2, ClipboardList, Bot,
  Loader2, Shield, FileText, Coffee, Pizza, BarChart,
  AlertTriangle, Smartphone, Package, Truck
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import DemoSeeder from "../components/demo/DemoSeeder";
import DemoWalkthrough from "../components/demo/DemoWalkthrough";
import MaxWowMoment from "../components/demo/MaxWowMoment";

const FEATURES = [
  { icon: Users,       label: "Team Management",     desc: "22 employees — kitchen, FOH, delivery, management", link: "/team",                    color: "text-blue-400",   badge: "22 employees" },
  { icon: Calendar,    label: "Weekly Schedule",      desc: "55+ shifts across 7 days with labor cost tracking", link: "/scheduling",              color: "text-emerald-400",badge: "55 shifts" },
  { icon: BarChart2,   label: "Sales Analytics",      desc: "30 days of real pizza shop revenue with trends",    link: "/daily-sales",             color: "text-amber-400",  badge: "30 days data" },
  { icon: Package,     label: "Inventory",            desc: "20 ingredients with par levels and low-stock alerts", link: "/inventory",             color: "text-cyan-400",   badge: "20 items" },
  { icon: BookOpen,    label: "SOP Library",          desc: "Opening, closing, delivery, food safety SOPs",      link: "/sops",                    color: "text-violet-400", badge: "6 SOPs" },
  { icon: FileText,    label: "Training Center",      desc: "Pizza, POS, delivery, food safety — full library",  link: "/training-center",        color: "text-pink-400",   badge: "6 lessons" },
  { icon: ClipboardList,label: "Daily Checklists",    desc: "Opening, closing, line check, driver pre-shift",    link: "/daily-checklists",       color: "text-teal-400",   badge: "4 checklists" },
  { icon: Coffee,      label: "Manager Logbook",      desc: "Real entries: equipment issue, overtime flag, sales", link: "/manager-logbook",      color: "text-orange-400", badge: "6 entries" },
  { icon: BarChart,    label: "Labor Dashboard",      desc: "Live labor % vs target, overtime alerts by name",   link: "/labor-dashboard",        color: "text-rose-400",   badge: "Live data" },
  { icon: Bot,         label: "Max AI Assistant",     desc: "Ask anything — Max knows your whole restaurant",    link: "/ai-assistant",           color: "text-primary",    badge: "Try it" },
];

const WHAT_IS_INCLUDED = [
  "22 demo employees across 5 departments",
  "55+ shifts covering a full week",
  "30 days of real pizza shop sales data",
  "20 inventory items with par levels",
  "6 SOPs with full written content",
  "6 training lessons (new hire to delivery)",
  "4 daily checklist templates",
  "6 manager logbook entries with urgency flags",
  "Waste logs and food cost data",
  "Announcements including employee of the month",
];

const RESET_ENTITIES = [
  "Employee", "ScheduleShift", "DailySales", "LaborTarget",
  "SOP", "TrainingLesson", "ChecklistTemplate",
  "ManagerLog", "WasteLog", "Announcement", "Ingredient",
];

export default function Demo() {
  const [seeded, setSeeded] = useState(!!localStorage.getItem("demo_seeded"));
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [showWow, setShowWow] = useState(false);
  const [resetting, setResetting] = useState(false);
  const seededAt = localStorage.getItem("demo_seeded_at");

  async function handleReset() {
    if (!confirm("This will delete all demo data. Continue?")) return;
    setResetting(true);
    try {
      for (const entity of RESET_ENTITIES) {
        const records = await base44.entities[entity].list("-created_date", 200);
        for (const r of records) {
          await base44.entities[entity].delete(r.id);
        }
      }
      localStorage.removeItem("demo_seeded");
      localStorage.removeItem("demo_seeded_at");
      setSeeded(false);
      toast.success("Demo cleared. Ready to re-seed.");
    } catch (e) {
      toast.error("Reset failed: " + e.message);
    }
    setResetting(false);
  }

  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>

      {showWow && <MaxWowMoment onDismiss={() => setShowWow(false)} />}

      {/* Hero */}
      <div className="relative overflow-hidden px-5 md:px-12 py-14 md:py-20 max-w-5xl mx-auto">
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 70% 0%, rgba(0,229,255,0.05), transparent 60%)" }} />

        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.2)" }}>
            <Pizza className="w-4 h-4" style={{ color: "#00E5FF" }} />
          </div>
          <Badge className="text-xs px-3" style={{ background: "rgba(0,229,255,0.1)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.2)" }}>
            Interactive Demo — Joe's Pizza
          </Badge>
        </div>

        <h1 className="text-4xl md:text-6xl font-bold mb-3 leading-tight" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>
          See MAX OS in Action
        </h1>
        <p className="text-lg max-w-xl mb-2 leading-relaxed" style={{ color: "rgba(148,185,230,0.6)", fontFamily: "Inter" }}>
          Explore a fully loaded restaurant — 22 staff, 30 days of sales, live schedules, SOPs, inventory, and AI. No setup. No credit card.
        </p>
        <p className="text-sm mb-8" style={{ color: "rgba(148,185,230,0.4)" }}>Based on a real neighborhood pizza shop operating for 6+ years.</p>

        <div className="flex flex-wrap gap-3">
          {!seeded ? (
            <DemoSeeder onSeeded={() => { setSeeded(true); setShowWalkthrough(true); }} />
          ) : (
            <>
              <Button className="gap-2 h-11 px-6" onClick={() => setShowWalkthrough(true)}>
                <Play className="w-4 h-4" /> Guided Tour
              </Button>
              <Button
                variant="outline"
                className="gap-2 h-11 border-primary/30 text-primary hover:bg-primary/10"
                onClick={() => setShowWow(true)}
              >
                <Sparkles className="w-4 h-4" /> Experience the Wow Moment
              </Button>
              <Button variant="outline" className="gap-2 h-11" onClick={handleReset} disabled={resetting}>
                {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                Reset Demo
              </Button>
            </>
          )}
          <Link to="/">
            <Button variant="ghost" className="gap-2 h-11">Dashboard <ChevronRight className="w-4 h-4" /></Button>
          </Link>
        </div>

        {seeded && seededAt && (
          <p className="mt-4 text-xs" style={{ color: "rgba(148,185,230,0.35)" }}>
            Demo loaded {new Date(seededAt).toLocaleDateString()} — explore freely or reset to start fresh.
          </p>
        )}
      </div>

      <div className="px-5 md:px-12 pb-16 max-w-5xl mx-auto space-y-14">

        {/* The Wow Moment callout */}
        <div className="rounded-2xl p-6 md:p-8" style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.06), rgba(56,189,248,0.04))", border: "1px solid rgba(0,229,255,0.15)" }}>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.2)" }}>
              <Sparkles className="w-5 h-5" style={{ color: "#00E5FF" }} />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#00E5FF", fontFamily: "Inter" }}>The Wow Moment</p>
              <h2 className="text-xl font-bold mb-2" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>When Joe walks in, Max is already watching</h2>
              <div className="rounded-xl p-4 mb-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(0,229,255,0.1)" }}>
                <p className="text-sm italic leading-relaxed" style={{ color: "#00E5FF", fontFamily: "Inter" }}>
                  "Good morning, Joe. Labor is running 2.3% under budget. Sales are projected at $4,812 today. Two employees are approaching overtime — Ryan and Anthony."
                </p>
              </div>
              <p className="text-sm" style={{ color: "rgba(148,185,230,0.5)", fontFamily: "Inter" }}>
                That single moment sells the platform better than 50 feature lists. Click to experience it.
              </p>
            </div>
          </div>
          {seeded && (
            <button
              onClick={() => setShowWow(true)}
              className="mt-4 flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl transition-all hover:opacity-80"
              style={{ background: "rgba(0,229,255,0.12)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.25)" }}
            >
              <Sparkles className="w-4 h-4" /> Experience the Wow Moment
            </button>
          )}
        </div>

        {/* Restaurant snapshot */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>The Restaurant</p>
          <h2 className="text-xl font-bold mb-1" style={{ color: "#E2F0FF" }}>Joe's Pizza</h2>
          <p className="text-sm mb-5" style={{ color: "rgba(148,185,230,0.5)" }}>A 22-person neighborhood pizza shop — dine-in, carry-out, and delivery. Operating since 2018.</p>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { emoji: "🍕", label: "Neighborhood Pizza", value: "Dine-in + carry-out + delivery" },
              { emoji: "👥", label: "22 Team Members",    value: "Kitchen, FOH, delivery, management" },
              { emoji: "💰", label: "~$28k / week",       value: "Friday & Saturday peak volume" },
            ].map(item => (
              <div key={item.label} className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                <div className="text-3xl mb-3">{item.emoji}</div>
                <p className="font-semibold text-sm" style={{ color: "#E2F0FF" }}>{item.label}</p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.5)" }}>{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Explore Features */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>Explore</p>
          <h2 className="text-xl font-bold mb-1" style={{ color: "#E2F0FF" }}>Every Feature — Pre-Filled</h2>
          <p className="text-sm mb-5" style={{ color: "rgba(148,185,230,0.5)" }}>Click any module to explore with real Joe's Pizza data.</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {FEATURES.map(f => (
              <Link key={f.label} to={f.link}>
                <div className="rounded-xl p-4 h-full relative transition-all hover:scale-[1.02]"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                  <div className="flex items-start justify-between mb-3">
                    <f.icon className={`w-5 h-5 ${f.color}`} />
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: "rgba(56,189,248,0.08)", color: "rgba(148,185,230,0.6)", border: "1px solid rgba(56,189,248,0.1)", fontFamily: "Inter" }}>
                      {f.badge}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm mb-1" style={{ color: "#E2F0FF" }}>{f.label}</h3>
                  <p className="text-xs leading-snug" style={{ color: "rgba(148,185,230,0.5)" }}>{f.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* What's included */}
        <div className="rounded-2xl p-6 md:p-8" style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(56,189,248,0.1)" }}>
          <h2 className="text-lg font-bold mb-4" style={{ color: "#E2F0FF" }}>What's included in the demo</h2>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {WHAT_IS_INCLUDED.map(item => (
              <div key={item} className="flex items-center gap-2.5 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "#4ADE80" }} />
                <span style={{ color: "rgba(148,185,230,0.8)" }}>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sandbox note */}
        <div className="flex items-start gap-4 rounded-2xl p-5" style={{ background: "rgba(74,222,128,0.04)", border: "1px solid rgba(74,222,128,0.15)" }}>
          <Shield className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#4ADE80" }} />
          <div>
            <h3 className="font-semibold text-sm mb-1" style={{ color: "#E2F0FF" }}>Safe Sandbox</h3>
            <p className="text-sm" style={{ color: "rgba(148,185,230,0.5)" }}>All demo data belongs to your account. Explore freely — nothing is permanent. Use Reset Demo to wipe everything and start fresh.</p>
          </div>
        </div>

        {/* CTA bottom */}
        {!seeded && (
          <div className="text-center py-6" style={{ borderTop: "1px solid rgba(56,189,248,0.08)" }}>
            <h3 className="text-2xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Ready to see it?</h3>
            <p className="text-sm mb-6" style={{ color: "rgba(148,185,230,0.5)" }}>Load Joe's Pizza demo in about 10 seconds.</p>
            <DemoSeeder onSeeded={() => { setSeeded(true); setShowWalkthrough(true); }} />
          </div>
        )}
      </div>

      {showWalkthrough && <DemoWalkthrough onClose={() => setShowWalkthrough(false)} />}
    </div>
  );
}