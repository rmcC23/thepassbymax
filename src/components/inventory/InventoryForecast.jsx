import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Sparkles, TrendingUp, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function InventoryForecast({ ingredients }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const runForecast = async () => {
    setLoading(true);
    setResult(null);
    const summary = ingredients.slice(0, 40).map(i => ({
      name: i.name,
      qty: i.quantity,
      unit: i.unit,
      cost: i.cost_per_unit,
      lowThreshold: i.low_stock_threshold,
      inStock: i.in_stock,
    }));

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a restaurant inventory analyst. Based on the following inventory snapshot, provide:
1. Top 3 cost variance risks (items that may be causing over-spend)
2. Top 3 items at risk of running out soon
3. 2-3 supply chain optimization tips (e.g. consolidate orders, switch vendors, adjust par levels)

Inventory data:
${JSON.stringify(summary, null, 2)}

Respond in JSON format.`,
      response_json_schema: {
        type: "object",
        properties: {
          cost_variance_risks: {
            type: "array",
            items: { type: "object", properties: { item: { type: "string" }, reason: { type: "string" }, recommendation: { type: "string" } } }
          },
          runout_risks: {
            type: "array",
            items: { type: "object", properties: { item: { type: "string" }, urgency: { type: "string" }, recommendation: { type: "string" } } }
          },
          supply_chain_tips: {
            type: "array",
            items: { type: "string" }
          }
        }
      }
    });
    setResult(res);
    setLoading(false);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" /> AI Forecast & Analysis
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">Smart cost variance, runout risks & supply chain tips</p>
        </div>
        <Button size="sm" className="rounded-xl gap-2" onClick={runForecast} disabled={loading || ingredients.length === 0}>
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <TrendingUp className="w-3.5 h-3.5" />}
          {loading ? "Analyzing…" : "Run Analysis"}
        </Button>
      </div>

      {result && (
        <div className="space-y-4">
          {result.cost_variance_risks?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Cost Variance Risks
              </p>
              <div className="space-y-2">
                {result.cost_variance_risks.map((r, i) => (
                  <div key={i} className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3">
                    <p className="text-sm font-medium text-foreground">{r.item}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{r.reason}</p>
                    <p className="text-xs text-amber-400 mt-1">→ {r.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.runout_risks?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-destructive uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Runout Risks
              </p>
              <div className="space-y-2">
                {result.runout_risks.map((r, i) => (
                  <div key={i} className="bg-destructive/5 border border-destructive/20 rounded-xl p-3">
                    <p className="text-sm font-medium text-foreground">{r.item} <span className="text-xs text-destructive ml-1">{r.urgency}</span></p>
                    <p className="text-xs text-muted-foreground mt-0.5">{r.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.supply_chain_tips?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-green-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Supply Chain Tips
              </p>
              <ul className="space-y-1.5">
                {result.supply_chain_tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-green-400 shrink-0 mt-0.5">•</span> {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}