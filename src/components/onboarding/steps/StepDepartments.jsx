import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, CheckCircle2, Trash2 } from "lucide-react";
import StepShell from "../StepShell";
import { STEPS } from "../OnboardingProgress";

const SUGGESTIONS = ["Front of House","Back of House","Bar","Host","Expo","Management","Catering","Delivery"];

export default function StepDepartments({ onComplete, onSkip }) {
  const step = STEPS.find(s => s.id === "departments");
  const qc = useQueryClient();
  const [newName, setNewName] = useState("");

  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: () => base44.entities.Department.list(),
  });

  const create = useMutation({
    mutationFn: (name) => base44.entities.Department.create({ name }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["departments"] }); setNewName(""); },
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.Department.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["departments"] }),
  });

  const existing = departments.map(d => d.name);
  const suggestions = SUGGESTIONS.filter(s => !existing.includes(s));

  return (
    <StepShell
      step={step}
      title="Set up departments"
      subtitle="Departments help you organize schedules, checklists, and SOPs by team."
      maxTip="FOH and BOH are the most common. You can always add more later."
      onNext={() => onComplete(departments)}
      onSkip={onSkip}
      nextLabel={departments.length > 0 ? "Continue" : "Skip this step"}
    >
      <div className="space-y-4">
        {/* Quick add suggestions */}
        {suggestions.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Quick Add</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map(s => (
                <button key={s} onClick={() => create.mutate(s)}
                  className="text-xs px-3 py-1.5 rounded-full border border-border hover:border-primary hover:bg-primary/10 hover:text-primary transition-all">
                  + {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Created departments */}
        {departments.length > 0 && (
          <div className="space-y-2">
            {departments.map(d => (
              <div key={d.id} className="flex items-center gap-3 bg-card border border-emerald-500/20 rounded-xl px-4 py-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="flex-1 text-sm font-medium">{d.name}</span>
                <Button variant="ghost" size="icon" className="w-6 h-6 text-muted-foreground hover:text-destructive"
                  onClick={() => remove.mutate(d.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Custom input */}
        <div className="flex gap-2">
          <Input placeholder="Custom department name…" value={newName} onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && newName.trim()) create.mutate(newName.trim()); }} />
          <Button size="sm" disabled={!newName.trim() || create.isPending}
            onClick={() => create.mutate(newName.trim())}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </StepShell>
  );
}