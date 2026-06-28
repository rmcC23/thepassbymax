import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, Paperclip, ArrowRight, Zap, ChevronRight } from "lucide-react";
import NotificationBell from "./NotificationBell";
import VenueSwitcher from "./VenueSwitcher";
import { base44 } from "@/api/base44Client";

const SUGGESTED = [
  "What's driving labor variance this week?",
  "Where is food cost vs. target?",
  "Flag my top 3 operational risks",
  "Recommend schedule adjustments",
  "Summarize this week's performance",
];

export default function MaxOSTopBar() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const handleAsk = async (q) => {
    const text = q || query;
    if (!text.trim()) return;
    setLoading(true);
    setShowSuggestions(false);
    setResponse(null);
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Max — an Executive Restaurant Operating System. You are the combination of a Restaurant Consultant, Operations Director, Financial Analyst, and Executive Assistant.

Communication rules:
- Professional, intelligent, concise, confident
- Never say "How can I help?" — lead with insight or action
- Always suggest a next step
- Quantify whenever possible (%, $, hours)
- 2–4 sentences max for this quick-response context
- Be decisive, never hedge unnecessarily

Question from manager: "${text}"

Respond as Max:`,
      });
      setResponse(res);
    } catch {
      setResponse("Max is processing your request...");
    }
    setLoading(false);
    setQuery("");
  };

  return (
    <div
      className="fixed top-0 right-0 z-30 flex flex-col"
      style={{
        left: "218px",
        background: "rgba(5,11,30,0.92)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(56,189,248,0.1)",
      }}
    >
      {/* Main bar */}
      <div className="flex items-center gap-3 px-5 h-14">
        {/* Command input */}
        <div
          className="flex-1 flex items-center gap-3 px-4 py-2 rounded-xl relative"
          style={{ background: "rgba(56,189,248,0.06)", border: "1px solid rgba(56,189,248,0.15)" }}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" style={{ color: "#00E5FF" }} />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            onKeyDown={e => e.key === "Enter" && handleAsk()}
            placeholder="Ask Max — food cost, labor, scheduling, inventory…"
            className="flex-1 bg-transparent outline-none text-sm"
            style={{ color: "#E2F0FF", fontFamily: "Inter, sans-serif", caretColor: "#00E5FF" }}
          />
          {loading && (
            <div className="flex gap-1 shrink-0">
              {[0,1,2].map(i => (
                <span key={i} className="w-1 h-1 rounded-full animate-bounce" style={{ background: "#00E5FF", animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
          style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.15)", color: "rgba(148,185,230,0.6)" }}
          onMouseEnter={e => e.currentTarget.style.color = "#38BDF8"}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(148,185,230,0.6)"}
          onClick={() => navigate("/voice-assistant")}
          title="Voice"
        >
          <Mic className="w-3.5 h-3.5" />
        </button>
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
          style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.15)", color: "rgba(148,185,230,0.6)" }}
          onMouseEnter={e => e.currentTarget.style.color = "#38BDF8"}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(148,185,230,0.6)"}
          title="Attach"
        >
          <Paperclip className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => handleAsk()}
          disabled={!query.trim() || loading}
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all disabled:opacity-30"
          style={{ background: query.trim() ? "#00E5FF" : "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.3)", color: query.trim() ? "#050B1E" : "#00E5FF" }}
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        {/* Right utilities */}
        <div className="flex items-center gap-2 pl-2 border-l" style={{ borderColor: "rgba(56,189,248,0.1)" }}>
          <VenueSwitcher compact />
          <NotificationBell />
        </div>
      </div>

      {/* Suggested prompts */}
      {showSuggestions && !query && (
        <div className="flex items-center gap-2 px-5 pb-2 overflow-x-auto">
          {SUGGESTED.map((s, i) => (
            <button
              key={i}
              onMouseDown={() => handleAsk(s)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] whitespace-nowrap transition-all shrink-0"
              style={{
                background: "rgba(56,189,248,0.08)",
                border: "1px solid rgba(56,189,248,0.2)",
                color: "rgba(148,185,230,0.7)",
                fontFamily: "Inter, sans-serif"
              }}
            >
              <ChevronRight className="w-3 h-3" style={{ color: "#00E5FF" }} />
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Max response strip */}
      {response && (
        <div
          className="px-5 py-2.5 flex items-start gap-3 text-sm"
          style={{ background: "rgba(0,229,255,0.05)", borderTop: "1px solid rgba(0,229,255,0.1)" }}
        >
          <Zap className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#00E5FF" }} />
          <p className="flex-1" style={{ color: "#E2F0FF", fontFamily: "Inter, sans-serif", fontSize: "12px" }}>{response}</p>
          <button onClick={() => setResponse(null)} className="text-[10px] shrink-0" style={{ color: "rgba(148,185,230,0.4)" }}>✕</button>
        </div>
      )}
    </div>
  );
}