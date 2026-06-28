import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ReactMarkdown from "react-markdown";
import { X, Bot, Send, Loader2, BookOpen, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const QUICK_SEARCHES = [
  "How do we open the restaurant?",
  "What's our cleaning schedule?",
  "Walk me through the closing checklist",
  "What are our food safety procedures?",
  "How do we handle a customer complaint?",
];

export default function SOPMaxSearch({ open, onOpenChange, sops = [] }) {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState(null);
  const [relatedSOPs, setRelatedSOPs] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  async function search(q) {
    const question = q || query;
    if (!question.trim()) return;
    setLoading(true);
    setAnswer(null);
    setRelatedSOPs([]);

    const sopSummaries = sops.slice(0, 80).map(s =>
      `[ID:${s.id}] ${s.title} (${s.category}) — ${(s.content || "").slice(0, 300)}`
    ).join("\n\n");

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are Max, a knowledgeable restaurant operations assistant. Answer the following question using the SOP library below. Be concise and practical. After your answer, list the IDs of the 1-3 most relevant SOPs as JSON array in this exact format on the last line: RELATED_SOPS: ["id1","id2"]

Question: "${question}"

SOP Library:
${sopSummaries || "No SOPs available yet."}`,
      response_json_schema: null,
    });

    const text = typeof result === "string" ? result : (result?.answer || "");
    const relatedMatch = text.match(/RELATED_SOPS:\s*(\[.*?\])/);
    let cleanAnswer = text.replace(/RELATED_SOPS:.*$/s, "").trim();
    let ids = [];
    if (relatedMatch) {
      try { ids = JSON.parse(relatedMatch[1]); } catch {}
    }

    setAnswer(cleanAnswer);
    setRelatedSOPs(sops.filter(s => ids.includes(s.id)));
    setLoading(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-3 p-5 border-b border-border">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
            <Bot className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold">Ask Max</h2>
            <p className="text-xs text-muted-foreground">Search your SOP library with AI</p>
          </div>
          <button onClick={() => onOpenChange(false)} className="ml-auto">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Search input */}
        <div className="p-4 border-b border-border">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder="e.g. How do we open the bar?"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && search()}
              autoFocus
            />
            <Button onClick={() => search()} disabled={loading || !query.trim()} className="gap-2 shrink-0">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>

          {/* Quick searches */}
          {!answer && (
            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_SEARCHES.map(q => (
                <button key={q} onClick={() => { setQuery(q); search(q); }}
                  className="text-xs text-muted-foreground border border-border rounded-lg px-2.5 py-1 hover:border-primary/40 hover:text-foreground transition-colors">
                  {q}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading && (
            <div className="flex items-center gap-3 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-sm">Max is searching your SOPs…</span>
            </div>
          )}

          {answer && (
            <div className="space-y-4">
              <div className="bg-muted/30 border border-border rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Bot className="w-4 h-4 text-primary" />
                  <span className="text-xs font-semibold text-primary">Max</span>
                </div>
                <div className="prose prose-sm prose-invert max-w-none text-sm">
                  <ReactMarkdown>{answer}</ReactMarkdown>
                </div>
              </div>

              {relatedSOPs.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Related SOPs</p>
                  <div className="space-y-2">
                    {relatedSOPs.map(sop => (
                      <Link key={sop.id} to={`/sops/${sop.id}`} onClick={() => onOpenChange(false)}>
                        <div className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3 hover:border-primary/40 transition-colors group">
                          <div className="flex items-center gap-3">
                            <BookOpen className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-semibold group-hover:text-primary transition-colors">{sop.title}</p>
                              <p className="text-xs text-muted-foreground capitalize">{sop.category?.replace("_", " ")} · {sop.department_name || "General"}</p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={() => { setAnswer(null); setRelatedSOPs([]); setQuery(""); inputRef.current?.focus(); }}
                className="text-xs text-muted-foreground hover:text-foreground underline">
                Ask another question
              </button>
            </div>
          )}

          {!loading && !answer && (
            <div className="text-center py-8 text-muted-foreground">
              <Bot className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Ask Max anything about your restaurant procedures, recipes, or standards.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}