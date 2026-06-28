import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Send, Loader2, CheckCircle2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

const STARTER_PROMPTS = [
  "What should I focus on in my first week?",
  "What are my overtime risks this week?",
  "How do I reduce labor cost percentage?",
  "What's a good opening checklist for a casual restaurant?",
];

export default function StepMax({ companyData, onComplete }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState("");
  const [asked, setAsked] = useState(false);

  const askMax = async (prompt) => {
    const q = prompt || input.trim();
    if (!q) return;
    setInput(q);
    setLoading(true);
    setResponse("");
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are Max, the AI operations assistant for The Pass — a restaurant management platform. 
${companyData?.name ? `Restaurant: ${companyData.name}` : ""}
${companyData?.cuisine_type ? `Cuisine: ${companyData.cuisine_type}` : ""}
${companyData?.size ? `Size: ${companyData.size}` : ""}

Respond in a friendly, practical, restaurant-operator tone. Be concise and actionable.

User question: ${q}`,
    });
    setResponse(typeof result === "string" ? result : "");
    setAsked(true);
    setLoading(false);
    // Mark max as used
    const manual = JSON.parse(localStorage.getItem("the_pass_setup_manual") || "{}");
    localStorage.setItem("the_pass_setup_manual", JSON.stringify({ ...manual, max_used: true }));
  };

  return (
    <div className="flex flex-col h-full space-y-5">
      {/* Intro */}
      <div className="text-center space-y-3 pt-2">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold">Meet Max</h2>
          <p className="text-muted-foreground text-sm mt-1">Your AI operations co-pilot. Max knows your restaurant, your team, and your goals.</p>
        </div>
      </div>

      {/* Starter prompts */}
      {!asked && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Ask Max anything</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {STARTER_PROMPTS.map(p => (
              <button key={p} onClick={() => askMax(p)}
                className="text-left text-xs px-3 py-2.5 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-all text-muted-foreground hover:text-foreground leading-relaxed">
                "{p}"
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Response */}
      {loading && (
        <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-xl p-4">
          <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
          <p className="text-sm text-muted-foreground">Max is thinking…</p>
        </div>
      )}
      {response && (
        <div className="bg-card border border-primary/20 rounded-xl p-4 flex-1 overflow-y-auto">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold text-primary">Max</p>
          </div>
          <div className="prose prose-sm prose-invert max-w-none text-foreground/90">
            <ReactMarkdown>{response}</ReactMarkdown>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2 shrink-0">
        <Input
          placeholder="Ask Max a question…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && askMax()}
          className="flex-1"
          disabled={loading}
        />
        <Button size="icon" onClick={() => askMax()} disabled={!input.trim() || loading} className="shrink-0">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>

      {/* Finish */}
      <Button
        onClick={() => onComplete()}
        className="w-full bg-emerald-600 hover:bg-emerald-700 gap-2"
      >
        <CheckCircle2 className="w-4 h-4" />
        {asked ? "Setup Complete — Go to Dashboard" : "Skip intro — Go to Dashboard"}
      </Button>
    </div>
  );
}