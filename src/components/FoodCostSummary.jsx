import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { ArrowRight, UtensilsCrossed } from "lucide-react";

export default function FoodCostSummary() {
  const { data: dishCostings = [] } = useQuery({
    queryKey: ["dish-costings-home"],
    queryFn: () => base44.entities.DishCosting.list("-created_date", 50),
  });

  const withPrice = dishCostings.filter(d => d.suggested_price && d.cost_per_serving);
  const avgFoodCostPct = withPrice.length > 0
    ? withPrice.reduce((sum, d) => sum + (d.food_cost_pct || (d.cost_per_serving / d.suggested_price * 100)), 0) / withPrice.length
    : null;

  const totalCost = dishCostings.reduce((sum, d) => sum + (d.total_cost || 0), 0);
  const highCostDishes = dishCostings.filter(d => d.food_cost_pct > 35).length;

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <UtensilsCrossed className="w-4 h-4 text-primary" />
          <h2 className="font-heading font-semibold text-foreground">Food Cost Overview</h2>
        </div>
        <Link to="/dish-costing" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
          Manage <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {dishCostings.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">No dishes costed yet.</p>
          <Link to="/dish-costing" className="text-xs text-primary font-medium hover:underline mt-1 block">
            Add your first dish →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className={`text-2xl font-bold ${avgFoodCostPct !== null ? (avgFoodCostPct > 35 ? "text-red-500" : avgFoodCostPct > 28 ? "text-amber-500" : "text-green-600") : "text-foreground"}`}>
              {avgFoodCostPct !== null ? `${avgFoodCostPct.toFixed(1)}%` : "—"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Avg Food Cost %</p>
          </div>
          <div className="text-center border-x border-border">
            <p className="text-2xl font-bold text-foreground">{dishCostings.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Dishes Costed</p>
          </div>
          <div className="text-center">
            <p className={`text-2xl font-bold ${highCostDishes > 0 ? "text-red-500" : "text-green-600"}`}>
              {highCostDishes}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Over 35% Cost</p>
          </div>
        </div>
      )}

      {avgFoodCostPct !== null && (
        <div className={`mt-4 text-xs text-center px-3 py-1.5 rounded-full font-medium ${
          avgFoodCostPct > 35 ? "bg-red-100 text-red-600"
          : avgFoodCostPct > 28 ? "bg-amber-100 text-amber-600"
          : "bg-green-100 text-green-600"
        }`}>
          {avgFoodCostPct > 35 ? "Food costs are high — review your recipes"
            : avgFoodCostPct > 28 ? "Food costs are approaching target"
            : "Food costs are within target range"}
        </div>
      )}
    </div>
  );
}