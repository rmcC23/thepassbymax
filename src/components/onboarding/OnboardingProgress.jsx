import { CheckCircle2, Circle, AlertCircle } from "lucide-react";

// ── Setup Wizard steps (exported for SetupWizard + StepLocations + StepEmployees) ──
export const STEPS = [
  { id: "company",     label: "Your Restaurant",  emoji: "🏠", optional: false },
  { id: "locations",   label: "Locations",         emoji: "📍", optional: false },
  { id: "employees",   label: "Team Members",      emoji: "👥", optional: false },
  { id: "departments", label: "Departments",       emoji: "🗂️", optional: true },
  { id: "schedule",    label: "First Schedule",    emoji: "📅", optional: true },
  { id: "training",    label: "Training",          emoji: "🎓", optional: true },
  { id: "checklist",   label: "Checklists",        emoji: "✅", optional: true },
  { id: "invite",      label: "Invite Team",       emoji: "✉️",  optional: true },
  { id: "max",         label: "Meet Max",          emoji: "🤖", optional: false },
];

export function getScore(completedIds = [], skippedIds = []) {
  const required = STEPS.filter(s => !s.optional);
  const optional = STEPS.filter(s => s.optional);
  const reqDone = required.filter(s => completedIds.includes(s.id)).length;
  const optDone = optional.filter(s => completedIds.includes(s.id)).length;
  const base = required.length > 0 ? (reqDone / required.length) * 70 : 0;
  const bonus = optional.length > 0 ? (optDone / optional.length) * 30 : 0;
  return Math.round(base + bonus);
}

const CATEGORY_ORDER = ["Documents", "Policy", "Compliance", "Video", "Training", "SOP", "Quiz", "Orientation", "Equipment", "Other"];

export default function OnboardingProgress({ tasks = [] }) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === "Completed").length;
  const required = tasks.filter(t => t.is_required);
  const requiredDone = required.filter(t => t.status === "Completed").length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Group by category for breakdown
  const byCategory = CATEGORY_ORDER.reduce((acc, cat) => {
    const catTasks = tasks.filter(t => t.category === cat);
    if (catTasks.length > 0) acc[cat] = catTasks;
    return acc;
  }, {});

  const getColor = (p) => {
    if (p === 100) return "#4ade80";
    if (p >= 60) return "#facc15";
    return "#38bdf8";
  };

  const color = getColor(pct);

  return (
    <div className="rounded-2xl p-5 space-y-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.12)" }}>
      {/* Overall progress ring (simple bar) */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-widest mb-0.5">Overall Progress</p>
          <p className="text-3xl font-bold" style={{ color }}>{pct}%</p>
          <p className="text-xs text-muted-foreground mt-0.5">{completed} of {total} tasks complete</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground uppercase tracking-widest mb-0.5">Required</p>
          <p className="text-2xl font-bold text-foreground">{requiredDone}/{required.length}</p>
          {requiredDone < required.length && (
            <p className="text-[10px] text-destructive flex items-center gap-1 justify-end mt-0.5">
              <AlertCircle className="w-3 h-3" /> {required.length - requiredDone} outstanding
            </p>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>

      {/* Category breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {Object.entries(byCategory).map(([cat, catTasks]) => {
          const done = catTasks.filter(t => t.status === "Completed").length;
          const allDone = done === catTasks.length;
          return (
            <div key={cat} className={`rounded-xl px-3 py-2 flex items-center gap-2 ${allDone ? "bg-green-500/8 border border-green-500/15" : "bg-muted/20 border border-border"}`}>
              {allDone
                ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400 shrink-0" />
                : <Circle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
              <div className="min-w-0">
                <p className="text-[11px] font-medium truncate text-foreground">{cat}</p>
                <p className="text-[10px] text-muted-foreground">{done}/{catTasks.length}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}