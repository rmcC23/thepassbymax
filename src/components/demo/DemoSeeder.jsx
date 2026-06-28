import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  DEMO_EMPLOYEES, DEMO_SCHEDULES, DEMO_DAILY_SALES, DEMO_LABOR_TARGET,
  DEMO_TRAINING, DEMO_WASTE_LOGS, DEMO_SOPS, DEMO_CHECKLISTS,
  DEMO_MANAGER_LOGS, DEMO_ANNOUNCEMENTS, DEMO_INGREDIENTS,
} from "./DemoData";

const STEPS_DEF = [
  { key: "employees",    label: "Creating 22 employees...",        entity: "Employee",          data: () => DEMO_EMPLOYEES },
  { key: "schedules",    label: "Building weekly schedules...",    entity: "ScheduleShift",     data: () => DEMO_SCHEDULES },
  { key: "sales",        label: "Loading 30 days of sales...",     entity: "DailySales",        data: () => DEMO_DAILY_SALES },
  { key: "inventory",    label: "Stocking the inventory...",       entity: "Ingredient",        data: () => DEMO_INGREDIENTS },
  { key: "labor",        label: "Setting labor targets...",        entity: "LaborTarget",       data: () => [DEMO_LABOR_TARGET], single: true },
  { key: "sops",         label: "Writing 6 SOPs...",               entity: "SOP",               data: () => DEMO_SOPS },
  { key: "training",     label: "Creating training library...",    entity: "TrainingLesson",    data: () => DEMO_TRAINING },
  { key: "checklists",   label: "Building checklists...",          entity: "ChecklistTemplate", data: () => DEMO_CHECKLISTS },
  { key: "logs",         label: "Adding manager log entries...",   entity: "ManagerLog",        data: () => DEMO_MANAGER_LOGS },
  { key: "waste",        label: "Adding waste logs...",            entity: "WasteLog",          data: () => DEMO_WASTE_LOGS },
  { key: "announcements",label: "Posting announcements...",        entity: "Announcement",      data: () => DEMO_ANNOUNCEMENTS },
];

export default function DemoSeeder({ onSeeded }) {
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [doneSteps, setDoneSteps] = useState([]);

  async function seedAll() {
    setLoading(true);
    setDoneSteps([]);
    try {
      for (let i = 0; i < STEPS_DEF.length; i++) {
        const step = STEPS_DEF[i];
        setCurrentStep(i);
        const records = step.data();
        if (step.single) {
          await base44.entities[step.entity].create(records[0]);
        } else {
          await base44.entities[step.entity].bulkCreate(records);
        }
        setDoneSteps(prev => [...prev, step.key]);
        await new Promise(r => setTimeout(r, 120));
      }
      localStorage.setItem("demo_seeded", "1");
      localStorage.setItem("demo_seeded_at", new Date().toISOString());
      toast.success("Joe's Pizza is loaded! Let's take the tour.");
      onSeeded();
    } catch (e) {
      toast.error("Seeding failed: " + e.message);
    }
    setLoading(false);
    setCurrentStep(-1);
  }

  if (!loading) {
    return (
      <Button className="gap-2 h-11 px-6" onClick={seedAll}>
        <Sparkles className="w-4 h-4" />
        Load Joe's Pizza Demo
      </Button>
    );
  }

  return (
    <div className="rounded-2xl p-6 w-full max-w-sm space-y-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.15)" }}>
      <div className="flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" style={{ color: "#00E5FF" }} />
        <span className="text-sm font-semibold" style={{ color: "#E2F0FF" }}>Building Joe's Pizza...</span>
      </div>
      <div className="space-y-1.5">
        {STEPS_DEF.map((step, i) => {
          const done = doneSteps.includes(step.key);
          const active = currentStep === i;
          return (
            <div key={step.key} className={`flex items-center gap-2.5 text-xs transition-all ${
              active ? "opacity-100" : done ? "opacity-70" : "opacity-25"
            }`} style={{ color: done ? "#4ADE80" : active ? "#00E5FF" : "rgba(148,185,230,0.8)" }}>
              {done ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: "#4ADE80" }} />
              ) : active ? (
                <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" style={{ color: "#00E5FF" }} />
              ) : (
                <div className="w-3.5 h-3.5 rounded-full border border-current shrink-0 opacity-30" />
              )}
              {step.label}
            </div>
          );
        })}
      </div>
    </div>
  );
}