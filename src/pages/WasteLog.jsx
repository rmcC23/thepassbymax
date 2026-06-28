import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Plus, Trash2, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

const REASONS = ["Spoilage", "Over-Prep", "Dropped", "Expired", "Wrong Order", "Contamination", "Other"];
const CATEGORIES = ["Produce", "Meat & Poultry", "Seafood", "Dairy", "Dry Goods", "Prepared Food", "Beverages", "Other"];
const REASON_COLORS = { Spoilage: "bg-orange-100 text-orange-700", "Over-Prep": "bg-yellow-100 text-yellow-700", Dropped: "bg-red-100 text-red-700", Expired: "bg-gray-100 text-gray-700", "Wrong Order": "bg-blue-100 text-blue-700", Contamination: "bg-purple-100 text-purple-700", Other: "bg-muted text-muted-foreground" };

const BLANK = { date: format(new Date(), "yyyy-MM-dd"), item_name: "", category: "Produce", quantity: "", unit: "", unit_cost: "", reason: "Spoilage", logged_by: "", notes: "" };

export default function WasteLogPage() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(BLANK);
  const qc = useQueryClient();

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["waste-log"],
    queryFn: () => base44.entities.WasteLog.list("-date", 500),
  });

  const create = useMutation({
    mutationFn: (d) => base44.entities.WasteLog.create({ ...d, total_cost: (parseFloat(d.quantity) || 0) * (parseFloat(d.unit_cost) || 0) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["waste-log"] }); setShowForm(false); setForm(BLANK); toast.success("Waste entry logged!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.WasteLog.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["waste-log"] }) });

  const totalCost = entries.reduce((s, e) => s + (e.total_cost || 0), 0);
  const thisMonth = entries.filter(e => e.date?.startsWith(format(new Date(), "yyyy-MM"))).reduce((s, e) => s + (e.total_cost || 0), 0);

  // Group by date
  const grouped = entries.reduce((acc, e) => {
    const key = e.date || "Unknown";
    if (!acc[key]) acc[key] = [];
    acc[key].push(e);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Waste Log</h1>
          <p className="text-muted-foreground text-sm mt-1">Track food waste to reduce costs and improve ordering</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => setShowForm(true)}><Plus className="w-4 h-4" /> Log Waste</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: "This Month", value: `$${thisMonth.toFixed(2)}` },
          { label: "All Time Waste Cost", value: `$${totalCost.toFixed(2)}` },
          { label: "Total Entries", value: entries.length },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold font-display text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      {isLoading ? <div className="h-32 bg-muted rounded-2xl animate-pulse" /> : entries.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Trash className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-heading font-semibold text-foreground">No waste entries yet</p>
          <p className="text-muted-foreground text-sm mt-1">Start logging waste to track costs</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDates.map(date => (
            <div key={date} className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-5 py-3 bg-muted/40 flex items-center justify-between">
                <span className="font-semibold text-sm text-foreground">{date}</span>
                <span className="text-sm font-bold text-foreground">${grouped[date].reduce((s, e) => s + (e.total_cost || 0), 0).toFixed(2)}</span>
              </div>
              <div className="divide-y divide-border">
                {grouped[date].map(entry => (
                  <div key={entry.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-foreground">{entry.item_name}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${REASON_COLORS[entry.reason] || "bg-muted text-muted-foreground"}`}>{entry.reason}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{entry.category} · {entry.quantity} {entry.unit} {entry.unit_cost ? `@ $${entry.unit_cost}` : ""} {entry.logged_by ? `· ${entry.logged_by}` : ""}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-destructive">${(entry.total_cost || 0).toFixed(2)}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => remove.mutate(entry.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-display text-xl">Log Waste</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="rounded-xl" /></div>
              <div><Input placeholder="Item name" value={form.item_name} onChange={e => setForm(p => ({ ...p, item_name: e.target.value }))} className="rounded-xl" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={form.reason} onValueChange={v => setForm(p => ({ ...p, reason: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Reason" /></SelectTrigger>
                <SelectContent>{REASONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input placeholder="Qty" type="number" value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} className="rounded-xl" />
              <Input placeholder="Unit (lb, ea...)" value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))} className="rounded-xl" />
              <Input placeholder="Unit cost $" type="number" value={form.unit_cost} onChange={e => setForm(p => ({ ...p, unit_cost: e.target.value }))} className="rounded-xl" />
            </div>
            <Input placeholder="Logged by" value={form.logged_by} onChange={e => setForm(p => ({ ...p, logged_by: e.target.value }))} className="rounded-xl" />
            <Input placeholder="Notes (optional)" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl" />
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => create.mutate(form)} disabled={!form.item_name || create.isPending}>Save Entry</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}