import { useState } from "react";
import { Sparkles, X, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * MaxTip — inline Max AI recommendation embedded in any page.
 * Props:
 *   context: string — describe what data is on screen (e.g. "labor cost is 34%, target is 28%")
 *   prompt: string — specific question Max should answer
 *   label: string — short header label (default "Max Insight")
 *   dismissKey: string — localStorage key to remember dismissal
 */
export default function MaxTip({ context, prompt, label = "Max Insight", dismissKey }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState(null);
  const [dismissed, setDismissed] = useState(
    dismissKey ? !!localStorage.getItem(`max_tip_dismissed_${dismissKey}`) : false
  );

  if (dismissed) return null;

  async function loadInsight() {
    if (insight) { setOpen(o => !o); return; }
    setOpen(true);
    setLoading(true);
    try {
      const fullPrompt = `You are Max, a concise restaurant operations AI advisor. 
Context: ${context}
Question: ${prompt}
Give a short, direct, actionable recommendation in 2-3 sentences. No fluff. Be specific with numbers when possible.`;
      const result = await base44.integrations.Core.InvokeLLM({ prompt: fullPrompt });
      setInsight(result);
    } catch {
      setInsight("Unable to load insight right now. Try again shortly.");
    }
    setLoading(false);
  }

  function dismiss() {
    if (dismissKey) localStorage.setItem(`max_tip_dismissed_${dismissKey}`, "1");
    setDismissed(true);
  }

  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${open ? "border-primary/40 bg-primary/5" : "border-primary/20 bg-primary/5 hover:border-primary/40"}`}>
      {/* Header row — always visible, click to expand */}
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="text-xs font-semibold text-primary flex-1">{label}</span>
        <button
          onClick={loadInsight}
          className="text-xs text-primary/80 hover:text-primary font-medium flex items-center gap-1 transition-colors"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : open ? <ChevronUp className="w-3 h-3" /> : "Ask Max"}
          {!loading && !open && <ChevronDown className="w-3 h-3" />}
        </button>
        <button onClick={dismiss} className="text-muted-foreground/50 hover:text-muted-foreground transition-colors ml-1">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Expanded insight */}
      {open && (
        <div className="px-3 pb-3">
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" /> Max is thinking...
            </div>
          ) : (
            <p className="text-xs text-foreground/80 leading-relaxed">{insight}</p>
          )}
        </div>
      )}
    </div>
  );
}