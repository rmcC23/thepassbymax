/**
 * MaxConversationLog — Scrollable conversation history
 */
import { useEffect, useRef } from "react";
import { Zap, User } from "lucide-react";

export default function MaxConversationLog({ messages = [] }) {
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  if (messages.length === 0) return null;

  const INTENT_COLORS = {
    scheduling: "#38BDF8", meetings: "#A78BFA", sales: "#4ADE80",
    inventory: "#FB923C", labor: "#FACC15", reporting: "#00E5FF",
    marketing: "#F472B6", operations: "#34D399", general: "#94A3B8",
  };

  return (
    <div className="flex flex-col gap-3 px-2 max-h-64 overflow-y-auto" style={{ fontFamily: "Inter" }}>
      {messages.map((msg, i) => (
        <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
          {msg.role === "assistant" && (
            <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.2)" }}>
              <Zap className="w-3 h-3" style={{ color: "#00E5FF" }} />
            </div>
          )}
          <div className="max-w-[80%]">
            <div className={`rounded-2xl px-3 py-2 text-sm leading-relaxed ${
              msg.role === "user"
                ? "rounded-tr-sm"
                : "rounded-tl-sm"
            }`}
              style={{
                background: msg.role === "user"
                  ? "rgba(56,189,248,0.12)"
                  : "rgba(0,229,255,0.06)",
                border: msg.role === "user"
                  ? "1px solid rgba(56,189,248,0.2)"
                  : "1px solid rgba(0,229,255,0.12)",
                color: msg.role === "user" ? "#D8EAFF" : "#E2F0FF",
              }}>
              {msg.content}
            </div>
            {msg.intent && msg.role === "assistant" && (
              <span className="text-[9px] mt-0.5 px-1.5 py-0.5 rounded-full inline-block"
                style={{
                  color: INTENT_COLORS[msg.intent] || "#94A3B8",
                  background: `${INTENT_COLORS[msg.intent] || "#94A3B8"}15`,
                }}>
                {msg.intent}
              </span>
            )}
          </div>
          {msg.role === "user" && (
            <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: "rgba(56,189,248,0.1)", border: "1px solid rgba(56,189,248,0.2)" }}>
              <User className="w-3 h-3" style={{ color: "#38BDF8" }} />
            </div>
          )}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
}