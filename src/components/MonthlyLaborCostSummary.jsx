import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { TrendingUp, TrendingDown, Archive, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

function calcMonthLaborCost(entries, monthKey) {
  return entries
    .filter(e => e.date && e.date.startsWith(monthKey))
    .reduce((sum, e) => {
      let h = e.hours_worked || 0;
      if (!h && e.clock_in && e.clock_out) {
        const [ih, im] = e.clock_in.split(":").map(Number);
        const [oh, om] = e.clock_out.split(":").map(Number);
        h = Math.max(0, (oh * 60 + om - (ih * 60 + im)) / 60);
      }
      return sum + h * (e.hourly_rate || 0);
    }, 0);
}

function calcMonthInvoices(invoices, monthKey) {
  return invoices
    .filter(i => i.invoice_date && i.invoice_date.startsWith(monthKey))
    .reduce((sum, i) => sum + (i.total_amount || 0), 0);
}

export default function MonthlyLaborCostSummary() {
  const queryClient = useQueryClient();
  const [archivedMonth, setArchivedMonth] = useState(null);

  const { data: entries = [] } = useQuery({
    queryKey: ["all-time-entries"],
    queryFn: () => base44.entities.TimeEntry.list(),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["all-invoices"],
    queryFn: () => base44.entities.Invoice.list(),
  });

  const { data: archived = [] } = useQuery({
    queryKey: ["monthly-cost-summaries"],
    queryFn: () => base44.entities.MonthlyCostSummary.list("-month_key", 12),
  });

  const archiveMutation = useMutation({
    mutationFn: (data) => base44.entities.MonthlyCostSummary.create(data),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["monthly-cost-summaries"] });
      setArchivedMonth(vars.month_key);
      setTimeout(() => setArchivedMonth(null), 3000);
    },
  });

  // Build last 6 months
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(new Date(), i);
    return {
      key: format(d, "yyyy-MM"),
      label: format(d, "MMMM yyyy"),
    };
  }).reverse();

  const rows = months.map(({ key, label }) => {
    const labor = calcMonthLaborCost(entries, key);
    const inv = calcMonthInvoices(invoices, key);
    const pct = inv > 0 ? (labor / inv) * 100 : null;
    const isArchived = archived.some(a => a.month_key === key);
    return { key, label, labor, inv, pct, isArchived };
  });

  const handleArchive = (row) => {
    archiveMutation.mutate({
      month_key: row.key,
      month_label: row.label,
      total_labor_cost: row.labor,
      total_invoice_cost: row.inv,
      labor_pct_of_invoices: row.pct || 0,
    });
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-heading font-semibold text-foreground">Monthly Labor vs. Invoices</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Labor cost compared to total invoices month over month</p>
        </div>
        <Archive className="w-4 h-4 text-muted-foreground" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2 pr-4 text-xs font-medium text-muted-foreground">Month</th>
              <th className="text-right py-2 pr-4 text-xs font-medium text-muted-foreground">Labor Cost</th>
              <th className="text-right py-2 pr-4 text-xs font-medium text-muted-foreground">Invoices</th>
              <th className="text-right py-2 pr-4 text-xs font-medium text-muted-foreground">Labor %</th>
              <th className="text-right py-2 text-xs font-medium text-muted-foreground">Archive</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const good = row.pct !== null && row.pct < 30;
              const warn = row.pct !== null && row.pct >= 30 && row.pct < 40;
              const bad = row.pct !== null && row.pct >= 40;
              const justArchived = archivedMonth === row.key;

              return (
                <tr key={row.key} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="py-3 pr-4 font-medium text-foreground whitespace-nowrap">{row.label}</td>
                  <td className="py-3 pr-4 text-right text-foreground">${row.labor.toFixed(2)}</td>
                  <td className="py-3 pr-4 text-right text-foreground">${row.inv.toFixed(2)}</td>
                  <td className="py-3 pr-4 text-right">
                    {row.pct === null ? (
                      <span className="text-muted-foreground text-xs">—</span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 font-semibold ${good ? "text-green-600" : warn ? "text-amber-600" : "text-red-600"}`}>
                        {bad ? <TrendingUp className="w-3 h-3" /> : good ? <TrendingDown className="w-3 h-3" /> : null}
                        {row.pct.toFixed(1)}%
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    {justArchived ? (
                      <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
                        <CheckCircle className="w-3.5 h-3.5" /> Saved
                      </span>
                    ) : row.isArchived ? (
                      <span className="text-xs text-muted-foreground">Archived</span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-xs"
                        onClick={() => handleArchive(row)}
                        disabled={archiveMutation.isPending}
                      >
                        <Archive className="w-3 h-3 mr-1" /> Save
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {archived.length > 0 && (
        <p className="text-xs text-muted-foreground mt-3">
          {archived.length} month{archived.length > 1 ? "s" : ""} archived in history
        </p>
      )}
    </div>
  );
}