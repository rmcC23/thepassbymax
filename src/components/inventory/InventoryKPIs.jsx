import { useMemo } from "react";
import { TrendingDown, AlertTriangle, DollarSign, Package, BarChart2 } from "lucide-react";

export default function InventoryKPIs({ ingredients }) {
  const stats = useMemo(() => {
    const total = ingredients.length;
    const inStock = ingredients.filter(i => i.in_stock).length;
    const lowStock = ingredients.filter(i => i.in_stock && i.low_stock_threshold && i.quantity <= i.low_stock_threshold).length;
    const outOfStock = ingredients.filter(i => !i.in_stock).length;
    const totalValue = ingredients.reduce((sum, i) => sum + ((i.quantity || 0) * (i.cost_per_unit || 0)), 0);
    const avgCostPerUnit = ingredients.filter(i => i.cost_per_unit).length > 0
      ? ingredients.reduce((sum, i) => sum + (i.cost_per_unit || 0), 0) / ingredients.filter(i => i.cost_per_unit).length
      : 0;

    return { total, inStock, lowStock, outOfStock, totalValue, avgCostPerUnit };
  }, [ingredients]);

  const kpis = [
    {
      label: "Total Items",
      value: stats.total,
      icon: Package,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "In Stock",
      value: stats.inStock,
      icon: BarChart2,
      color: "text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: "Low Stock",
      value: stats.lowStock,
      icon: AlertTriangle,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      alert: stats.lowStock > 0,
    },
    {
      label: "Out of Stock",
      value: stats.outOfStock,
      icon: TrendingDown,
      color: "text-destructive",
      bg: "bg-destructive/10",
      alert: stats.outOfStock > 0,
    },
    {
      label: "Inventory Value",
      value: `$${stats.totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: "text-primary",
      bg: "bg-primary/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.label}
            className={`bg-card border ${kpi.alert ? "border-amber-500/30" : "border-border"} rounded-2xl p-4 flex flex-col gap-2`}
          >
            <div className={`w-8 h-8 rounded-lg ${kpi.bg} flex items-center justify-center`}>
              <Icon className={`w-4 h-4 ${kpi.color}`} />
            </div>
            <p className="text-xl font-bold text-foreground">{kpi.value}</p>
            <p className="text-xs text-muted-foreground">{kpi.label}</p>
          </div>
        );
      })}
    </div>
  );
}