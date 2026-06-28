import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { Building2, Users, DollarSign, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useState } from "react";

function calcShiftHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

function MetricCell({ label, value, sub, highlight }) {
  const colors = { red: "text-red-500", green: "text-green-600", amber: "text-amber-500", default: "text-foreground" };
  return (
    <div className="text-center">
      <p className={`text-xl font-bold ${colors[highlight] || colors.default}`}>{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function VenueReports() {
  const now = new Date();
  const [monthOffset, setMonthOffset] = useState(0);
  const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const monthStart = format(startOfMonth(target), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(target), "yyyy-MM-dd");
  const monthLabel = format(target, "MMMM yyyy");

  const { data: venues = [], isLoading: loadingVenues } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.filter({ is_active: true }),
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-all"],
    queryFn: () => base44.entities.Employee.list(),
  });

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-month-venues", monthStart],
    queryFn: () => base44.entities.Schedule.list("-date", 2000),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["timeentries-month-venues", monthStart],
    queryFn: () => base44.entities.TimeEntry.list("-date", 2000),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices-month-venues", monthStart],
    queryFn: () => base44.entities.Invoice.list("-invoice_date", 500),
  });

  // Build venue → employee name set map
  const venueEmployeeNames = {};
  employees.forEach(emp => {
    const vname = emp.venue_name;
    if (!vname) return;
    if (!venueEmployeeNames[vname]) venueEmployeeNames[vname] = new Set();
    venueEmployeeNames[vname].add(emp.full_name);
  });

  const monthSchedules = schedules.filter(s => s.date >= monthStart && s.date <= monthEnd && !s.is_archived);
  const monthEntries = timeEntries.filter(e => e.date >= monthStart && e.date <= monthEnd);
  const monthInvoices = invoices.filter(inv =>
    inv.invoice_date && inv.invoice_date >= monthStart && inv.invoice_date <= monthEnd
  );

  function venueStats(venue) {
    const empNames = venueEmployeeNames[venue.name] || new Set();
    const empCount = employees.filter(e => e.venue_name === venue.name && e.status === "Active").length;

    const vSchedules = monthSchedules.filter(s => empNames.has(s.employee_name));
    const vEntries = monthEntries.filter(e => empNames.has(e.employee_name));

    const projectedLabor = vSchedules.reduce((sum, s) =>
      sum + calcShiftHours(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);

    const actualLabor = vEntries.reduce((sum, e) => {
      if (!e.clock_in || !e.clock_out) return sum;
      const [ih, im] = e.clock_in.split(":").map(Number);
      const [oh, om] = e.clock_out.split(":").map(Number);
      const h = Math.max(0, (oh * 60 + om - (ih * 60 + im)) / 60);
      return sum + h * (e.hourly_rate || 0);
    }, 0);

    const projectedSales = vSchedules.reduce((sum, s) => sum + (s.projected_sales || 0), 0);

    // Invoices don't have venue — show global if only 1 venue, or note
    const foodInvoices = monthInvoices.filter(inv => ["Food", "Beverage"].includes(inv.category));
    const foodCost = venues.length === 1
      ? foodInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0)
      : null; // can't split invoices by venue without venue field

    const laborPct = projectedSales > 0 ? (actualLabor / projectedSales) * 100 : null;

    return { empCount, projectedLabor, actualLabor, projectedSales, foodCost, laborPct, vSchedules: vSchedules.length, vEntries: vEntries.length };
  }

  const allStats = venues.map(v => ({ venue: v, stats: venueStats(v) }));

  // Totals row
  const totals = allStats.reduce((acc, { stats }) => ({
    empCount: acc.empCount + stats.empCount,
    projectedLabor: acc.projectedLabor + stats.projectedLabor,
    actualLabor: acc.actualLabor + stats.actualLabor,
    projectedSales: acc.projectedSales + stats.projectedSales,
  }), { empCount: 0, projectedLabor: 0, actualLabor: 0, projectedSales: 0 });

  const totalLaborPct = totals.projectedSales > 0
    ? (totals.actualLabor / totals.projectedSales) * 100 : null;

  const globalFoodInvoices = monthInvoices.filter(inv => ["Food", "Beverage"].includes(inv.category));
  const globalFoodCost = globalFoodInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  const globalFoodPct = totals.projectedSales > 0
    ? (globalFoodCost / totals.projectedSales) * 100 : null;

  if (loadingVenues) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Venue Performance</h1>
          <p className="text-muted-foreground text-sm mt-1">Labor &amp; food cost across all locations</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMonthOffset(o => o - 1)} className="px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted transition-colors">←</button>
          <span className="px-4 py-1.5 rounded-lg bg-muted text-sm font-medium min-w-[140px] text-center">{monthLabel}</span>
          <button onClick={() => setMonthOffset(o => Math.min(0, o + 1))} disabled={monthOffset === 0} className="px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted disabled:opacity-40 transition-colors">→</button>
        </div>
      </div>

      {/* Global Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Active Staff", value: totals.empCount, icon: Users },
          { label: "Projected Sales", value: totals.projectedSales > 0 ? `$${totals.projectedSales.toFixed(0)}` : "—", icon: TrendingUp },
          { label: "Total Labor Cost", value: `$${totals.actualLabor.toFixed(0)}`, sub: totalLaborPct !== null ? `${totalLaborPct.toFixed(1)}% of sales` : "", icon: DollarSign },
          { label: "Food & Bev Cost", value: `$${globalFoodCost.toFixed(0)}`, sub: globalFoodPct !== null ? `${globalFoodPct.toFixed(1)}% of sales` : "", icon: DollarSign },
        ].map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
              {sub && <p className="text-xs text-muted-foreground/70">{sub}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Per-Venue Cards */}
      {venues.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Building2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground font-medium">No active venues found.</p>
          <p className="text-sm text-muted-foreground mt-1">Add venues and assign employees to see comparisons.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {allStats.map(({ venue, stats }) => {
            const laborDiff = stats.actualLabor - stats.projectedLabor;
            const laborHighlight = stats.laborPct === null ? "default" : stats.laborPct > 35 ? "red" : stats.laborPct > 28 ? "amber" : "green";
            return (
              <div key={venue.id} className="bg-card border border-border rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-heading font-semibold text-foreground">{venue.name}</h3>
                      <p className="text-xs text-muted-foreground">{venue.city}{venue.state ? `, ${venue.state}` : ""} · {venue.venue_type || "Venue"}</p>
                    </div>
                  </div>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Active</span>
                </div>

                <div className="grid grid-cols-4 gap-3 py-3 border-t border-b border-border">
                  <MetricCell label="Active Staff" value={stats.empCount} />
                  <MetricCell label="Proj. Sales" value={stats.projectedSales > 0 ? `$${stats.projectedSales.toFixed(0)}` : "—"} />
                  <MetricCell
                    label="Labor Cost"
                    value={`$${stats.actualLabor.toFixed(0)}`}
                    sub={stats.laborPct !== null ? `${stats.laborPct.toFixed(1)}%` : ""}
                    highlight={laborHighlight}
                  />
                  <MetricCell
                    label="Proj. Labor"
                    value={`$${stats.projectedLabor.toFixed(0)}`}
                    highlight={laborDiff > 0 ? "red" : laborDiff < 0 ? "green" : "default"}
                  />
                </div>

                {/* Status */}
                <div className="space-y-2">
                  {stats.projectedSales > 0 && stats.actualLabor > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Labor %</span>
                        <span className={stats.laborPct > 35 ? "text-red-500 font-medium" : stats.laborPct > 28 ? "text-amber-500 font-medium" : "text-green-600 font-medium"}>
                          {stats.laborPct?.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${stats.laborPct > 35 ? "bg-red-500" : stats.laborPct > 28 ? "bg-amber-500" : "bg-green-500"}`}
                          style={{ width: `${Math.min((stats.laborPct || 0) * 2, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {laborDiff > 0
                      ? <><TrendingUp className="w-3 h-3 text-red-500" /><span className="text-red-500 font-medium">${laborDiff.toFixed(0)} over projected labor</span></>
                      : laborDiff < 0
                      ? <><TrendingDown className="w-3 h-3 text-green-600" /><span className="text-green-600 font-medium">${Math.abs(laborDiff).toFixed(0)} under projected labor</span></>
                      : <><Minus className="w-3 h-3" /><span>No shift data yet</span></>
                    }
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {venues.length > 1 && (
        <p className="text-xs text-muted-foreground text-center">
          Note: Food &amp; beverage invoice costs are shown as a company-wide total. Assign venue fields to invoices for per-location breakdowns.
        </p>
      )}
    </div>
  );
}