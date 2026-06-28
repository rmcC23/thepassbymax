import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UtensilsCrossed, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

export default function FoodCostTrackerWidget() {
  const currentMonth = format(new Date(), "yyyy-MM");

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices-food-cost", currentMonth],
    queryFn: () => base44.entities.Invoice.list("-invoice_date", 500),
  });

  const { data: dailySales = [] } = useQuery({
    queryKey: ["daily-sales-food-cost", currentMonth],
    queryFn: () => base44.entities.DailySales.list("-date", 365),
  });

  const foodInvoices = invoices.filter(inv => (inv.cost_type || "Food") === "Food" && (inv.invoice_date || "").startsWith(currentMonth));
  const monthlyFoodCost = foodInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  const monthlySales = dailySales.filter(s => (s.date || "").startsWith(currentMonth)).reduce((sum, sale) => sum + (sale.total_sales || 0), 0);
  const foodCostPct = monthlySales > 0 ? (monthlyFoodCost / monthlySales) * 100 : 0;

  const isOverBudget = foodCostPct > 30;

  return (
    <Card className="bg-card border-border h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <UtensilsCrossed className="w-4 h-4" />
          Food Cost Tracker
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">This Month</span>
            <Link to="/food-cost-dashboard" className="text-xs text-primary hover:underline">View Details</Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Food Cost</p>
              <p className="text-lg font-bold text-foreground">${monthlyFoodCost.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Sales</p>
              <p className="text-lg font-bold text-foreground">${monthlySales.toLocaleString()}</p>
            </div>
          </div>
          <div className="pt-2 border-t border-border">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Food Cost %</span>
              <span className={`text-lg font-bold ${isOverBudget ? "text-destructive" : "text-primary"}`}>
                {foodCostPct.toFixed(1)}%
              </span>
            </div>
            {isOverBudget && (
              <div className="flex items-center gap-1 mt-2 text-xs text-destructive">
                <AlertCircle className="w-3 h-3" />
                <span>Above 30% target</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}