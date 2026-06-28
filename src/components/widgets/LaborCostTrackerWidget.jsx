import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

export default function LaborCostTrackerWidget() {
  const currentMonth = format(new Date(), "yyyy-MM");

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-month", currentMonth],
    queryFn: () => base44.entities.Schedule.filter({ week_start: { $gte: `${currentMonth}-01`, $lte: `${currentMonth}-31` } }),
  });

  const { data: dailySales = [] } = useQuery({
    queryKey: ["daily-sales-month-labor", currentMonth],
    queryFn: () => base44.entities.DailySales.filter({}),
  });

  const monthlyLaborCost = schedules.reduce((sum, sched) => {
    if (!sched.start_time || !sched.end_time) return sum;
    const [sh, sm] = sched.start_time.split(":").map(Number);
    const [eh, em] = sched.end_time.split(":").map(Number);
    const hours = Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
    const rate = sched.hourly_rate || 15;
    return sum + (hours * rate);
  }, 0);

  const monthlySales = dailySales.reduce((sum, sale) => sum + (sale.total_sales || 0), 0);
  const laborCostPct = monthlySales > 0 ? (monthlyLaborCost / monthlySales) * 100 : 0;

  const isOverBudget = laborCostPct > 25;

  return (
    <Card className="bg-card border-border h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <DollarSign className="w-4 h-4" />
          Labor Cost Tracker
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">This Month</span>
            <Link to="/labor-dashboard" className="text-xs text-primary hover:underline">View Details</Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Labor Cost</p>
              <p className="text-lg font-bold text-foreground">${monthlyLaborCost.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Sales</p>
              <p className="text-lg font-bold text-foreground">${monthlySales.toLocaleString()}</p>
            </div>
          </div>
          <div className="pt-2 border-t border-border">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Labor Cost %</span>
              <span className={`text-lg font-bold ${isOverBudget ? "text-destructive" : "text-primary"}`}>
                {laborCostPct.toFixed(1)}%
              </span>
            </div>
            {isOverBudget && (
              <div className="flex items-center gap-1 mt-2 text-xs text-destructive">
                <AlertCircle className="w-3 h-3" />
                <span>Above 25% target</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}