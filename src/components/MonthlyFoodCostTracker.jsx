import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { ArrowRight, Receipt } from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";

const FOOD_CATEGORIES = ["Food", "Beverage"];

export default function MonthlyFoodCostTracker() {
  const now = new Date();
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(now), "yyyy-MM-dd");
  const monthLabel = format(now, "MMMM yyyy");

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices-month", monthStart],
    queryFn: () => base44.entities.Invoice.list("-invoice_date", 200),
  });

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-month", monthStart],
    queryFn: () => base44.entities.Schedule.list("-date", 500),
  });

  const monthlyFoodInvoices = invoices.filter(inv =>
    inv.invoice_date && inv.invoice_date >= monthStart && inv.invoice_date <= monthEnd
    && FOOD_CATEGORIES.includes(inv.category)
  );

  const monthlyAllInvoices = invoices.filter(inv =>
    inv.invoice_date && inv.invoice_date >= monthStart && inv.invoice_date <= monthEnd
  );

  const foodCostTotal = monthlyFoodInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  const totalInvoiced = monthlyAllInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

  const monthlyProjectedSales = schedules
    .filter(s => s.date >= monthStart && s.date <= monthEnd && !s.is_archived && s.projected_sales)
    .reduce((sum, s) => sum + (s.projected_sales || 0), 0);

  const foodCostPct = monthlyProjectedSales > 0
    ? (foodCostTotal / monthlyProjectedSales) * 100
    : null;

  const barWidth = foodCostPct !== null ? Math.min(foodCostPct * 2, 100) : 0;
  const barColor = foodCostPct === null ? "bg-muted"
    : foodCostPct > 35 ? "bg-red-500"
    : foodCostPct > 28 ? "bg-amber-500"
    : "bg-green-500";

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-primary" />
          <h2 className="font-heading font-semibold text-foreground">Monthly Food Cost</h2>
          <span className="text-xs text-muted-foreground font-medium">{monthLabel}</span>
        </div>
        <Link to="/invoice-reader" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
          Invoices <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <p className="text-2xl font-bold text-foreground">${foodCostTotal.toFixed(0)}</p>
          <p className="text-xs text-muted-foreground mt-1">Food &amp; Bev Invoiced</p>
        </div>
        <div className="text-center border-x border-border">
          <p className="text-2xl font-bold text-foreground">
            {monthlyProjectedSales > 0 ? `$${monthlyProjectedSales.toFixed(0)}` : "—"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Projected Sales</p>
        </div>
        <div className="text-center">
          <p className={`text-2xl font-bold ${foodCostPct === null ? "text-foreground" : foodCostPct > 35 ? "text-red-500" : foodCostPct > 28 ? "text-amber-500" : "text-green-600"}`}>
            {foodCostPct !== null ? `${foodCostPct.toFixed(1)}%` : "—"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Food Cost %</p>
        </div>
      </div>

      {foodCostPct !== null && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0%</span>
            <span className="text-amber-500 font-medium">Target: 28–32%</span>
            <span>50%+</span>
          </div>
          <div className="h-2.5 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
        </div>
      )}

      {foodCostPct !== null ? (
        <div className={`text-xs text-center px-3 py-1.5 rounded-full font-medium ${
          foodCostPct > 35 ? "bg-red-100 text-red-600"
          : foodCostPct > 28 ? "bg-amber-100 text-amber-600"
          : "bg-green-100 text-green-600"
        }`}>
          {foodCostPct > 35
            ? `Food cost is ${(foodCostPct - 32).toFixed(1)}% above target — review invoices`
            : foodCostPct > 28
            ? "Food cost approaching target ceiling"
            : `On track — ${(28 - foodCostPct).toFixed(1)}% below upper target`}
        </div>
      ) : monthlyFoodInvoices.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center">
          Scan food &amp; beverage invoices this month to track costs.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground text-center">
          Add projected sales to your schedule to calculate food cost %.
        </p>
      )}

      {totalInvoiced > foodCostTotal && (
        <p className="text-xs text-muted-foreground text-center">
          + ${(totalInvoiced - foodCostTotal).toFixed(0)} in other invoices (supplies, equipment, services) this month
        </p>
      )}
    </div>
  );
}