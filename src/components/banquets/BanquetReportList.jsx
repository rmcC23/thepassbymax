import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, TrendingUp, TrendingDown, Trash2, Pencil, DollarSign } from "lucide-react";
import { format, parseISO, isValid } from "date-fns";
import BanquetReportDialog from "./BanquetReportDialog";

const fmt = (v) => `$${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function calcProfit(r) {
  const labor = (r.staff_hours || 0) * (r.avg_hourly_rate || 0);
  const totalCosts = (r.food_cost || 0) + labor + (r.other_costs || 0);
  const profit = (r.total_sales || 0) - totalCosts;
  const margin = r.total_sales > 0 ? (profit / r.total_sales) * 100 : 0;
  return { labor, totalCosts, profit, margin };
}

export default function BanquetReportList({ events = [] }) {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [prefillEvent, setPrefillEvent] = useState(null);

  const { data: reports = [] } = useQuery({
    queryKey: ["banquet-reports"],
    queryFn: () => base44.entities.BanquetReport.list("-event_date"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.BanquetReport.delete(id),
    onSuccess: () => qc.invalidateQueries(["banquet-reports"]),
  });

  const openNew = (ev = null) => {
    setEditingReport(null);
    setPrefillEvent(ev);
    setDialogOpen(true);
  };

  const openEdit = (report) => {
    setEditingReport(report);
    setPrefillEvent(null);
    setDialogOpen(true);
  };

  // Aggregate totals
  const totals = reports.reduce((acc, r) => {
    const { profit, totalCosts } = calcProfit(r);
    acc.sales += r.total_sales || 0;
    acc.costs += totalCosts;
    acc.profit += profit;
    return acc;
  }, { sales: 0, costs: 0, profit: 0 });

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      {reports.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { label: "Total Revenue", value: fmt(totals.sales), color: "text-blue-400" },
            { label: "Total Costs", value: fmt(totals.costs), color: "text-amber-400" },
            { label: "Total Profit", value: fmt(totals.profit), color: totals.profit >= 0 ? "text-green-400" : "text-destructive" },
          ].map(({ label, value, color }) => (
            <Card key={label} className="border-border">
              <CardContent className="py-4">
                <p className="text-xs text-muted-foreground mb-1">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Header + New */}
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold text-foreground">Event Profit Reports</h2>
        <Button size="sm" onClick={() => openNew()} className="gap-1.5">
          <Plus className="w-4 h-4" /> New Report
        </Button>
      </div>

      {/* Quick-create from upcoming events */}
      {events.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-2">Quick-add from upcoming events:</p>
          <div className="flex flex-wrap gap-2">
            {events.slice(0, 6).map((ev, i) => (
              <Button key={i} variant="outline" size="sm" className="text-xs gap-1.5" onClick={() => openNew(ev)}>
                <DollarSign className="w-3 h-3" />
                {ev.title?.slice(0, 24)}{ev.title?.length > 24 ? "…" : ""}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Report List */}
      {reports.length === 0 ? (
        <Card className="border-border">
          <CardContent className="py-16 text-center space-y-3">
            <DollarSign className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground text-sm">No reports yet. Add your first event profit report.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => {
            const { labor, totalCosts, profit, margin } = calcProfit(r);
            const d = r.event_date ? parseISO(r.event_date) : null;
            return (
              <Card key={r.id} className="border-border hover:border-primary/30 transition-colors">
                <CardContent className="py-4 px-5">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-foreground">{r.event_title}</p>
                        {r.guest_count > 0 && <Badge variant="secondary" className="text-xs">{r.guest_count} guests</Badge>}
                        <Badge
                          className={`text-xs ${profit >= 0 ? "bg-green-500/20 text-green-400 border-green-500/30" : "bg-destructive/20 text-destructive border-destructive/30"}`}
                          variant="outline"
                        >
                          {profit >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                          {fmt(profit)} ({margin.toFixed(1)}%)
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {d && isValid(d) ? format(d, "MMMM d, yyyy") : ""}
                        {r.event_location ? ` · ${r.event_location}` : ""}
                      </p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-sm">
                        <div>
                          <p className="text-xs text-muted-foreground">Revenue</p>
                          <p className="font-medium text-blue-400">{fmt(r.total_sales)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Food Cost</p>
                          <p className="font-medium">{fmt(r.food_cost)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Labor ({r.staff_hours || 0}h)</p>
                          <p className="font-medium">{fmt(labor)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Total Costs</p>
                          <p className="font-medium text-amber-400">{fmt(totalCosts)}</p>
                        </div>
                      </div>

                      {r.notes && <p className="text-xs text-muted-foreground mt-2 italic">{r.notes}</p>}
                    </div>

                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(r)}>
                        <Pencil className="w-4 h-4 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(r.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <BanquetReportDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        event={prefillEvent}
        existingReport={editingReport}
        onSaved={() => qc.invalidateQueries(["banquet-reports"])}
      />
    </div>
  );
}