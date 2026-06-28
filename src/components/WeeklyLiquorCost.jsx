import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { Wine, Link as LinkIcon } from "lucide-react";
import { Link } from "react-router-dom";

export default function WeeklyLiquorCost() {
  const now = new Date();
  const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekLabel = `${format(startOfWeek(now, { weekStartsOn: 1 }), "MMM d")} – ${format(endOfWeek(now, { weekStartsOn: 1 }), "MMM d")}`;

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices-liquor-week", weekStart],
    queryFn: () => base44.entities.Invoice.list(),
  });

  const weeklyLiquorInvoices = invoices.filter((inv) => {
    const d = inv.invoice_date || inv.date || inv.created_date?.slice(0, 10);
    return d && d >= weekStart && d <= weekEnd && inv.cost_type === "Liquor";
  });

  const total = weeklyLiquorInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);
  const count = weeklyLiquorInvoices.length;

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Wine className="w-4 h-4 text-primary" />
          <h2 className="font-heading font-semibold text-foreground">Liquor Cost — {weekLabel}</h2>
        </div>
        <Link to="/liquor-cost-dashboard" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
          View Details <LinkIcon className="w-3 h-3" />
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <div className="h-8 bg-muted rounded-xl animate-pulse w-1/2" />
          <div className="h-4 bg-muted rounded-xl animate-pulse w-1/4" />
        </div>
      ) : (
        <div className="flex items-end gap-6">
          <div>
            <p className="text-3xl font-bold text-foreground">
              ${total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {count === 0
                ? "No liquor invoices this week"
                : `From ${count} invoice${count !== 1 ? "s" : ""} this week`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}