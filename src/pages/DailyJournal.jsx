import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { FileText, Send, Plus, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const BLANK_ENTRY = {
  date: format(new Date(), "yyyy-MM-dd"),
  venue_name: "",
  // Sales
  food_sales: "", beverage_sales: "", liquor_sales: "", total_sales: "", covers: "",
  // F&B Cost
  food_cost: "", liquor_cost: "",
  // Labor
  labor_cost: "", manager_on_duty: "",
  // Ops Notes
  system_meeting_notes: "", maintenance_notes: "", staff_incidents: "", specials: "",
  // Action Items
  action_items: "",
};

export default function DailyJournal() {
  const [form, setForm] = useState(BLANK_ENTRY);
  const [expandedId, setExpandedId] = useState(null);
  const [emailTo, setEmailTo] = useState("");
  const [sending, setSending] = useState(false);
  const qc = useQueryClient();

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["daily-journal"],
    queryFn: () => base44.entities.DailySales.list("-date", 60),
  });

  const { data: salesData = [] } = useQuery({
    queryKey: ["daily-sales-lookup"],
    queryFn: () => base44.entities.DailySales.list("-date", 7),
  });

  const f = (n) => `$${(parseFloat(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const pct = (cost, sales) => sales > 0 ? `${((cost / sales) * 100).toFixed(1)}%` : "—";

  const handleAutoFill = () => {
    const todaySales = salesData.find(s => s.date === form.date);
    if (todaySales) {
      setForm(p => ({ ...p, food_sales: todaySales.food_sales || "", liquor_sales: todaySales.liquor_sales || "", beverage_sales: todaySales.beverage_sales || "", total_sales: todaySales.total_sales || "", covers: todaySales.covers || "" }));
      toast.success("Sales auto-filled from POS import");
    } else {
      toast.error("No POS import found for this date");
    }
  };

  const handleEmailReport = async () => {
    if (!emailTo) return;
    setSending(true);
    const foodPct = pct(form.food_cost, form.total_sales);
    const liqPct = pct(form.liquor_cost, form.total_sales);
    const laborPct = pct(form.labor_cost, form.total_sales);
    const primePct = (parseFloat(form.food_cost) + parseFloat(form.liquor_cost) + parseFloat(form.labor_cost)) / parseFloat(form.total_sales) * 100;

    await base44.integrations.Core.SendEmail({
      to: emailTo,
      subject: `Daily Journal — ${form.venue_name || "Restaurant"} — ${form.date}`,
      body: `
DAILY JOURNAL / SYSTEM MEETING REPORT
======================================
Date: ${form.date}
Venue: ${form.venue_name || "—"}
Manager on Duty: ${form.manager_on_duty || "—"}

SALES SUMMARY
-------------
Food Sales:       ${f(form.food_sales)}
Beverage Sales:   ${f(form.beverage_sales)}
Liquor Sales:     ${f(form.liquor_sales)}
Total Sales:      ${f(form.total_sales)}
Covers:           ${form.covers || "—"}
Avg Check:        ${form.covers > 0 ? f(form.total_sales / form.covers) : "—"}

COST SUMMARY
------------
Food Cost:        ${f(form.food_cost)} (${foodPct} of sales)
Liquor Cost:      ${f(form.liquor_cost)} (${liqPct} of sales)
Labor Cost:       ${f(form.labor_cost)} (${laborPct} of sales)
Prime Cost:       ${isNaN(primePct) ? "—" : primePct.toFixed(1) + "% of sales"}

SYSTEM MEETING NOTES
--------------------
${form.system_meeting_notes || "None"}

MAINTENANCE / EQUIPMENT
------------------------
${form.maintenance_notes || "None"}

STAFF / INCIDENTS
-----------------
${form.staff_incidents || "None"}

SPECIALS / MENU
---------------
${form.specials || "None"}

ACTION ITEMS
------------
${form.action_items || "None"}
      `.trim()
    });
    setSending(false);
    toast.success(`Report sent to ${emailTo}`);
  };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Daily Journal</h1>
        <p className="text-muted-foreground text-sm mt-1">System Meeting Report — F&B, Prime Cost, Operations</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
        {/* Header */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div><Label className="text-xs">Date</Label><Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="rounded-xl mt-1" /></div>
          <div><Label className="text-xs">Venue</Label><Input placeholder="e.g. Gourmet, L&S Bakery" value={form.venue_name} onChange={e => setForm(p => ({ ...p, venue_name: e.target.value }))} className="rounded-xl mt-1" /></div>
          <div><Label className="text-xs">Manager on Duty</Label><Input placeholder="Name" value={form.manager_on_duty} onChange={e => setForm(p => ({ ...p, manager_on_duty: e.target.value }))} className="rounded-xl mt-1" /></div>
        </div>

        {/* Sales */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sales</Label>
            <Button variant="outline" size="sm" className="rounded-xl text-xs h-7" onClick={handleAutoFill}>Auto-fill from POS</Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div><Label className="text-xs">Food Sales $</Label><Input type="number" value={form.food_sales} onChange={e => setForm(p => ({ ...p, food_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Beverage Sales $</Label><Input type="number" value={form.beverage_sales} onChange={e => setForm(p => ({ ...p, beverage_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Liquor Sales $</Label><Input type="number" value={form.liquor_sales} onChange={e => setForm(p => ({ ...p, liquor_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Total Sales $</Label><Input type="number" value={form.total_sales} onChange={e => setForm(p => ({ ...p, total_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Covers</Label><Input type="number" value={form.covers} onChange={e => setForm(p => ({ ...p, covers: e.target.value }))} className="rounded-xl mt-1" /></div>
          </div>
        </div>

        {/* Costs */}
        <div>
          <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground block mb-2">Costs</Label>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">Food Cost $</Label>
              <Input type="number" value={form.food_cost} onChange={e => setForm(p => ({ ...p, food_cost: e.target.value }))} className="rounded-xl mt-1" />
              {form.food_cost && form.total_sales && <p className="text-xs text-muted-foreground mt-1">{pct(form.food_cost, form.total_sales)} of sales</p>}
            </div>
            <div>
              <Label className="text-xs">Liquor Cost $</Label>
              <Input type="number" value={form.liquor_cost} onChange={e => setForm(p => ({ ...p, liquor_cost: e.target.value }))} className="rounded-xl mt-1" />
              {form.liquor_cost && form.total_sales && <p className="text-xs text-muted-foreground mt-1">{pct(form.liquor_cost, form.total_sales)} of sales</p>}
            </div>
            <div>
              <Label className="text-xs">Labor Cost $</Label>
              <Input type="number" value={form.labor_cost} onChange={e => setForm(p => ({ ...p, labor_cost: e.target.value }))} className="rounded-xl mt-1" />
              {form.labor_cost && form.total_sales && <p className="text-xs text-muted-foreground mt-1">{pct(form.labor_cost, form.total_sales)} of sales</p>}
            </div>
          </div>
          {form.food_cost && form.liquor_cost && form.labor_cost && form.total_sales && (
            <div className="mt-3 bg-muted/40 rounded-xl px-4 py-2 flex gap-6">
              <div><p className="text-xs text-muted-foreground">Prime Cost</p><p className="font-bold text-foreground">{f(parseFloat(form.food_cost) + parseFloat(form.liquor_cost) + parseFloat(form.labor_cost))}</p></div>
              <div><p className="text-xs text-muted-foreground">Prime Cost %</p>
                <p className={`font-bold ${((parseFloat(form.food_cost) + parseFloat(form.liquor_cost) + parseFloat(form.labor_cost)) / parseFloat(form.total_sales)) > 0.6 ? "text-red-400" : "text-green-400"}`}>
                  {pct(parseFloat(form.food_cost) + parseFloat(form.liquor_cost) + parseFloat(form.labor_cost), form.total_sales)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Operations */}
        <div>
          <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground block mb-2">Operations / System Meeting Notes</Label>
          <div className="space-y-3">
            {[
              { key: "system_meeting_notes", label: "System Meeting Notes" },
              { key: "maintenance_notes", label: "Maintenance / Equipment Issues" },
              { key: "staff_incidents", label: "Staff / Incidents" },
              { key: "specials", label: "Specials / Menu Changes" },
              { key: "action_items", label: "Action Items" },
            ].map(({ key, label }) => (
              <div key={key}>
                <Label className="text-xs">{label}</Label>
                <textarea
                  value={form[key]}
                  onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                  placeholder={`Enter ${label.toLowerCase()}...`}
                  rows={2}
                  className="mt-1 w-full rounded-xl bg-input border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Send Report */}
        <div className="border-t border-border pt-4 flex gap-3">
          <Input placeholder="Send report to email..." value={emailTo} onChange={e => setEmailTo(e.target.value)} className="rounded-xl" />
          <Button className="rounded-xl gap-2 shrink-0" onClick={handleEmailReport} disabled={!emailTo || sending}>
            <Send className="w-4 h-4" />{sending ? "Sending..." : "Send Report"}
          </Button>
        </div>
      </div>
    </div>
  );
}