import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfWeek, endOfWeek, subWeeks, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Save, Zap } from "lucide-react";
import { toast } from "sonner";

const fmt$ = (n) => n != null ? `$${(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—";
const fmtPct = (val, rev) => rev > 0 && val != null ? `${((val / rev) * 100).toFixed(1)}%` : "—";
const pctColor = (val, budget_pct, rev) => {
  if (!rev || val == null) return "";
  const actual = (val / rev) * 100;
  const diff = actual - budget_pct;
  if (diff > 2) return "text-red-400";
  if (diff > 0) return "text-yellow-400";
  return "text-green-400";
};

function getWeekKey(date) {
  const ws = startOfWeek(date, { weekStartsOn: 1 });
  return format(ws, "yyyy-MM-dd");
}

export default function CostSheetTable() {
  const qc = useQueryClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [localValues, setLocalValues] = useState({});

  const now = new Date();
  const weekStart = startOfWeek(subWeeks(now, weekOffset), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const weekKey = format(weekStart, "yyyy-MM-dd");
  const weekLabel = `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d, yyyy")}`;

  const { data: budgets = [] } = useQuery({
    queryKey: ["cost-sheet-budgets"],
    queryFn: () => base44.entities.CostSheetBudget.list(),
  });
  const budget = budgets[0];

  const { data: entries = [] } = useQuery({
    queryKey: ["cost-sheet-entries", weekKey],
    queryFn: () => base44.entities.CostSheetEntry.filter({ week_start: weekKey }),
    enabled: !!budget,
  });
  const entry = entries[0];

  // Sync local values when entry loads
  useEffect(() => {
    if (entry) {
      const vals = { revenue: entry.revenue ?? "" };
      (entry.line_values || []).forEach(lv => {
        vals[lv.line_id] = lv.actual_amount != null ? lv.actual_amount : "";
      });
      setLocalValues(vals);
    } else {
      setLocalValues({});
    }
  }, [entry?.id, weekKey]);

  const save = useMutation({
    mutationFn: async () => {
      const revenue = parseFloat(localValues.revenue) || 0;
      const lineItems = budget?.line_items || [];
      const line_values = lineItems.map(item => {
        const existing = entry?.line_values?.find(lv => lv.line_id === item.id);
        const rawVal = localValues[item.id];
        const actual_amount = rawVal !== "" && rawVal != null ? parseFloat(rawVal) || 0 : null;
        return {
          line_id: item.id,
          line_name: item.name,
          actual_amount,
          auto_populated: existing?.auto_populated || false,
        };
      });
      const data = {
        week_start: weekKey,
        week_end: format(weekEnd, "yyyy-MM-dd"),
        week_label: weekLabel,
        budget_id: budget?.id,
        revenue,
        line_values,
      };
      if (entry?.id) {
        return base44.entities.CostSheetEntry.update(entry.id, data);
      } else {
        return base44.entities.CostSheetEntry.create(data);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cost-sheet-entries", weekKey] });
      toast.success("Cost sheet saved!");
    },
  });

  const autoPopulate = useMutation({
    mutationFn: () => base44.functions.invoke("autoPopulateCostSheet", {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cost-sheet-entries"] });
      toast.success("Auto-populated from schedules & invoices!");
    },
  });

  const revenue = parseFloat(localValues.revenue) || 0;
  const lineItems = budget?.line_items || [];

  // Compute total actual costs
  const totalActual = lineItems.reduce((s, item) => {
    const v = parseFloat(localValues[item.id]);
    return s + (isNaN(v) ? 0 : v);
  }, 0);

  const totalBudgetPct = lineItems.reduce((s, item) => s + (parseFloat(item.budget_pct) || 0), 0);
  const totalBudgetAmt = revenue * (totalBudgetPct / 100);

  return (
    <div className="space-y-4">
      {/* Week nav */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-2 py-1">
          <button onClick={() => setWeekOffset(o => o + 1)} className="p-1 hover:bg-muted rounded-lg">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold min-w-[200px] text-center">{weekLabel}</span>
          <button onClick={() => setWeekOffset(o => Math.max(0, o - 1))} className="p-1 hover:bg-muted rounded-lg" disabled={weekOffset === 0}>
            <ChevronRight className="w-4 h-4 disabled:opacity-30" />
          </button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={() => autoPopulate.mutate()} disabled={autoPopulate.isPending}>
            <Zap className="w-3.5 h-3.5" /> Auto-Populate
          </Button>
          <Button size="sm" className="rounded-xl gap-1.5" onClick={() => save.mutate()} disabled={save.isPending}>
            <Save className="w-3.5 h-3.5" /> Save Week
          </Button>
        </div>
      </div>

      {!budget ? (
        <div className="p-8 text-center text-muted-foreground bg-card border border-border rounded-2xl">
          <p>No budget configuration yet. An admin must set up the budget first.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-left px-4 py-3 text-xs text-muted-foreground font-semibold">Line Item</th>
                <th className="text-center px-3 py-3 text-xs text-muted-foreground font-semibold">Category</th>
                <th className="text-right px-3 py-3 text-xs text-muted-foreground font-semibold">Budget %</th>
                <th className="text-right px-3 py-3 text-xs text-muted-foreground font-semibold">Budget $</th>
                <th className="text-right px-3 py-3 text-xs text-muted-foreground font-semibold">Actual $</th>
                <th className="text-right px-3 py-3 text-xs text-muted-foreground font-semibold">Actual %</th>
                <th className="text-right px-3 py-3 text-xs text-muted-foreground font-semibold">Variance</th>
              </tr>
            </thead>
            <tbody>
              {/* Revenue row */}
              <tr className="border-b border-border bg-primary/5">
                <td className="px-4 py-3 font-bold text-foreground">Total Revenue</td>
                <td className="px-3 py-3 text-center text-xs text-muted-foreground">—</td>
                <td className="px-3 py-3 text-right text-xs text-muted-foreground">100%</td>
                <td className="px-3 py-3 text-right text-xs text-muted-foreground">—</td>
                <td className="px-3 py-3 text-right">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={localValues.revenue ?? ""}
                    onChange={e => setLocalValues(v => ({ ...v, revenue: e.target.value }))}
                    className="h-8 rounded-lg text-right text-sm w-32 ml-auto"
                    placeholder="0.00"
                  />
                </td>
                <td className="px-3 py-3 text-right font-mono text-sm font-bold text-primary">100%</td>
                <td className="px-3 py-3 text-right text-xs text-muted-foreground">—</td>
              </tr>

              {/* Line item rows */}
              {lineItems.map(item => {
                const budgetAmt = revenue * ((parseFloat(item.budget_pct) || 0) / 100);
                const rawActual = localValues[item.id];
                const actualAmt = rawActual !== "" && rawActual != null ? parseFloat(rawActual) || 0 : null;
                const variance = actualAmt != null ? actualAmt - budgetAmt : null;
                const isAutoPopulated = entry?.line_values?.find(lv => lv.line_id === item.id)?.auto_populated;

                return (
                  <tr key={item.id} className="border-b border-border hover:bg-muted/10">
                    <td className="px-4 py-3 text-foreground font-medium">
                      {item.name}
                      {isAutoPopulated && (
                        <span className="ml-2 text-xs bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded-full">auto</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="text-xs text-muted-foreground">{item.category}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-sm text-muted-foreground">
                      {(parseFloat(item.budget_pct) || 0).toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-sm text-foreground">
                      {revenue > 0 ? fmt$(budgetAmt) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {isAutoPopulated ? (
                        <span className="font-mono text-sm text-foreground">{fmt$(actualAmt)}</span>
                      ) : (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={rawActual ?? ""}
                          onChange={e => setLocalValues(v => ({ ...v, [item.id]: e.target.value }))}
                          className="h-8 rounded-lg text-right text-sm w-32 ml-auto"
                          placeholder="0.00"
                        />
                      )}
                    </td>
                    <td className={`px-3 py-3 text-right font-mono text-sm ${pctColor(actualAmt, parseFloat(item.budget_pct), revenue)}`}>
                      {fmtPct(actualAmt, revenue)}
                    </td>
                    <td className={`px-3 py-3 text-right font-mono text-sm ${variance == null ? "" : variance > 0 ? "text-red-400" : "text-green-400"}`}>
                      {variance == null ? "—" : `${variance > 0 ? "+" : ""}${fmt$(variance)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Totals footer */}
            <tfoot>
              <tr className="bg-muted/50 border-t-2 border-border">
                <td className="px-4 py-3 font-bold text-foreground">Total Costs</td>
                <td />
                <td className="px-3 py-3 text-right font-mono font-bold text-foreground">{totalBudgetPct.toFixed(1)}%</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-foreground">{revenue > 0 ? fmt$(totalBudgetAmt) : "—"}</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-foreground">{fmt$(totalActual)}</td>
                <td className={`px-3 py-3 text-right font-mono font-bold ${pctColor(totalActual, totalBudgetPct, revenue)}`}>
                  {fmtPct(totalActual, revenue)}
                </td>
                <td className={`px-3 py-3 text-right font-mono font-bold ${totalActual - totalBudgetAmt > 0 ? "text-red-400" : "text-green-400"}`}>
                  {revenue > 0 ? `${totalActual - totalBudgetAmt > 0 ? "+" : ""}${fmt$(totalActual - totalBudgetAmt)}` : "—"}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Color legend */}
      <div className="flex gap-4 text-xs text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> Under budget</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" /> Slightly over (0–2%)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" /> Over budget</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" /> Auto-populated</span>
      </div>
    </div>
  );
}