import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Save, GripVertical, Lock } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = ["Food Cost", "Labor", "Beverage", "Operating", "Other"];
const AUTO_OPTIONS = [
  { value: "none", label: "Manual entry" },
  { value: "scheduled_labor", label: "Auto: Scheduled Labor" },
  { value: "actual_labor", label: "Auto: Actual Labor (Time Entries)" },
  { value: "food_cost_invoices", label: "Auto: Food Cost (Invoices)" },
  { value: "liquor_cost_invoices", label: "Auto: Liquor Cost (Invoices)" },
];

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function BudgetEditor() {
  const qc = useQueryClient();
  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ["cost-sheet-budgets"],
    queryFn: () => base44.entities.CostSheetBudget.list(),
  });

  const budget = budgets[0];

  const [items, setItems] = useState(null);
  const [label, setLabel] = useState("");

  // Initialize from loaded budget
  const currentItems = items ?? (budget?.line_items || []);
  const currentLabel = label || budget?.label || "Default";

  const save = useMutation({
    mutationFn: async () => {
      const data = {
        label: currentLabel,
        line_items: currentItems.map((item, i) => ({ ...item, order: i })),
      };
      if (budget?.id) {
        return base44.entities.CostSheetBudget.update(budget.id, data);
      } else {
        return base44.entities.CostSheetBudget.create(data);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cost-sheet-budgets"] });
      setItems(null);
      toast.success("Budget configuration saved!");
    },
  });

  const addItem = () => {
    setItems([...(items ?? (budget?.line_items || [])), {
      id: genId(),
      name: "New Line Item",
      category: "Other",
      budget_pct: 0,
      auto_populate: "none",
      order: currentItems.length,
    }]);
  };

  const updateItem = (id, field, value) => {
    setItems(currentItems.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const removeItem = (id) => {
    setItems(currentItems.filter(item => item.id !== id));
  };

  const totalPct = currentItems.reduce((s, i) => s + (parseFloat(i.budget_pct) || 0), 0);

  if (isLoading) return <div className="h-32 bg-muted animate-pulse rounded-xl" />;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Admin-Only: Budget Configuration</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className={`text-xs font-mono px-2 py-1 rounded-lg ${totalPct > 100 ? "bg-red-500/10 text-red-400" : "bg-muted text-muted-foreground"}`}>
            Total: {totalPct.toFixed(1)}%
          </span>
          <Button size="sm" className="rounded-xl gap-1.5" onClick={() => save.mutate()} disabled={save.isPending}>
            <Save className="w-3.5 h-3.5" /> Save Config
          </Button>
        </div>
      </div>

      <div className="mb-2">
        <Label className="text-xs">Config Label</Label>
        <Input
          value={currentLabel}
          onChange={e => setLabel(e.target.value)}
          className="rounded-xl mt-1 max-w-xs"
          placeholder="e.g. Main Kitchen"
        />
      </div>

      <div className="space-y-2">
        {currentItems.map((item) => (
          <div key={item.id} className="flex items-center gap-2 bg-card border border-border rounded-xl p-3">
            <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
            <Input
              value={item.name}
              onChange={e => updateItem(item.id, "name", e.target.value)}
              className="rounded-lg flex-1 min-w-0 h-8 text-sm"
              placeholder="Line item name"
            />
            <Select value={item.category} onValueChange={v => updateItem(item.id, "category", v)}>
              <SelectTrigger className="w-32 h-8 rounded-lg text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1 shrink-0">
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={item.budget_pct}
                onChange={e => updateItem(item.id, "budget_pct", parseFloat(e.target.value) || 0)}
                className="rounded-lg w-20 h-8 text-sm text-center"
              />
              <span className="text-xs text-muted-foreground">%</span>
            </div>
            <Select value={item.auto_populate || "none"} onValueChange={v => updateItem(item.id, "auto_populate", v)}>
              <SelectTrigger className="w-44 h-8 rounded-lg text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AUTO_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive shrink-0" onClick={() => removeItem(item.id)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </div>

      <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={addItem}>
        <Plus className="w-3.5 h-3.5" /> Add Line Item
      </Button>
    </div>
  );
}