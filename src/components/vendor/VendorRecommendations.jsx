import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Sparkles, Check, X, Loader2, ChevronDown, ChevronUp, TrendingDown, ShoppingCart, FileText, Zap } from "lucide-react";

const TYPE_CONFIG = {
  switch_vendor:      { icon: TrendingDown, color: "#4ADE80",  label: "Switch Vendor" },
  order_quantity:     { icon: ShoppingCart, color: "#00E5FF",  label: "Order Quantity" },
  contract:           { icon: FileText,     color: "#FACC15",  label: "Contract Opportunity" },
  consolidate:        { icon: Zap,          color: "#A78BFA",  label: "Consolidate Orders" },
};

function RecommendationCard({ rec, onApprove, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = TYPE_CONFIG[rec.type] || TYPE_CONFIG.switch_vendor;
  const Icon = cfg.icon;

  return (
    <div className="rounded-2xl overflow-hidden transition-all" style={{ border: `1px solid ${cfg.color}22`, background: `${cfg.color}05` }}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${cfg.color}15` }}>
            <Icon className="w-4 h-4" style={{ color: cfg.color }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
                style={{ background: `${cfg.color}15`, color: cfg.color }}>{cfg.label}</span>
              {rec.monthly_savings > 0 && (
                <span className="text-[10px] font-bold" style={{ color: "#4ADE80" }}>
                  Save ${rec.monthly_savings?.toFixed(0)}/mo
                </span>
              )}
            </div>
            <p className="text-sm font-semibold mt-1.5" style={{ color: "#E2F0FF" }}>{rec.title}</p>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "rgba(148,185,230,0.55)" }}>{rec.summary}</p>
          </div>
        </div>

        {/* Details toggle */}
        {rec.details && (
          <button onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1 mt-3 text-[10px] font-semibold ml-12"
            style={{ color: "rgba(148,185,230,0.4)" }}>
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {expanded ? "Less detail" : "More detail"}
          </button>
        )}
        {expanded && rec.details && (
          <div className="mt-3 ml-12 p-3 rounded-xl text-xs leading-relaxed"
            style={{ background: "rgba(255,255,255,0.03)", color: "rgba(148,185,230,0.65)", border: "1px solid rgba(56,189,248,0.08)" }}>
            {rec.details}
          </div>
        )}

        {/* Actions */}
        {rec.status === "pending" && (
          <div className="flex gap-2 mt-3 ml-12">
            <button onClick={() => onApprove(rec)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all hover:scale-[1.02]"
              style={{ background: "linear-gradient(135deg, #4ADE80, #22c55e)", color: "#050B1E" }}>
              <Check className="w-3.5 h-3.5" /> Approve
            </button>
            <button onClick={() => onDismiss(rec)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
              style={{ background: "rgba(255,255,255,0.04)", color: "rgba(148,185,230,0.5)", border: "1px solid rgba(56,189,248,0.1)" }}>
              <X className="w-3.5 h-3.5" /> Dismiss
            </button>
          </div>
        )}
        {rec.status === "approved" && (
          <div className="flex items-center gap-1.5 mt-3 ml-12 text-xs font-semibold" style={{ color: "#4ADE80" }}>
            <Check className="w-3.5 h-3.5" /> Approved
          </div>
        )}
        {rec.status === "dismissed" && (
          <div className="flex items-center gap-1.5 mt-3 ml-12 text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>
            <X className="w-3.5 h-3.5" /> Dismissed
          </div>
        )}
      </div>
    </div>
  );
}

export default function VendorRecommendations({ vendors }) {
  const qc = useQueryClient();
  const [generating, setGenerating] = useState(false);

  const { data: dbRecs = [] } = useQuery({
    queryKey: ["vendor-recommendations"],
    queryFn: () => base44.entities.VendorRecommendation.list("-created_date", 50),
  });

  const recommendations = dbRecs;
  const setRecommendations = () => {}; // legacy compat - now uses DB

  async function generateRecommendations() {
    if (vendors.length === 0) return;
    setGenerating(true);

    try {
      // Build vendor summary for Max
      const vendorSummary = vendors.map(v => {
        let items = [];
        try { items = v.price_items ? JSON.parse(v.price_items) : []; } catch {}
        return {
          name: v.name,
          item_count: items.length,
          avg_price: items.length > 0 ? (items.reduce((s, i) => s + (i.unit_price || 0), 0) / items.length).toFixed(2) : 0,
          top_items: items.slice(0, 10).map(i => ({ name: i.normalized_name || i.product_name, price: i.unit_price, unit: i.unit })),
        };
      });

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Max, a restaurant AI. Analyze these vendors and generate 6 specific, actionable food cost reduction recommendations for a restaurant manager.

Vendors: ${JSON.stringify(vendorSummary)}

For each recommendation, be specific about which vendor, which product, and exact dollar savings.
Focus on: vendor switching opportunities, optimal order quantities, contract negotiations, order consolidation.`,
        response_json_schema: {
          type: "object",
          properties: {
            recommendations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string", enum: ["switch_vendor", "order_quantity", "contract", "consolidate"] },
                  title: { type: "string" },
                  summary: { type: "string" },
                  details: { type: "string" },
                  monthly_savings: { type: "number" },
                }
              }
            }
          }
        }
      });

      const recs = result?.recommendations || [];
      // Delete old pending recs before saving new ones
      const oldPending = dbRecs.filter(r => r.status === "pending");
      await Promise.all(oldPending.map(r => base44.entities.VendorRecommendation.delete(r.id)));
      // Save new recs to DB
      await Promise.all(recs.map(r => base44.entities.VendorRecommendation.create({
        ...r,
        status: "pending",
        generated_at: new Date().toISOString(),
        vendor_names: vendors.map(v => v.name).join(", "),
      })));
      qc.invalidateQueries({ queryKey: ["vendor-recommendations"] });
    } catch (e) {
      console.error(e);
    }
    setGenerating(false);
  }

  async function approve(rec) {
    await base44.entities.VendorRecommendation.update(rec.id, { status: "approved" });
    qc.invalidateQueries({ queryKey: ["vendor-recommendations"] });
  }

  async function dismiss(rec) {
    await base44.entities.VendorRecommendation.update(rec.id, { status: "dismissed" });
    qc.invalidateQueries({ queryKey: ["vendor-recommendations"] });
  }

  const pending = recommendations.filter(r => r.status === "pending");
  const approved = recommendations.filter(r => r.status === "approved");

  return (
    <div>
      {/* Header action */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>
            {pending.length} pending · {approved.length} approved
          </p>
          <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>
            Approve with one click to implement savings
          </p>
        </div>
        <button onClick={generateRecommendations} disabled={generating || vendors.length === 0}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40 hover:scale-[1.02]"
          style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.15), rgba(167,139,250,0.15))", border: "1px solid rgba(0,229,255,0.3)", color: "#00E5FF" }}>
          {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {generating ? "Max is analyzing…" : "Generate Recommendations"}
        </button>
      </div>

      {recommendations.length === 0 ? (
        <div className="text-center py-12 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
          <Sparkles className="w-8 h-8 mx-auto mb-3" style={{ color: "rgba(148,185,230,0.25)" }} />
          <p className="text-sm font-semibold mb-1" style={{ color: "rgba(148,185,230,0.5)" }}>No recommendations yet</p>
          <p className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>
            {vendors.length === 0 ? "Connect at least one vendor first" : "Click 'Generate Recommendations' to let Max analyze your vendors"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {recommendations.map(rec => (
            <RecommendationCard key={rec.id} rec={rec} onApprove={approve} onDismiss={dismiss} />
          ))}
        </div>
      )}
    </div>
  );
}