import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { TrendingUp, Link as LinkIcon } from "lucide-react";
import { Link } from "react-router-dom";

function calcShiftHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

function CostStat({ label, pct, color }) {
  const textColor = {
    amber: "text-amber-600",
    blue: "text-blue-600",
    purple: "text-purple-600",
  }[color];

  return (
    <div className="text-center">
      <p className={`text-3xl font-bold ${pct > 0 ? textColor : "text-muted-foreground"}`}>
        {pct > 0 ? `${pct.toFixed(1)}%` : "—"}
      </p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

export default function MonthlyCostSnapshot() {
  const now = new Date();
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(now), "yyyy-MM-dd");
  const monthLabel = format(now, "MMMM yyyy");

  const { data: sales = [] } = useQuery({
    queryKey: ["daily-sales-month", monthStart],
    queryFn: () => base44.entities.DailySales.list(),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices-month-snapshot", monthStart],
    queryFn: () => base44.entities.Invoice.list(),
  });

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-month-snapshot", monthStart],
    queryFn: () => base44.entities.Schedule.list(),
  });

  // Revenue
  const monthRevenue = sales
    .filter((s) => s.date >= monthStart && s.date <= monthEnd)
    .reduce((sum, s) => sum + (parseFloat(s.total_sales) || 0), 0);

  // Food cost (invoices with cost_type Food)
  const foodCost = invoices
    .filter((inv) => {
      const d = inv.invoice_date || inv.date || inv.created_date?.slice(0, 10);
      return d && d >= monthStart && d <= monthEnd && inv.cost_type !== "Liquor";
    })
    .reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);

  // Liquor cost
  const liquorCost = invoices
    .filter((inv) => {
      const d = inv.invoice_date || inv.date || inv.created_date?.slice(0, 10);
      return d && d >= monthStart && d <= monthEnd && inv.cost_type === "Liquor";
    })
    .reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);

  // Labor cost (schedules in current month)
  const laborCost = schedules
    .filter((s) => !s.is_archived && s.date >= monthStart && s.date <= monthEnd)
    .reduce((sum, s) => sum + calcShiftHours(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);

  const foodPct = monthRevenue > 0 ? (foodCost / monthRevenue) * 100 : 0;
  const liquorPct = monthRevenue > 0 ? (liquorCost / monthRevenue) * 100 : 0;
  const laborPct = monthRevenue > 0 ? (laborCost / monthRevenue) * 100 : 0;

  return (
    <div className="bg-card border border-border rounded-2xl p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h2 className="font-heading font-semibold text-foreground">Cost % of Sales — {monthLabel}</h2>
        </div>
        <Link to="/profit-loss" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
          P&amp;L <LinkIcon className="w-3 h-3" />
        </Link>
      </div>

      <div className="flex justify-around">
        <CostStat label="Food Cost" pct={foodPct} color="amber" />
        <CostStat label="Liquor Cost" pct={liquorPct} color="blue" />
        <CostStat label="Labor Cost" pct={laborPct} color="purple" />
      </div>

      {monthRevenue === 0 && (
        <p className="text-xs text-muted-foreground text-center mt-3">
          Log daily sales to see cost percentages.
        </p>
      )}
    </div>
  );
}