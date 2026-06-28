/**
 * PriceChangeAlerts
 * Detects when ingredient costs have changed vs the last recorded price
 * and shows an alert listing affected dish costings.
 * Pulls from Ingredient (current cost_per_unit) and DishCosting (ingredients field).
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useState } from "react";
import { AlertTriangle, TrendingUp, X, ChevronDown, ChevronUp, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

function parseDishIngredients(raw) {
  if (!raw) return [];
  try { return JSON.parse(raw); } catch {}
  // Try comma-split fallback
  return raw.split(",").map(s => ({ name: s.trim() }));
}

export default function PriceChangeAlerts() {
  const [dismissed, setDismissed] = useState(() => {
    try { return JSON.parse(localStorage.getItem("price_alert_dismissed") || "[]"); } catch { return []; }
  });
  const [expanded, setExpanded] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiInsight, setAiInsight] = useState("");
  const qc = useQueryClient();

  const { data: ingredients = [] } = useQuery({
    queryKey: ["ingredients-prices"],
    queryFn: () => base44.entities.Ingredient.list("name", 500),
  });

  const { data: dishes = [] } = useQuery({
    queryKey: ["dish-costings"],
    queryFn: () => base44.entities.DishCosting.list(),
  });

  // Find ingredients whose cost_per_unit has changed recently (> 5% vs last known)
  // We use the ingredient's notes field to store last_known_price as a simple heuristic
  // Real implementation would compare against purchase order history
  const priceChanges = ingredients
    .filter(i => {
      if (!i.cost_per_unit || !i.last_known_price) return false;
      const change = Math.abs((i.cost_per_unit - i.last_known_price) / i.last_known_price);
      return change >= 0.05; // 5% threshold
    })
    .filter(i => !dismissed.includes(i.id))
    .map(i => {
      const changePct = ((i.cost_per_unit - i.last_known_price) / i.last_known_price * 100).toFixed(1);
      const direction = i.cost_per_unit > i.last_known_price ? "up" : "down";

      // Find dishes that use this ingredient
      const affectedDishes = dishes.filter(d => {
        const ings = parseDishIngredients(d.ingredients);
        return ings.some(ing =>
          (ing.name || ing.ingredient || "").toLowerCase().includes(i.name.toLowerCase())
        );
      });

      return { ...i, changePct, direction, affectedDishes };
    });

  if (priceChanges.length === 0) return null;

  function dismiss(id) {
    const next = [...dismissed, id];
    setDismissed(next);
    localStorage.setItem("price_alert_dismissed", JSON.stringify(next));
  }

  async function getAiAnalysis() {
    setAnalyzing(true);
    const summary = priceChanges.map(p =>
      `${p.name}: price went ${p.direction} ${p.changePct}%, affects ${p.affectedDishes.map(d => d.dish_name).join(", ") || "no tracked dishes"}`
    ).join("\n");

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are Max, a restaurant AI. These ingredient prices changed recently:\n${summary}\n\nIn 3-4 concise bullet points, tell the manager: which dish prices need updating, estimated margin impact, and the most urgent action to take. Be specific with numbers.`,
    });
    setAiInsight(typeof result === "string" ? result : JSON.stringify(result));
    setAnalyzing(false);
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl overflow-hidden mb-4">
      <div className="flex items-center justify-between px-4 py-3 border-b border-amber-100">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-amber-600" />
          <span className="text-sm font-semibold text-amber-800">
            {priceChanges.length} Ingredient Price {priceChanges.length === 1 ? "Change" : "Changes"} Detected
          </span>
          <span className="text-xs text-amber-600">— dish margins may be affected</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setExpanded(e => !e)}
            className="text-xs text-amber-700 font-medium flex items-center gap-1 hover:text-amber-900"
          >
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {expanded ? "Collapse" : "Review"}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-4 space-y-3">
          {priceChanges.map(item => (
            <div key={item.id} className="flex items-start justify-between gap-3 p-3 bg-white rounded-xl border border-amber-100">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-gray-800">{item.name}</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    item.direction === "up"
                      ? "bg-red-100 text-red-700"
                      : "bg-green-100 text-green-700"
                  }`}>
                    {item.direction === "up" ? "↑" : "↓"} {Math.abs(item.changePct)}%
                  </span>
                  <span className="text-xs text-gray-500">
                    ${item.last_known_price?.toFixed(2)} → ${item.cost_per_unit?.toFixed(2)} / {item.unit}
                  </span>
                </div>
                {item.affectedDishes.length > 0 && (
                  <p className="text-xs text-amber-700 mt-1">
                    Affects: {item.affectedDishes.map(d => d.dish_name).join(", ")}
                  </p>
                )}
                {item.affectedDishes.length === 0 && (
                  <p className="text-xs text-gray-400 mt-1">No tracked dishes use this ingredient</p>
                )}
              </div>
              <button onClick={() => dismiss(item.id)} className="text-gray-400 hover:text-gray-600 shrink-0">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {/* Max AI Analysis */}
          <div className="mt-2">
            {aiInsight ? (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800 whitespace-pre-line">
                {aiInsight}
              </div>
            ) : (
              <button
                onClick={getAiAnalysis}
                disabled={analyzing}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-all"
              >
                {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {analyzing ? "Max is analyzing…" : "Ask Max for Impact Analysis"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}