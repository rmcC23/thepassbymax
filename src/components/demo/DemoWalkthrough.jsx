import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ChevronRight, ChevronLeft, X, CheckCircle2 } from "lucide-react";

const STEPS = [
  {
    title: "Welcome to The Ember Bistro!",
    subtitle: "Your restaurant OS is fully loaded.",
    icon: "🎉",
    body: "We've seeded 22 employees, a full week of shifts, 6 SOPs, 6 training lessons, daily checklists, manager logs, and sales analytics. This 3-minute tour shows you the highlights.",
    cta: null,
    tip: "You can exit anytime and relaunch the tour from the Demo page.",
    color: "from-primary/15 to-transparent",
  },
  {
    title: "22-Person Team",
    subtitle: "Departments, roles, and positions",
    icon: "👥",
    body: "The team spans Management, FOH, Kitchen, and Bar — with full-time and part-time staff. Each employee has a role, department, hourly rate, and contact info. Managers see active, on-leave, and inactive staff at a glance.",
    cta: "/team",
    ctaLabel: "View Team",
    tip: "Filter by department or use the search to find anyone instantly.",
    color: "from-blue-500/15 to-transparent",
    stat: { label: "Employees loaded", value: "22" },
  },
  {
    title: "Weekly Schedule",
    subtitle: "Labor-optimized shift grid",
    icon: "📅",
    body: "The scheduling grid shows every shift across the week with employee names, roles, and times. The live labor cost bar turns amber when you approach your 30% target — and red if you exceed it. Add or edit shifts with a single click.",
    cta: "/scheduling",
    ctaLabel: "Open Schedule",
    tip: "Click any empty cell in the grid to add a shift in seconds.",
    color: "from-emerald-500/15 to-transparent",
    stat: { label: "Shifts scheduled", value: "46" },
  },
  {
    title: "Labor Analytics",
    subtitle: "Real-time labor cost insights",
    icon: "📊",
    body: "The Labor Analytics Dashboard aggregates labor %, sales per labor hour, shift coverage, and week-over-week trends. Max AI surfaces alerts like overtime risk and department imbalances automatically.",
    cta: "/labor-analytics-dashboard",
    ctaLabel: "View Analytics",
    tip: "The Alerts panel shows AI-generated recommendations based on your data.",
    color: "from-amber-500/15 to-transparent",
    stat: { label: "Target labor %", value: "28%" },
  },
  {
    title: "SOP Library",
    subtitle: "6 pre-loaded standard procedures",
    icon: "📋",
    body: "Browse FOH Opening, Kitchen Closing, Allergen Handling, Bar Setup, Guest Complaint Resolution, and New Employee Onboarding. Each SOP has a category, version, department, and can require acknowledgement or a quiz.",
    cta: "/sops",
    ctaLabel: "Open SOPs",
    tip: "Use Max AI search in the SOP Library to find procedures by keyword.",
    color: "from-violet-500/15 to-transparent",
    stat: { label: "SOPs loaded", value: "6" },
  },
  {
    title: "Training Center",
    subtitle: "6 lessons with quizzes and progress tracking",
    icon: "🎓",
    body: "From orientation to POS training, the Max Training Center provides structured lessons. Managers see who has completed what, and Max can auto-generate quiz questions from any lesson content.",
    cta: "/training-center",
    ctaLabel: "Open Training",
    tip: "Max can quiz your team on any lesson — just click 'Generate Quiz'.",
    color: "from-pink-500/15 to-transparent",
    stat: { label: "Training lessons", value: "6" },
  },
  {
    title: "Daily Checklists",
    subtitle: "Opening, closing, line check, bar prep",
    icon: "✅",
    body: "Four fully-loaded checklist templates: FOH Opening, Kitchen Closing, Bar Pre-Service, and Kitchen Line Check. Each has ordered tasks with optional photo requirements, assigned roles, and due times.",
    cta: "/daily-checklists",
    ctaLabel: "View Checklists",
    tip: "Photo tasks require a snapshot before the item can be marked complete.",
    color: "from-cyan-500/15 to-transparent",
    stat: { label: "Checklist templates", value: "4" },
  },
  {
    title: "Manager Logbook",
    subtitle: "Shift notes, incidents, follow-ups",
    icon: "📓",
    body: "Every shift, managers log sales figures, staff highlights, equipment issues, and guest incidents. Logs are searchable, pinnable, and assignable for follow-up. The demo includes 4 recent entries across AM and PM shifts.",
    cta: "/manager-logbook",
    ctaLabel: "View Logbook",
    tip: "Flag any log entry for follow-up and assign it to a manager.",
    color: "from-orange-500/15 to-transparent",
    stat: { label: "Log entries", value: "4" },
  },
  {
    title: "Ask Max — Your AI Manager",
    subtitle: "Instant answers from your data",
    icon: "🤖",
    body: "Max knows your entire restaurant. Ask: \"Who's working Saturday?\", \"What's our allergen policy?\", \"Summarize this week's labor cost.\", or \"Generate a quiz on food safety.\" Max gives direct answers with links to the source.",
    cta: "/ai-assistant",
    ctaLabel: "Chat with Max",
    tip: "Try: 'What SOPs require a quiz?' or 'Who worked the most hours this week?'",
    color: "from-primary/15 to-transparent",
    stat: { label: "Data Max can access", value: "Everything" },
  },
  {
    title: "Explore at Your Own Pace",
    subtitle: "Every module is loaded and ready",
    icon: "🚀",
    body: "Dive into Inventory, Food Cost, Invoices, Vendor management, Banquets, Payroll, and more. Everything is pre-filled with realistic data. When you're done, return to the Demo page to reset and start fresh.",
    cta: "/",
    ctaLabel: "Go to Dashboard",
    tip: "Use 'Reset Demo Data' on the Demo page to clear everything and start over.",
    color: "from-card to-transparent",
  },
];

export default function DemoWalkthrough({ onClose }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const isFirst = step === 0;
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-card border border-border rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md shadow-2xl overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <div
            className="h-full bg-primary transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Header */}
        <div className={`relative px-5 pt-6 pb-5 bg-gradient-to-br ${current.color || "from-card"}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-4xl mb-2">{current.icon}</div>
              <h2 className="font-heading text-xl font-bold text-foreground leading-tight">{current.title}</h2>
              <p className="text-muted-foreground text-sm mt-0.5">{current.subtitle}</p>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 mt-1 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted/50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-3">
          <p className="text-sm text-foreground/90 leading-relaxed">{current.body}</p>

          {current.stat && (
            <div className="bg-muted/40 border border-border rounded-xl px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{current.stat.label}</span>
              <span className="font-bold text-primary text-sm">{current.stat.value}</span>
            </div>
          )}

          {current.tip && (
            <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/30 rounded-xl px-3 py-2.5">
              <span className="text-amber-400 shrink-0 mt-px">💡</span>
              <span>{current.tip}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 sm:pb-5 pb-6 flex items-center justify-between gap-3">
          {/* Dot nav */}
          <div className="flex gap-1 flex-wrap max-w-[140px]">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={`h-1.5 rounded-full transition-all ${i === step ? "bg-primary w-5" : i < step ? "bg-primary/40 w-1.5" : "bg-muted w-1.5"}`}
              />
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground hidden sm:block">{step + 1}/{STEPS.length}</span>
            {!isFirst && (
              <Button variant="outline" size="sm" onClick={() => setStep(s => s - 1)} className="gap-1 px-3">
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Back</span>
              </Button>
            )}
            {current.cta ? (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setStep(s => s + 1)} className="gap-1">
                  Skip
                </Button>
                <Link to={current.cta} onClick={onClose}>
                  <Button size="sm" className="gap-1">
                    {current.ctaLabel} <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            ) : isLast ? (
              <Button size="sm" onClick={onClose} className="gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Done
              </Button>
            ) : (
              <Button size="sm" onClick={() => setStep(s => s + 1)} className="gap-1">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}