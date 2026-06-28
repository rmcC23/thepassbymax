import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval } from "date-fns";
import { Target, Plus, Pencil, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import jsPDF from "jspdf";

function PctBar({ label, actual, budget, color = "bg-primary" }) {
  const pct = budget > 0 ? Math.min((actual / budget) * 100, 100) : 0;
  const over = budget > 0 && actual > budget;
  return (
    <div>
      <div className="flex items-center justify-between mb-1 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={`font-medium ${over ? "text-destructive" : "text-foreground"}`}>
          ${actual.toFixed(0)} / ${budget.toFixed(0)} {over ? "⚠ Over" : `(${pct.toFixed(0)}%)`}
        </span>
      </div>
      <div className="h-3 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${over ? "bg-destructive" : color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function BudgetTracker() {
  const now = new Date();
  const monthKey = format(now, "yyyy-MM");
  const monthLabel = format(now, "MMMM yyyy");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ month_key: monthKey, month_label: monthLabel, food_cost_budget: "", liquor_cost_budget: "", labor_cost_budget: "", supplies_budget: "", other_budget: "", target_revenue: "", target_food_cost_pct: "28", target_labor_cost_pct: "30", notes: "" });
  const qc = useQueryClient();

  const { data: budgets = [] } = useQuery({ queryKey: ["budgets"], queryFn: () => base44.entities.BudgetTarget.list("-month_key", 24) });
  const { data: allInvoices = [] } = useQuery({ queryKey: ["invoices-budget"], queryFn: () => base44.entities.Invoice.list("-created_date", 1000) });
  const { data: timeEntries = [] } = useQuery({ queryKey: ["time-entries-budget"], queryFn: () => base44.entities.TimeEntry.list("-date", 500) });
  const { data: salesData = [] } = useQuery({ queryKey: ["daily-sales-budget"], queryFn: () => base44.entities.DailySales.list("-date", 365) });

  const save = useMutation({
    mutationFn: (d) => { const existing = budgets.find(b => b.month_key === d.month_key); return existing ? base44.entities.BudgetTarget.update(existing.id, d) : base44.entities.BudgetTarget.create(d); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["budgets"] }); setShowForm(false); toast.success("Budget saved!"); }
  });

  const exportPDF = (month) => {
    const budget = budgets.find(b => b.month_key === month);
    if (!budget) return;
    
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Budget vs. Actual Report", 20, 20);
    
    doc.setFontSize(14);
    doc.text(budget.month_label, 20, 30);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${format(new Date(), "MMMM d, yyyy")}`, 20, 38);
    
    let y = 50;
    doc.setFont("helvetica", "bold");
    doc.text("Budget Targets", 20, y);
    y += 10;
    
    doc.setFont("helvetica", "normal");
    const targets = [
      [`Food Cost Budget:`, `$${(budget.food_cost_budget || 0).toLocaleString()}`],
      [`Liquor Cost Budget:`, `$${(budget.liquor_cost_budget || 0).toLocaleString()}`],
      [`Labor Cost Budget:`, `$${(budget.labor_cost_budget || 0).toLocaleString()}`],
      [`Supplies Budget:`, `$${(budget.supplies_budget || 0).toLocaleString()}`],
      [`Other Budget:`, `$${(budget.other_budget || 0).toLocaleString()}`],
      [`Target Revenue:`, `$${(budget.target_revenue || 0).toLocaleString()}`],
    ];
    
    targets.forEach(([label, value]) => {
      doc.text(label, 20, y);
      doc.text(value, 120, y);
      y += 8;
    });
    
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.text("Target Percentages", 20, y);
    y += 10;
    
    doc.setFont("helvetica", "normal");
    doc.text(`Target Food Cost %:`, 20, y);
    doc.text(`${budget.target_food_cost_pct || 28}%`, 120, y);
    y += 8;
    doc.text(`Target Labor Cost %:`, 20, y);
    doc.text(`${budget.target_labor_cost_pct || 30}%`, 120, y);
    
    if (budget.notes) {
      y += 15;
      doc.setFont("helvetica", "bold");
      doc.text("Notes:", 20, y);
      y += 8;
      doc.setFont("helvetica", "normal");
      const splitNotes = doc.splitTextToSize(budget.notes, 170);
      doc.text(splitNotes, 20, y);
    }
    
    doc.save(`budget-${budget.month_key}.pdf`);
    toast.success("PDF downloaded!");
  };

  const currentBudget = budgets.find(b => b.month_key === monthKey);
  const mStart = startOfMonth(now); const mEnd = endOfMonth(now);

  const getMonthInvoices = (type) => allInvoices.filter(inv => {
    const ct = inv.cost_type || "Food";
    if (ct !== type) return false;
    try { return isWithinInterval(parseISO(inv.invoice_date || inv.created_date?.slice(0, 10)), { start: mStart, end: mEnd }); } catch { return false; }
  });

  const actualFood = getMonthInvoices("Food").reduce((s, i) => s + (i.total_amount || 0), 0);
  const actualLiquor = getMonthInvoices("Liquor").reduce((s, i) => s + (i.total_amount || 0), 0);
  const actualLabor = timeEntries.filter(e => { try { return isWithinInterval(parseISO(e.date), { start: mStart, end: mEnd }); } catch { return false; } }).reduce((s, e) => s + ((e.hours_worked || 0) * (e.hourly_rate || 0)), 0);
  const actualRevenue = salesData.filter(s => { try { return isWithinInterval(parseISO(s.date), { start: mStart, end: mEnd }); } catch { return false; } }).reduce((s, e) => s + (e.total_sales || 0), 0);

  const foodCostPct = actualRevenue > 0 ? ((actualFood / actualRevenue) * 100).toFixed(1) : null;
  const laborCostPct = actualRevenue > 0 ? ((actualLabor / actualRevenue) * 100).toFixed(1) : null;

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Budget vs. Actual</h1>
          <p className="text-muted-foreground text-sm mt-1">Track spending against monthly targets</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => exportPDF(monthKey)} disabled={!currentBudget}>
            <Download className="w-4 h-4" /> Export PDF
          </Button>
          <Button className="rounded-xl gap-2" onClick={() => { setForm({ ...form, month_key: monthKey, month_label: monthLabel, ...(currentBudget || {}) }); setShowForm(true); }}>
            <Pencil className="w-4 h-4" /> {currentBudget ? "Edit Budget" : "Set Budget"}
          </Button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-semibold text-foreground">{monthLabel}</h2>
          {actualRevenue > 0 && <span className="text-sm text-muted-foreground">Revenue: <strong className="text-foreground">${actualRevenue.toLocaleString()}</strong></span>}
        </div>

        {actualRevenue > 0 && (foodCostPct || laborCostPct) && (
          <div className="grid grid-cols-2 gap-3">
            {foodCostPct && <div className={`rounded-xl p-3 border ${parseFloat(foodCostPct) > (currentBudget?.target_food_cost_pct || 30) ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"}`}>
              <p className="text-xs text-muted-foreground">Food Cost %</p>
              <p className={`text-2xl font-bold ${parseFloat(foodCostPct) > (currentBudget?.target_food_cost_pct || 30) ? "text-red-600" : "text-green-600"}`}>{foodCostPct}%</p>
              {currentBudget?.target_food_cost_pct && <p className="text-xs text-muted-foreground">Target: {currentBudget.target_food_cost_pct}%</p>}
            </div>}
            {laborCostPct && <div className={`rounded-xl p-3 border ${parseFloat(laborCostPct) > (currentBudget?.target_labor_cost_pct || 32) ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"}`}>
              <p className="text-xs text-muted-foreground">Labor Cost %</p>
              <p className={`text-2xl font-bold ${parseFloat(laborCostPct) > (currentBudget?.target_labor_cost_pct || 32) ? "text-red-600" : "text-green-600"}`}>{laborCostPct}%</p>
              {currentBudget?.target_labor_cost_pct && <p className="text-xs text-muted-foreground">Target: {currentBudget.target_labor_cost_pct}%</p>}
            </div>}
          </div>
        )}

        <div className="space-y-4">
          <PctBar label="Food Cost" actual={actualFood} budget={currentBudget?.food_cost_budget || 0} color="bg-green-500" />
          <PctBar label="Liquor Cost" actual={actualLiquor} budget={currentBudget?.liquor_cost_budget || 0} color="bg-purple-500" />
          <PctBar label="Labor Cost" actual={actualLabor} budget={currentBudget?.labor_cost_budget || 0} color="bg-blue-500" />
          {currentBudget?.supplies_budget > 0 && <PctBar label="Supplies" actual={0} budget={currentBudget.supplies_budget} color="bg-amber-500" />}
        </div>

        {!currentBudget && <p className="text-sm text-muted-foreground text-center">No budget set for {monthLabel}. Click "Set Budget" to add targets.</p>}
      </div>

      {/* Past months */}
      {budgets.filter(b => b.month_key !== monthKey).length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold text-foreground mb-3">Past Budgets</h3>
          <div className="space-y-2">
            {budgets.filter(b => b.month_key !== monthKey).map(b => (
              <div key={b.id} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{b.month_label}</span>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  {b.food_cost_budget > 0 && <span>Food ${b.food_cost_budget}</span>}
                  {b.labor_cost_budget > 0 && <span>Labor ${b.labor_cost_budget}</span>}
                  {b.target_revenue > 0 && <span>Rev target ${b.target_revenue}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">Set Monthly Budget — {monthLabel}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            {[["food_cost_budget", "Food Cost Budget $"], ["liquor_cost_budget", "Liquor Cost Budget $"], ["labor_cost_budget", "Labor Cost Budget $"], ["supplies_budget", "Supplies Budget $"], ["other_budget", "Other Budget $"], ["target_revenue", "Target Revenue $"], ["target_food_cost_pct", "Target Food Cost %"], ["target_labor_cost_pct", "Target Labor Cost %"]].map(([key, label]) => (
              <div key={key}>
                <Label className="text-xs">{label}</Label>
                <Input type="number" step="0.01" value={form[key] || ""} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))} className="rounded-xl mt-1" />
              </div>
            ))}
            <div className="col-span-2"><Label className="text-xs">Notes</Label><Input value={form.notes || ""} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl mt-1" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={save.isPending}>Save Budget</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}