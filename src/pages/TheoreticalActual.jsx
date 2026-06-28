import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, subMonths } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, AlertTriangle, TrendingUp, TrendingDown, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const fmt$ = (n) => `$${(n || 0).toFixed(2)}`;
const fmtPct = (n) => `${n >= 0 ? "+" : ""}${(n || 0).toFixed(1)}%`;

const CATEGORIES = ["Produce", "Meat & Poultry", "Seafood", "Dairy", "Dry Goods", "Beverages", "Other"];
const UNITS = ["kg", "g", "lb", "oz", "L", "ml", "cups", "pieces", "cans", "bottles"];

export default function TheoreticalActual() {
  const qc = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showForm, setShowForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState("All");
  const [form, setForm] = useState({
    item_name: "", category: "Produce", unit: "lb",
    theoretical_usage: "", actual_usage: "",
    theoretical_cost: "", actual_cost: "", notes: ""
  });

  const monthKey = format(currentMonth, "yyyy-MM");

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["theoretical-usage", monthKey],
    queryFn: () => base44.entities.TheoreticalUsage.filter({ month_key: monthKey }),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.TheoreticalUsage.create(data),
    onSuccess: () => { qc.invalidateQueries(["theoretical-usage"]); setShowForm(false); resetForm(); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.TheoreticalUsage.delete(id),
    onSuccess: () => qc.invalidateQueries(["theoretical-usage"]),
  });

  const resetForm = () => setForm({ item_name: "", category: "Produce", unit: "lb", theoretical_usage: "", actual_usage: "", theoretical_cost: "", actual_cost: "", notes: "" });

  const handleSave = () => {
    const theoCost = parseFloat(form.theoretical_cost) || 0;
    const actCost = parseFloat(form.actual_cost) || 0;
    const varCost = actCost - theoCost;
    const varPct = theoCost > 0 ? (varCost / theoCost) * 100 : 0;
    createMutation.mutate({
      ...form,
      month_key: monthKey,
      theoretical_usage: parseFloat(form.theoretical_usage) || 0,
      actual_usage: parseFloat(form.actual_usage) || 0,
      theoretical_cost: theoCost,
      actual_cost: actCost,
      variance_units: (parseFloat(form.actual_usage) || 0) - (parseFloat(form.theoretical_usage) || 0),
      variance_cost: varCost,
      variance_pct: varPct,
    });
  };

  const filtered = filterCategory === "All" ? items : items.filter(i => i.category === filterCategory);

  const totalTheo = items.reduce((a, i) => a + (i.theoretical_cost || 0), 0);
  const totalActual = items.reduce((a, i) => a + (i.actual_cost || 0), 0);
  const totalVariance = totalActual - totalTheo;
  const overThreshold = items.filter(i => Math.abs(i.variance_pct || 0) > 10);

  const varianceColor = (pct) => {
    if (Math.abs(pct) < 5) return "text-green-400";
    if (Math.abs(pct) < 10) return "text-amber-400";
    return "text-destructive";
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Theoretical vs Actual</h1>
          <p className="text-muted-foreground mt-1">Detect waste, theft, and over-portioning by comparing expected vs real usage</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => subMonths(m, 1))}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="font-semibold text-sm min-w-[120px] text-center">{format(currentMonth, "MMMM yyyy")}</span>
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => { const next = new Date(m.getFullYear(), m.getMonth() + 1); return next > new Date() ? m : next; })}><ChevronRight className="w-4 h-4" /></Button>
          <Button className="gap-2 ml-2" onClick={() => setShowForm(true)}><Plus className="w-4 h-4" /> Add Item</Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Theoretical Cost", value: fmt$(totalTheo), icon: TrendingUp, color: "text-blue-400" },
          { label: "Actual Cost", value: fmt$(totalActual), icon: TrendingDown, color: "text-primary" },
          { label: "Total Variance", value: fmt$(totalVariance), sub: totalTheo > 0 ? fmtPct((totalVariance / totalTheo) * 100) : "—", icon: AlertTriangle, color: totalVariance > 0 ? "text-destructive" : "text-green-400" },
          { label: "Items > 10% Off", value: overThreshold.length, icon: AlertTriangle, color: overThreshold.length > 0 ? "text-destructive" : "text-green-400" },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label} className="border-border">
            <CardContent className="py-4">
              <div className="flex items-center gap-2 mb-1">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <p className="text-xl font-bold text-foreground">{value}</p>
              {sub && <p className={`text-xs font-medium ${color}`}>{sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Alerts */}
      {overThreshold.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="font-semibold text-destructive text-sm">{overThreshold.length} item{overThreshold.length > 1 ? "s" : ""} with variance &gt; 10% — investigate immediately</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {overThreshold.map(i => (
                <Badge key={i.id} className="bg-destructive/20 text-destructive">
                  {i.item_name} ({fmtPct(i.variance_pct)})
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {["All", ...CATEGORIES].map(c => (
          <Button key={c} size="sm" variant={filterCategory === c ? "default" : "outline"} onClick={() => setFilterCategory(c)}>{c}</Button>
        ))}
      </div>

      {/* Table */}
      <Card className="border-border">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr className="text-left">
                  {["Item", "Category", "Unit", "Theoretical", "Actual", "Variance Units", "Theoretical $", "Actual $", "Variance $", "Var %", ""].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={10} className="text-center py-10 text-muted-foreground">Loading...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-10 text-muted-foreground">No items for this month. Add items to start tracking.</td></tr>
                ) : filtered.map(item => (
                  <tr key={item.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-foreground">{item.item_name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.unit}</td>
                    <td className="px-4 py-3">{item.theoretical_usage}</td>
                    <td className="px-4 py-3">{item.actual_usage}</td>
                    <td className={`px-4 py-3 font-medium ${(item.variance_units || 0) > 0 ? "text-destructive" : "text-green-400"}`}>{(item.variance_units || 0) > 0 ? "+" : ""}{item.variance_units?.toFixed(2)}</td>
                    <td className="px-4 py-3">{fmt$(item.theoretical_cost)}</td>
                    <td className="px-4 py-3">{fmt$(item.actual_cost)}</td>
                    <td className={`px-4 py-3 font-medium ${(item.variance_cost || 0) > 0 ? "text-destructive" : "text-green-400"}`}>{(item.variance_cost || 0) >= 0 ? "+" : ""}{fmt$(item.variance_cost)}</td>
                    <td className={`px-4 py-3 font-bold ${varianceColor(item.variance_pct || 0)}`}>{fmtPct(item.variance_pct || 0)}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => deleteMutation.mutate(item.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add Item Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Add Item — {format(currentMonth, "MMMM yyyy")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Item name (e.g. Chicken Breast)" value={form.item_name} onChange={e => setForm(f => ({ ...f, item_name: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-muted-foreground mb-1 block">Theoretical Usage</label><Input type="number" placeholder="0" value={form.theoretical_usage} onChange={e => setForm(f => ({ ...f, theoretical_usage: e.target.value }))} /></div>
              <div><label className="text-xs text-muted-foreground mb-1 block">Actual Usage</label><Input type="number" placeholder="0" value={form.actual_usage} onChange={e => setForm(f => ({ ...f, actual_usage: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-muted-foreground mb-1 block">Theoretical Cost ($)</label><Input type="number" placeholder="0.00" value={form.theoretical_cost} onChange={e => setForm(f => ({ ...f, theoretical_cost: e.target.value }))} /></div>
              <div><label className="text-xs text-muted-foreground mb-1 block">Actual Cost ($)</label><Input type="number" placeholder="0.00" value={form.actual_cost} onChange={e => setForm(f => ({ ...f, actual_cost: e.target.value }))} /></div>
            </div>
            <Input placeholder="Notes (optional)" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={!form.item_name || createMutation.isPending}>Save Item</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}