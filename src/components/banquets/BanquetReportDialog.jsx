import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { format, parseISO, isValid } from "date-fns";

export default function BanquetReportDialog({ open, onClose, event, existingReport, onSaved }) {
  const [form, setForm] = useState({
    event_title: "",
    event_date: "",
    event_location: "",
    guest_count: "",
    total_sales: "",
    food_cost: "",
    staff_hours: "",
    avg_hourly_rate: "",
    other_costs: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existingReport) {
      setForm({
        event_title: existingReport.event_title || "",
        event_date: existingReport.event_date || "",
        event_location: existingReport.event_location || "",
        guest_count: existingReport.guest_count ?? "",
        total_sales: existingReport.total_sales ?? "",
        food_cost: existingReport.food_cost ?? "",
        staff_hours: existingReport.staff_hours ?? "",
        avg_hourly_rate: existingReport.avg_hourly_rate ?? "",
        other_costs: existingReport.other_costs ?? "",
        notes: existingReport.notes || "",
      });
    } else if (event) {
      const d = event.start ? parseISO(event.start) : null;
      setForm(f => ({
        ...f,
        event_title: event.title || "",
        event_date: d && isValid(d) ? format(d, "yyyy-MM-dd") : "",
        event_location: event.location || "",
      }));
    }
  }, [event, existingReport, open]);

  const n = (v) => v === "" ? 0 : parseFloat(v) || 0;
  const laborCost = n(form.staff_hours) * n(form.avg_hourly_rate);
  const totalCosts = n(form.food_cost) + laborCost + n(form.other_costs);
  const profit = n(form.total_sales) - totalCosts;
  const margin = n(form.total_sales) > 0 ? (profit / n(form.total_sales)) * 100 : 0;

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      event_title: form.event_title,
      event_date: form.event_date,
      event_location: form.event_location,
      guest_count: n(form.guest_count) || undefined,
      total_sales: n(form.total_sales),
      food_cost: n(form.food_cost),
      staff_hours: n(form.staff_hours),
      avg_hourly_rate: n(form.avg_hourly_rate),
      other_costs: n(form.other_costs),
      notes: form.notes,
    };
    if (existingReport?.id) {
      await base44.entities.BanquetReport.update(existingReport.id, payload);
    } else {
      await base44.entities.BanquetReport.create(payload);
    }
    setSaving(false);
    onSaved?.();
    onClose();
  };

  const fmt = (v) => `$${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Event Profit Report</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Event Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Event Name</Label>
              <Input value={form.event_title} onChange={e => setForm(f => ({ ...f, event_title: e.target.value }))} placeholder="e.g. Smith Wedding" />
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" value={form.event_date} onChange={e => setForm(f => ({ ...f, event_date: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Guest Count</Label>
              <Input type="number" value={form.guest_count} onChange={e => setForm(f => ({ ...f, guest_count: e.target.value }))} placeholder="0" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Location</Label>
              <Input value={form.event_location} onChange={e => setForm(f => ({ ...f, event_location: e.target.value }))} placeholder="Venue / Room" />
            </div>
          </div>

          <hr className="border-border" />

          {/* Revenue & Costs */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Total Sales / Revenue ($)</Label>
              <Input type="number" value={form.total_sales} onChange={e => setForm(f => ({ ...f, total_sales: e.target.value }))} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <Label>Food & Beverage Cost ($)</Label>
              <Input type="number" value={form.food_cost} onChange={e => setForm(f => ({ ...f, food_cost: e.target.value }))} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <Label>Other Costs ($)</Label>
              <Input type="number" value={form.other_costs} onChange={e => setForm(f => ({ ...f, other_costs: e.target.value }))} placeholder="Linens, rentals…" />
            </div>
            <div className="space-y-1">
              <Label>Staff Hours</Label>
              <Input type="number" value={form.staff_hours} onChange={e => setForm(f => ({ ...f, staff_hours: e.target.value }))} placeholder="0" />
            </div>
            <div className="space-y-1">
              <Label>Avg Hourly Rate ($)</Label>
              <Input type="number" value={form.avg_hourly_rate} onChange={e => setForm(f => ({ ...f, avg_hourly_rate: e.target.value }))} placeholder="0.00" />
            </div>
          </div>

          {/* Live Summary */}
          <div className="bg-muted rounded-xl p-4 space-y-2 text-sm">
            <p className="font-semibold text-foreground mb-2">Live Summary</p>
            <div className="flex justify-between"><span className="text-muted-foreground">Total Sales</span><span className="font-medium">{fmt(n(form.total_sales))}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Food & Beverage Cost</span><span>{fmt(n(form.food_cost))}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Labor Cost ({n(form.staff_hours)}h × {fmt(n(form.avg_hourly_rate))})</span><span>{fmt(laborCost)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Other Costs</span><span>{fmt(n(form.other_costs))}</span></div>
            <div className="flex justify-between border-t border-border pt-2"><span className="text-muted-foreground">Total Costs</span><span className="font-medium">{fmt(totalCosts)}</span></div>
            <div className={`flex justify-between font-bold text-base pt-1 ${profit >= 0 ? "text-green-400" : "text-destructive"}`}>
              <span>Net Profit</span>
              <span>{fmt(profit)} ({margin.toFixed(1)}%)</span>
            </div>
          </div>

          <div className="space-y-1">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any additional notes…" />
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.event_title || !form.event_date}>
              {saving ? "Saving…" : "Save Report"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}