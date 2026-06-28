import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, CheckCircle2, BookOpen, Trash2 } from "lucide-react";
import StepShell from "../StepShell";
import { STEPS } from "../OnboardingProgress";

const STARTER_LESSONS = [
  { title: "Food Safety Basics", category: "Compliance", estimated_minutes: 15 },
  { title: "Opening Procedures", category: "Operations", estimated_minutes: 10 },
  { title: "Closing Procedures", category: "Operations", estimated_minutes: 10 },
  { title: "Customer Service Standards", category: "Service", estimated_minutes: 20 },
  { title: "POS System Overview", category: "Technology", estimated_minutes: 15 },
];

const CATEGORIES = ["Operations","Compliance","Service","Technology","Safety","Menu","HR","Other"];

export default function StepTraining({ onComplete, onSkip }) {
  const step = STEPS.find(s => s.id === "training");
  const qc = useQueryClient();
  const [form, setForm] = useState({ title: "", category: "Operations", description: "", estimated_minutes: 15 });
  const [adding, setAdding] = useState(false);

  const { data: lessons = [] } = useQuery({
    queryKey: ["training-lessons"],
    queryFn: () => base44.entities.TrainingLesson.list(),
  });

  const create = useMutation({
    mutationFn: (d) => base44.entities.TrainingLesson.create({ ...d, status: "active" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["training-lessons"] }); setAdding(false); setForm({ title: "", category: "Operations", description: "", estimated_minutes: 15 }); },
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.TrainingLesson.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["training-lessons"] }),
  });

  const addStarter = (lesson) => create.mutate(lesson);
  const existingTitles = lessons.map(l => l.title);
  const starters = STARTER_LESSONS.filter(s => !existingTitles.includes(s.title));

  return (
    <StepShell
      step={step}
      title="Create training lessons"
      subtitle="Add the lessons new hires need to complete before their first shift."
      maxTip="Start with Food Safety and Opening/Closing procedures — they cover 80% of compliance needs."
      onNext={() => onComplete(lessons)}
      onSkip={onSkip}
      nextLabel={lessons.length > 0 ? `Continue with ${lessons.length} lesson${lessons.length !== 1 ? "s" : ""}` : "Skip for now"}
    >
      <div className="space-y-4">
        {/* Starter templates */}
        {starters.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Starter Lessons</p>
            <div className="space-y-1.5">
              {starters.map(s => (
                <div key={s.title} className="flex items-center gap-3 px-3 py-2 rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 transition-all">
                  <BookOpen className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="flex-1 text-sm">{s.title}</span>
                  <span className="text-xs text-muted-foreground">{s.estimated_minutes}m</span>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => addStarter(s)}>
                    <Plus className="w-3 h-3 mr-1" />Add
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Created lessons */}
        {lessons.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Added Lessons</p>
            {lessons.map(l => (
              <div key={l.id} className="flex items-center gap-3 px-3 py-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="flex-1 text-sm font-medium">{l.title}</span>
                <span className="text-xs text-muted-foreground">{l.category}</span>
                <Button variant="ghost" size="icon" className="w-6 h-6 text-muted-foreground hover:text-destructive" onClick={() => remove.mutate(l.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Custom lesson */}
        {adding ? (
          <div className="border border-border rounded-xl p-4 space-y-3 bg-muted/10">
            <Input placeholder="Lesson title *" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} autoFocus />
            <div className="grid grid-cols-2 gap-2">
              <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
              <Input type="number" placeholder="Minutes" value={form.estimated_minutes}
                onChange={e => setForm(p => ({ ...p, estimated_minutes: parseInt(e.target.value) || 15 }))} />
            </div>
            <Textarea placeholder="Description (optional)" value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setAdding(false)}>Cancel</Button>
              <Button size="sm" className="flex-1" disabled={!form.title.trim() || create.isPending}
                onClick={() => create.mutate(form)}>
                {create.isPending ? "Adding…" : "Add Lesson"}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="outline" className="w-full gap-2 border-dashed" onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4" /> Custom Lesson
          </Button>
        )}
      </div>
    </StepShell>
  );
}