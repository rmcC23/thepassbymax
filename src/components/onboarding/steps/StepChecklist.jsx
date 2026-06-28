import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, CheckSquare, CheckCircle2, Trash2, X } from "lucide-react";
import StepShell from "../StepShell";
import { STEPS } from "../OnboardingProgress";

const TEMPLATES = {
  opening: ["Unlock front door","Turn on lights","Start coffee/espresso machine","Check reservations","Set up host stand","Stock server stations","Check daily specials with kitchen","Open POS system"],
  closing: ["Close out all checks","Print end-of-day report","Clean and sanitize surfaces","Restock and prep for tomorrow","Lock all doors","Set alarm","Take out trash","Complete manager log"],
};

export default function StepChecklist({ onComplete, onSkip }) {
  const step = STEPS.find(s => s.id === "checklist");
  const qc = useQueryClient();

  const [name, setName] = useState("Opening Checklist");
  const [type, setType] = useState("opening");
  const [items, setItems] = useState(TEMPLATES.opening.map((t, i) => ({ id: String(i), title: t })));
  const [newItem, setNewItem] = useState("");
  const [saved, setSaved] = useState(false);

  const { data: existingTemplates = [] } = useQuery({
    queryKey: ["checklist-templates"],
    queryFn: () => base44.entities.ChecklistTemplate.list(),
  });

  const create = useMutation({
    mutationFn: () => base44.entities.ChecklistTemplate.create({
      name,
      checklist_type: type,
      is_active: true,
      frequency: "daily",
      items: items.map((item, i) => ({ id: item.id, title: item.title, order: i, requires_photo: false })),
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["checklist-templates"] }); setSaved(true); },
  });

  const changeType = (t) => {
    setType(t);
    setName(t === "opening" ? "Opening Checklist" : "Closing Checklist");
    setItems((TEMPLATES[t] || []).map((title, i) => ({ id: String(i), title })));
  };

  const addItem = () => {
    if (!newItem.trim()) return;
    setItems(prev => [...prev, { id: Date.now().toString(), title: newItem.trim() }]);
    setNewItem("");
  };

  const removeItem = (id) => setItems(prev => prev.filter(i => i.id !== id));

  const alreadyHas = existingTemplates.length > 0;

  return (
    <StepShell
      step={step}
      title="Build your first checklist"
      subtitle="Daily checklists ensure nothing gets missed at open or close."
      maxTip="Opening and closing checklists are the highest ROI operations tool. They take 5 minutes to set up."
      onNext={alreadyHas || saved ? () => onComplete(existingTemplates) : () => create.mutate()}
      onSkip={onSkip}
      nextLoading={create.isPending}
      nextDisabled={items.length === 0 && !alreadyHas && !saved}
      nextLabel={alreadyHas || saved ? "Continue" : `Save ${name}`}
    >
      {alreadyHas && !saved ? (
        <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-400">Checklists already set up!</p>
            <p className="text-xs text-muted-foreground">{existingTemplates.length} template{existingTemplates.length !== 1 ? "s" : ""} found. Click continue.</p>
          </div>
        </div>
      ) : saved ? (
        <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-sm font-semibold text-emerald-400">"{name}" saved successfully!</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <div className="flex gap-2 mt-1">
                {["opening","closing"].map(t => (
                  <button key={t} onClick={() => changeType(t)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all capitalize ${type === t ? "bg-primary/20 border-primary text-primary" : "bg-muted border-border text-muted-foreground"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Name</label>
              <Input className="mt-1 text-sm" value={name} onChange={e => setName(e.target.value)} />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {items.map(item => (
              <div key={item.id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/30 group">
                <CheckSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="flex-1 text-sm">{item.title}</span>
                <button onClick={() => removeItem(item.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          {/* Add item */}
          <div className="flex gap-2">
            <Input placeholder="Add checklist item…" value={newItem}
              onChange={e => setNewItem(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addItem()} className="text-sm" />
            <Button size="sm" variant="outline" onClick={addItem} disabled={!newItem.trim()}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </StepShell>
  );
}