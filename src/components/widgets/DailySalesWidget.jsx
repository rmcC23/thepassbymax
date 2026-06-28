import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { TrendingUp, Users, DollarSign } from "lucide-react";
import { format } from "date-fns";

export default function DailySalesWidget() {
  const todayStr = format(new Date(), "yyyy-MM-dd");

  const { data: todaySales } = useQuery({
    queryKey: ["daily-sales-today", todayStr],
    queryFn: () => base44.entities.DailySales.filter({ date: todayStr }),
  });

  const entry = todaySales?.[0];
  const totalSales = entry?.total_sales ?? 0;
  const covers = entry?.covers ?? 0;
  const avgCheck = entry?.avg_check ?? (covers > 0 ? totalSales / covers : 0);
  const foodSales = entry?.food_sales ?? 0;
  const beverageSales = entry?.beverage_sales ?? 0;
  const liquorSales = entry?.liquor_sales ?? 0;

  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-green-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Daily Sales</p>
            <p className="text-xs text-muted-foreground">{format(new Date(), "MMM d, yyyy")}</p>
          </div>
        </div>
        <Link to="/daily-sales" className="text-xs text-primary hover:underline">View All</Link>
      </div>

      <div className="text-center py-2">
        <p className="text-3xl font-bold text-foreground">${totalSales.toLocaleString()}</p>
        <p className="text-xs text-muted-foreground mt-1">Total Revenue</p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-muted/50 rounded-lg p-2">
          <p className="text-xs text-muted-foreground">Covers</p>
          <p className="text-sm font-semibold text-foreground">{covers}</p>
        </div>
        <div className="bg-muted/50 rounded-lg p-2">
          <p className="text-xs text-muted-foreground">Avg Check</p>
          <p className="text-sm font-semibold text-foreground">${avgCheck.toFixed(0)}</p>
        </div>
        <div className="bg-muted/50 rounded-lg p-2">
          <p className="text-xs text-muted-foreground">Liquor</p>
          <p className="text-sm font-semibold text-foreground">${liquorSales.toLocaleString()}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Food</span>
          <span className="text-foreground font-medium">${foodSales.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Beverage</span>
          <span className="text-foreground font-medium">${beverageSales.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Liquor</span>
          <span className="text-foreground font-medium">${liquorSales.toLocaleString()}</span>
        </div>
      </div>

      {!entry && (
        <p className="text-xs text-muted-foreground text-center">No sales recorded today</p>
      )}
    </div>
  );
}