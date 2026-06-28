import { useMemo } from "react";
import { ShoppingCart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

export default function AutoOrderSuggestions({ ingredients }) {
  const suggestions = useMemo(() => {
    return ingredients
      .filter(i => {
        const belowPar = i.low_stock_threshold && i.quantity !== undefined && i.quantity <= i.low_stock_threshold;
        const outOfStock = !i.in_stock;
        return belowPar || outOfStock;
      })
      .map(i => {
        const suggestedQty = i.low_stock_threshold
          ? Math.max(i.low_stock_threshold * 2 - (i.quantity || 0), 1)
          : 1;
        const estimatedCost = suggestedQty * (i.cost_per_unit || 0);
        return { ...i, suggestedQty, estimatedCost, isOut: !i.in_stock };
      })
      .sort((a, b) => (b.isOut ? 1 : 0) - (a.isOut ? 1 : 0));
  }, [ingredients]);

  if (suggestions.length === 0) return null;

  const totalEstimated = suggestions.reduce((s, i) => s + i.estimatedCost, 0);

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div>
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-primary" /> Auto-Order Suggestions
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {suggestions.length} items need reordering · Est. ${totalEstimated.toFixed(2)}
          </p>
        </div>
        <Link to="/order-guide">
          <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs">
            Open Order Guide <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      </div>
      <div className="divide-y divide-border max-h-64 overflow-y-auto">
        {suggestions.map(item => (
          <div key={item.id} className="flex items-center justify-between px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                {item.isOut
                  ? <Badge variant="destructive" className="text-xs shrink-0">Out</Badge>
                  : <Badge className="text-xs shrink-0 bg-amber-500/20 text-amber-400 border-amber-500/30">Low</Badge>
                }
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                On hand: {item.quantity ?? 0} {item.unit} · Par: {item.low_stock_threshold ?? "—"}
                {item.supplier ? ` · ${item.supplier}` : ""}
              </p>
            </div>
            <div className="text-right shrink-0 ml-3">
              <p className="text-sm font-semibold text-foreground">Order {item.suggestedQty} {item.unit}</p>
              {item.estimatedCost > 0 && (
                <p className="text-xs text-muted-foreground">${item.estimatedCost.toFixed(2)}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}