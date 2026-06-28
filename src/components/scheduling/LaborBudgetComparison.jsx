import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { TrendingUp, AlertCircle } from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";

const COLORS = {
  actual: "hsl(var(--primary))",
  budget: "hsl(var(--chart-2))",
  over: "hsl(var(--destructive))",
};

export default function LaborBudgetComparison() {
  const now = new Date();
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(now), "yyyy-MM-dd");
  const currentMonth = format(now, "yyyy-MM");

  // Fetch actual labor costs from schedules
  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-labor-budget", monthStart],
    queryFn: () => base44.entities.Schedule.filter({ 
      week_start: monthStart,
      is_archived: false 
    }),
  });

  // Fetch budget targets
  const { data: budgets = [] } = useQuery({
    queryKey: ["budget-targets", currentMonth],
    queryFn: () => base44.entities.BudgetTarget.filter({ month_key: currentMonth }),
  });

  // Fetch daily sales for percentage calculation (entire month)
  const { data: dailySales = [] } = useQuery({
    queryKey: ["daily-sales-labor-budget", currentMonth],
    queryFn: () => base44.entities.DailySales.filter({}),
  });

  // Filter to current month
  const monthDailySales = dailySales.filter(sale => {
    const saleDate = new Date(sale.date);
    return saleDate >= startOfMonth(now) && saleDate <= endOfMonth(now);
  });

  // Calculate actual labor cost
  const actualLaborCost = schedules.reduce((acc, schedule) => {
    const [startHour, startMin] = (schedule.start_time || "0:00").split(":").map(Number);
    const [endHour, endMin] = (schedule.end_time || "0:00").split(":").map(Number);
    const hours = Math.max(0, (endHour * 60 + endMin - (startHour * 60 + startMin)) / 60);
    return acc + (hours * (schedule.hourly_rate || 0));
  }, 0);

  // Get budget data
  const budget = budgets[0];
  const laborBudget = budget?.labor_cost_budget || 0;
  const laborBudgetPct = budget?.target_labor_cost_pct || 25;
  const totalRevenue = monthDailySales.reduce((acc, sale) => acc + (sale.total_sales || 0), 0);
  const calculatedBudget = totalRevenue > 0 ? (totalRevenue * laborBudgetPct / 100) : laborBudget;

  // Calculate variance
  const variance = actualLaborCost - calculatedBudget;
  const variancePct = calculatedBudget > 0 ? ((variance / calculatedBudget) * 100) : 0;
  const isOverBudget = variance > 0;

  // Prepare chart data
  const chartData = [
    {
      name: "Labor Cost",
      actual: Math.round(actualLaborCost),
      budget: Math.round(calculatedBudget),
    },
  ];

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <CardTitle>Labor Cost vs Budget</CardTitle>
          </div>
          {isOverBudget && (
            <div className="flex items-center gap-1 text-destructive text-xs">
              <AlertCircle className="w-3 h-3" />
              <span>Over Budget</span>
            </div>
          )}
        </div>
        <CardDescription>
          {format(now, "MMMM yyyy")} • Real-time comparison
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Metrics */}
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Actual</p>
            <p className="text-2xl font-bold text-primary">${actualLaborCost.toFixed(0)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Budget</p>
            <p className="text-2xl font-bold" style={{ color: COLORS.budget }}>${calculatedBudget.toFixed(0)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Variance</p>
            <p className={`text-2xl font-bold ${isOverBudget ? "text-destructive" : "text-green-600"}`}>
              {isOverBudget ? "+" : ""}{variance.toFixed(0)}
            </p>
            <p className="text-xs text-muted-foreground">
              {isOverBudget ? "+" : ""}{variancePct.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} barCategoryGap="40%">
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="name" 
                className="text-xs"
                tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
              />
              <YAxis 
                className="text-xs"
                tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                tickFormatter={(value) => `$${value}`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
                formatter={(value, name) => [`$${value}`, name === 'actual' ? 'Actual' : 'Budget']}
              />
              <Bar 
                dataKey="budget" 
                name="Budget" 
                fill={COLORS.budget}
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="actual" 
                name="Actual" 
                fill={isOverBudget ? COLORS.over : COLORS.actual}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Additional Info */}
        <div className="pt-3 border-t border-border">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Budget Target: {laborBudgetPct}% of revenue</span>
            <span className="text-muted-foreground">
              {schedules.length} shifts • ${totalRevenue.toFixed(0)} revenue
            </span>
          </div>
        </div>

        {!budget && (
          <div className="mt-3 p-3 bg-muted/50 rounded-lg border border-border">
            <p className="text-xs text-muted-foreground">
              💡 Set budget targets in the Budget Tracker to see comparisons
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}