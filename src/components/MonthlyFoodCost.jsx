import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { ShoppingCart, Link as LinkIcon } from "lucide-react";
import { Link } from "react-router-dom";

export default function MonthlyFoodCost() {
  const now = new Date();
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(now), "yyyy-MM-dd");
  const monthLabel = format(now, "MMMM yyyy");

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices-current-month"],
    queryFn: () => base44.entities.Invoice.list(),
  });

  // Filter invoices to current month
  const monthlyInvoices = invoices.filter((inv) => {
    const d = inv.date || inv.invoice_date || inv.created_date?.slice(0, 10);
    return d && d >= monthStart && d <= monthEnd;
  });

  const total = monthlyInvoices.reduce((sum, inv) => {
    const amt = parseFloat(inv.total_amount || inv.amount || inv.total || 0);
    return sum + (isNaN(amt) ? 0 : amt);
  }, 0);

  const count = monthlyInvoices.length;

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-primary" />
          <h2 className="font-heading font-semibold text-foreground">Food Cost — {monthLabel}</h2>
        </div>
        <Link to="/invoice-reader" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
          View Invoices <LinkIcon className="w-3 h-3" />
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
                ? "No invoices recorded this month"
                : `From ${count} invoice${count !== 1 ? "s" : ""} this month`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}