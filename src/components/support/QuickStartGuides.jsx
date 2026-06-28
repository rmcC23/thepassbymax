import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ChevronRight, ChevronLeft, X } from "lucide-react";

const GUIDES = [
  {
    id: "first-week",
    emoji: "🚀",
    title: "First Week Setup",
    desc: "Get your restaurant fully operational in 7 days",
    duration: "~20 min",
    steps: [
      { title: "Add your venue", body: "Go to Settings > Venue and fill in your restaurant name, address, and timezone. This appears on all reports and exports." },
      { title: "Create departments", body: "Go to Setup Wizard > Departments. Add your departments: Kitchen, Front of House, Bar, Management. These are used to filter employees, checklists, and SOPs." },
      { title: "Invite your team", body: "Go to Team > Invite Team Member. Send invites to your managers first — they'll help you with the rest. Employees can be added in bulk via CSV upload." },
      { title: "Build your first schedule", body: "Go to Scheduling. Click an empty cell to add shifts. Set your labor target under Scheduling Settings (gear icon). Aim for 28–32% of projected revenue." },
      { title: "Publish one SOP", body: "Go to SOPs > New SOP. Write your most critical procedure (e.g., Opening or Closing). Mark it active and assign it to the relevant team members." },
      { title: "Set up opening checklist", body: "Go to Daily Checklists > Templates > New Template. Create your opening checklist with tasks. Set the due time and assigned role. It will auto-generate each morning." },
      { title: "Connect your POS (optional)", body: "Go to Integrations and connect your POS for automatic daily sales import. If not available, enter sales manually under Daily Sales each day." },
    ],
  },
  {
    id: "managers",
    emoji: "📋",
    title: "Manager Daily Workflow",
    desc: "Your daily routine as a manager in The Pass",
    duration: "~5 min read",
    steps: [
      { title: "Morning: Check the dashboard", body: "The Home dashboard shows today's schedule, any open notifications, pending checklists, and yesterday's sales summary at a glance." },
      { title: "Review checklist completion", body: "Go to Daily Checklists to see which templates are open for today and their completion status. Follow up with assigned staff if overdue." },
      { title: "Approve any pending requests", body: "Check Notifications for pending shift swap or time-off requests. Approve or deny from Shift Swaps in the sidebar." },
      { title: "During shift: Log entries", body: "Use Manager Logbook to document shift notes, incidents, or equipment issues as they happen. Flag anything that needs follow-up." },
      { title: "End of shift: Sales entry", body: "Go to Daily Sales and enter the day's totals. The system calculates labor % against revenue automatically." },
      { title: "Handoff notes", body: "Add a closing log entry in Manager Logbook with handoff notes for the next manager. They'll see it when they log in." },
    ],
  },
  {
    id: "training",
    emoji: "🎓",
    title: "Training New Staff",
    desc: "Onboard new hires through The Pass",
    duration: "~10 min",
    steps: [
      { title: "Invite the new hire", body: "Go to Team > Invite Team Member. Set their role as Employee. They'll receive an email with login instructions." },
      { title: "Assign orientation training", body: "Go to Training Center and find the orientation lesson. Click Assign and select the new employee. Set a due date." },
      { title: "Assign required SOPs", body: "Go to SOPs. Assign any SOPs marked as required for their department. If the SOP requires acknowledgement, they'll need to confirm reading it." },
      { title: "Track their progress", body: "Go to Training Center > Progress to see which lessons the employee has completed and their quiz scores." },
      { title: "30-day check-in", body: "After 30 days, go to Performance Reviews and create a 30-day review entry. Note any outstanding training and schedule a 1:1." },
    ],
  },
  {
    id: "food-cost",
    emoji: "💰",
    title: "Setting Up Food Cost Tracking",
    desc: "Get accurate COGS and cost alerts",
    duration: "~15 min",
    steps: [
      { title: "Add your ingredients", body: "Go to Inventory and add your ingredients with current purchase costs and units. Update prices after each delivery." },
      { title: "Build recipes", body: "Go to Recipes and create your menu items. Link ingredients with quantities. The system calculates theoretical food cost automatically." },
      { title: "Set cost targets", body: "In Recipes, set a target food cost % for each dish. The system alerts you when actual costs exceed targets." },
      { title: "Connect invoices", body: "Go to Invoice Reader and upload supplier invoices. The AI reads the invoice and updates ingredient costs automatically." },
      { title: "Track waste", body: "Go to Waste Log and record wasted items daily. This feeds into your actual vs. theoretical cost variance report." },
      { title: "Review the dashboard", body: "Go to Food Cost Dashboard to see your overall food cost %, cost alerts, and waste by category. Weekly and monthly views available." },
    ],
  },
];

export default function QuickStartGuides() {
  const [active, setActive] = useState(null);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState([]);

  const guide = active ? GUIDES.find(g => g.id === active) : null;
  const currentStep = guide?.steps[step];

  function open(id) { setActive(id); setStep(0); setDone([]); }
  function close() { setActive(null); setStep(0); setDone([]); }
  function markDone() {
    setDone(prev => [...prev, step]);
    if (step < guide.steps.length - 1) setStep(s => s + 1);
  }

  if (guide) {
    return (
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{guide.emoji}</span>
            <div>
              <h3 className="font-semibold text-sm text-foreground">{guide.title}</h3>
              <p className="text-xs text-muted-foreground">{guide.duration}</p>
            </div>
          </div>
          <button onClick={close} className="text-muted-foreground hover:text-foreground p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress */}
        <div className="px-5 py-3 border-b border-border">
          <div className="flex gap-1">
            {guide.steps.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={`h-1.5 flex-1 rounded-full transition-all ${i === step ? "bg-primary" : done.includes(i) ? "bg-emerald-500" : "bg-muted"}`}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">Step {step + 1} of {guide.steps.length}</p>
        </div>

        {/* Step content */}
        <div className="px-5 py-5">
          <div className="flex items-start gap-3 mb-3">
            {done.includes(step) ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <div className="w-5 h-5 rounded-full border-2 border-primary shrink-0 mt-0.5 flex items-center justify-center">
                <span className="text-[10px] font-bold text-primary">{step + 1}</span>
              </div>
            )}
            <div>
              <h4 className="font-semibold text-sm text-foreground mb-1">{currentStep.title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{currentStep.body}</p>
            </div>
          </div>
        </div>

        {/* Step navigation */}
        <div className="px-5 pb-5 flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" disabled={step === 0} onClick={() => setStep(s => s - 1)} className="gap-1">
            <ChevronLeft className="w-3.5 h-3.5" /> Back
          </Button>
          <div className="flex gap-2">
            {!done.includes(step) && (
              <Button size="sm" variant="outline" onClick={markDone} className="gap-1 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10">
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark Done
              </Button>
            )}
            {step < guide.steps.length - 1 ? (
              <Button size="sm" onClick={() => setStep(s => s + 1)} className="gap-1">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            ) : (
              <Button size="sm" onClick={close} className="gap-1 bg-emerald-600 hover:bg-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> Done
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {GUIDES.map(g => (
        <button
          key={g.id}
          onClick={() => open(g.id)}
          className="text-left bg-card border border-border rounded-2xl p-5 hover:border-primary/40 transition-all group"
        >
          <div className="text-3xl mb-3">{g.emoji}</div>
          <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors mb-1">{g.title}</h3>
          <p className="text-xs text-muted-foreground leading-snug mb-3">{g.desc}</p>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{g.steps.length} steps · {g.duration}</span>
            <ChevronRight className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </button>
      ))}
    </div>
  );
}