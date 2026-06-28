import { useState, useEffect, useRef } from "react";
import { Pencil, Mic, ArrowRight, Zap, Square } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { getAvatarById } from "@/lib/avatarRegistry";
import { speakWithMax, stopMax, getMaxVoiceEngine } from "@/lib/maxVoiceEngine";
import MaxVoiceAssistant from "@/components/voice/MaxVoiceAssistant";

// ── Avatar display with holographic animations ─────────────────────
function AvatarDisplay({ avatarId }) {
  const av = getAvatarById(avatarId);
  const s = 160;

  switch (avatarId) {
    // ── VISION: Floating orb — Apple Vision Pro inspired ──
    case "vision": {
      const a = "#E2E8F0";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full animate-pulse" style={{ background: "radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)", animationDuration: "4s" }} />
          <div className="absolute rounded-full border animate-pulse" style={{ inset: 20, borderColor: "rgba(226,232,240,0.2)", animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-pulse" style={{ inset: 42, borderColor: "rgba(226,232,240,0.1)", animationDuration: "5s", animationDelay: "1s" }} />
          {[0, 72, 144, 216, 288].map((deg, i) => (
            <div key={i} className="absolute w-1 h-1 rounded-full animate-pulse" style={{ background: "rgba(255,255,255,0.5)", top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(${s * 0.44}px) translateY(-50%)`, animationDuration: `${2.5 + i * 0.4}s` }} />
          ))}
        </div>
      );
    }

    // ── COMMAND: Tactical command center AI ──
    case "command": {
      const a = "#38BDF8";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}30`, animationDuration: "8s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 14, borderColor: "transparent", borderBottomColor: a, borderLeftColor: `${a}40`, animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border" style={{ inset: 28, borderColor: `${a}25`, borderStyle: "dashed" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 40, borderColor: "transparent", borderTopColor: `${a}80`, animationDuration: "3s" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 52, background: `radial-gradient(circle, ${a}50 0%, ${a}18 50%, transparent 100%)`, animationDuration: "2s" }} />
          {[0, 90, 180, 270].map(deg => (
            <div key={deg} className="absolute w-2 h-2 rounded-full" style={{ background: a, boxShadow: `0 0 8px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)` }} />
          ))}
        </div>
      );
    }

    // ── ANALYST: Data visualization rings ──
    case "analyst": {
      const a = "#4ADE80";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}30`, animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 14, borderColor: "transparent", borderBottomColor: a, borderLeftColor: `${a}25`, animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border" style={{ inset: 28, borderColor: `${a}20`, borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 44, background: `radial-gradient(circle, ${a}45 0%, ${a}10 60%, transparent 100%)`, animationDuration: "2s" }} />
          {[0, 90, 180, 270].map((deg, i) => (
            <div key={i} className="absolute rounded-sm" style={{ width: 5, height: 10 + i * 4, background: a, boxShadow: `0 0 5px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)` }} />
          ))}
        </div>
      );
    }

    // ── CHEF: Culinary intelligence styling ──
    case "chef": {
      const a = "#FF4D7A";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}30`, animationDuration: "5s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 14, borderColor: "transparent", borderBottomColor: `${a}80`, animationDuration: "8s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border animate-pulse" style={{ inset: 28, borderColor: `${a}30`, animationDuration: "2s" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 46, background: `radial-gradient(circle, ${a}45 0%, ${a}15 60%, transparent 100%)`, animationDuration: "2.5s" }} />
          {[0, 72, 144, 216, 288].map(deg => (
            <div key={deg} className="absolute w-1.5 h-1.5 rounded-full" style={{ background: a, boxShadow: `0 0 6px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)` }} />
          ))}
        </div>
      );
    }

    // ── AURORA / HOSPITALITY: Warm hospitality energy ──
    case "hospitality": {
      const a = "#C084FC";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}40`, animationDuration: "6s" }} />
          <div className="absolute rounded-full border animate-pulse" style={{ inset: 16, borderColor: `${a}25`, animationDuration: "2s" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 36, background: `radial-gradient(circle, ${a}40 0%, rgba(244,63,94,0.2) 50%, transparent 100%)`, animationDuration: "3s" }} />
          {[0, 60, 120, 180, 240, 300].map(deg => (
            <div key={deg} className="absolute w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: a, boxShadow: `0 0 6px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)`, animationDuration: "2s" }} />
          ))}
        </div>
      );
    }

    // ── NEO: Friendly robot mascot ──
    case "neo": {
      const a = "#38BDF8";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border animate-pulse" style={{ borderColor: `${a}30`, animationDuration: "2.5s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 12, borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}20`, animationDuration: "7s" }} />
          <div className="absolute rounded-full" style={{ inset: "38%", background: `radial-gradient(circle, ${a}18 0%, transparent 100%)` }} />
        </div>
      );
    }

    // ── ENTERPRISE: Holographic OS ──
    case "enterprise": {
      const a = "#00E5FF";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}25`, animationDuration: "10s" }} />
          <div className="absolute rounded-full border-2 animate-spin" style={{ inset: 12, borderColor: "transparent", borderBottomColor: a, borderLeftColor: `${a}35`, animationDuration: "6s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 26, borderColor: "transparent", borderTopColor: `${a}80`, animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-pulse" style={{ inset: 38, borderColor: `${a}45`, animationDuration: "2s" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 50, background: `radial-gradient(circle, ${a}50 0%, ${a}18 50%, transparent 100%)`, animationDuration: "3s" }} />
          {[0,45,90,135,180,225,270,315].map(deg => (
            <div key={deg} className="absolute w-1.5 h-1.5 rounded-full" style={{ background: `${a}90`, boxShadow: `0 0 6px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)` }} />
          ))}
          {[0, 120, 240].map((deg, i) => (
            <div key={i} className="absolute w-1 h-1 rounded-full animate-spin" style={{ background: a, boxShadow: `0 0 8px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(40px) translateY(-50%)`, animationDuration: "4s", animationDelay: `${i * 0.3}s` }} />
          ))}
        </div>
      );
    }

    // ── PHANTOM: Dark sophisticated energy ──
    case "phantom": {
      const a = "#A78BFA";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}30`, animationDuration: "8s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 14, borderColor: "transparent", borderBottomColor: a, borderLeftColor: `${a}40`, animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border" style={{ inset: 28, borderColor: `${a}25`, borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 44, background: `radial-gradient(circle, ${a}45 0%, ${a}15 60%, transparent 100%)`, animationDuration: "2.5s" }} />
          {[0, 72, 144, 216, 288].map(deg => (
            <div key={deg} className="absolute w-1.5 h-1.5 rounded-full" style={{ background: a, boxShadow: `0 0 6px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)` }} />
          ))}
        </div>
      );
    }

    // ── NEXUS: Green integration rings ──
    case "nexus": {
      const a = "#10B981";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}30`, animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 14, borderColor: "transparent", borderBottomColor: a, borderLeftColor: `${a}25`, animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border" style={{ inset: 28, borderColor: `${a}20`, borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 44, background: `radial-gradient(circle, ${a}45 0%, ${a}10 60%, transparent 100%)`, animationDuration: "2s" }} />
        </div>
      );
    }

    // ── PULSE: Pink marketing energy ──
    case "pulse": {
      const a = "#F472B6";
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}30`, animationDuration: "5s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 14, borderColor: "transparent", borderBottomColor: a, animationDuration: "7s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 36, background: `radial-gradient(circle, ${a}45 0%, ${a}15 60%, transparent 100%)`, animationDuration: "1.5s" }} />
          {[0, 72, 144, 216, 288].map((deg, i) => (
            <div key={i} className="absolute w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: a, boxShadow: `0 0 6px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)`, animationDuration: `${1.5 + i * 0.2}s` }} />
          ))}
        </div>
      );
    }

    // ── DEFAULT: Holographic OS for any unlisted avatars ──
    default: {
      const a = av.accent;
      return (
        <div className="relative flex items-center justify-center rounded-full overflow-hidden" style={{ width: s, height: s, border: `2px solid ${a}50`, boxShadow: `0 0 30px ${av.glow}` }}>
          <img src={av.image} alt={av.name} className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: a, borderRightColor: `${a}25`, animationDuration: "10s" }} />
          <div className="absolute rounded-full border-2 animate-spin" style={{ inset: 12, borderColor: "transparent", borderBottomColor: a, borderLeftColor: `${a}35`, animationDuration: "6s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: 26, borderColor: "transparent", borderTopColor: `${a}80`, animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-pulse" style={{ inset: 38, borderColor: `${a}45`, animationDuration: "2s" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: 50, background: `radial-gradient(circle, ${a}50 0%, ${a}18 50%, transparent 100%)`, animationDuration: "3s" }} />
          {[0,45,90,135,180,225,270,315].map(deg => (
            <div key={deg} className="absolute w-1.5 h-1.5 rounded-full" style={{ background: `${a}90`, boxShadow: `0 0 6px ${a}`, top: "50%", left: "50%", transform: `rotate(${deg}deg) translateX(76px) translateY(-50%)` }} />
          ))}
        </div>
      );
    }
  }
}

// ── Ask Max bar ───────────────────────────────────────────────────
function AskMaxBar({ externalQuery, onExternalQueryConsumed, firstName }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (externalQuery) {
      setQuery(externalQuery);
      onExternalQueryConsumed?.();
    }
  }, [externalQuery, onExternalQueryConsumed]);

  // Barge-in: typing while Max speaks stops playback
  const handleInput = (e) => {
    if (speaking) { stopMax(); setSpeaking(false); }
    setQuery(e.target.value);
  };

  const ask = async (q) => {
    const text = q || query;
    if (!text.trim()) return;
    if (speaking) { stopMax(); setSpeaking(false); }
    setLoading(true); setResponse(null);
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Max — a friendly, supportive AI assistant for restaurant employees. You're like that experienced coworker who's been in the industry for years and always has your back. You help with shift questions, guest situations, team dynamics, food knowledge, and everyday work challenges.

VOICE RULES:
- Use contractions naturally: "you've", "we're", "here's", "let's", "I've", "that's", "it's"
- Never say "I am", "you are", "processing your request", or "certainly"
- Be warm and encouraging — employees are on their feet all day, they deserve support
- Use natural transitions: "So,", "Here's the thing —", "Good news:", "Worth knowing —", "Quick heads-up:"
- Sound like a helpful coworker, not a manager or chatbot
- Give practical, actionable advice for real shift situations
- End with a clear tip or next step when relevant
- Maximum 3 sentences. Concise, human, direct.

Question from ${firstName || "a team member"}: "${text}"

Max's response:`,
      });
      setResponse(res);
      // Speak response with ElevenLabs
      const voiceId = localStorage.getItem("maxVoice") || "el_adam";
      const emotion = localStorage.getItem("maxEmotion") || "friendly";
      setSpeaking(true);
      speakWithMax(res, {
        voiceId,
        emotion,
        onEnd:   () => setSpeaking(false),
        onError: () => setSpeaking(false),
      });
    } catch { setResponse("I'm on it — give me just a moment."); }
    setLoading(false);
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 px-4 rounded-2xl h-16"
        style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.18)", boxShadow: "0 0 20px rgba(0,229,255,0.06)" }}>
        {speaking
          ? <span className="flex gap-0.5 shrink-0">{[0,1,2,3].map(i => <span key={i} className="w-0.5 h-4 rounded-full animate-bounce" style={{ background: "#00E5FF", animationDelay: `${i*0.1}s`, animationDuration: "0.6s" }} />)}</span>
          : <Zap className="w-4 h-4 shrink-0" style={{ color: "#00E5FF" }} />
        }
        <input
          ref={inputRef}
          value={query}
          onChange={handleInput}
          onKeyDown={e => e.key === "Enter" && ask()}
          placeholder="Ask Max anything — shifts, guests, tips, training…"
          className="flex-1 bg-transparent outline-none text-sm truncate"
          style={{ color: "#E2F0FF", caretColor: "#00E5FF", fontFamily: "Inter" }} />
        {loading && <div className="flex gap-1">{[0,1,2].map(i => <span key={i} className="w-1 h-1 rounded-full animate-bounce" style={{ background: "#00E5FF", animationDelay: `${i*0.15}s` }} />)}</div>}
        {speaking && (
          <button onClick={() => { stopMax(); setSpeaking(false); }}
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "rgba(255,77,122,0.15)", border: "1px solid rgba(255,77,122,0.4)", color: "#FF4D7A" }}
            title="Stop Max">
            <Square className="w-3 h-3" />
          </button>
        )}
        <button onClick={() => ask()} disabled={!query.trim() || loading}
          className="w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 disabled:opacity-30"
          style={{ background: query.trim() ? "#00E5FF" : "rgba(0,229,255,0.12)", color: query.trim() ? "#050B1E" : "#00E5FF" }}>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
      {response && (
        <div className="mt-2 px-4 py-3 rounded-xl flex items-start gap-2"
          style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.12)" }}>
          <Zap className="w-3 h-3 shrink-0 mt-0.5" style={{ color: "#00E5FF" }} />
          <p className="flex-1 text-xs leading-relaxed" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>{response}</p>
          <button onClick={() => { setResponse(null); stopMax(); setSpeaking(false); }} style={{ color: "rgba(148,185,230,0.4)", fontSize: 11 }}>✕</button>
        </div>
      )}
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────
export default function MaxCommandCenter({ avatarId, onOpenPicker, firstName }) {
  const av = getAvatarById(avatarId);
  const [chipQuery, setChipQuery] = useState(null);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const suggestedPrompts = [
    "What should I know before my shift today?",
    "How do I handle a difficult table?",
    "Give me a recipe for",
    "Tips for upselling tonight's specials",
    "How do I request a shift swap?",
  ];

  return (
    <div className="relative flex flex-col items-center rounded-3xl overflow-hidden"
      style={{
        background: `linear-gradient(160deg, #071A2E 0%, #040E1E 50%, #071525 100%)`,
        border: "1px solid rgba(0,229,255,0.18)",
        boxShadow: "0 0 60px rgba(0,229,255,0.08), inset 0 0 60px rgba(0,229,255,0.03)",
        minHeight: 520,
      }}>

      {/* Animated background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute rounded-full animate-pulse"
          style={{ width: 400, height: 400, top: "50%", left: "50%", transform: "translate(-50%,-50%)",
            background: "radial-gradient(circle, rgba(0,229,255,0.06) 0%, transparent 70%)", animationDuration: "4s" }} />
        <div className="absolute top-4 left-4 w-6 h-6" style={{ borderTop: "1px solid rgba(0,229,255,0.3)", borderLeft: "1px solid rgba(0,229,255,0.3)" }} />
        <div className="absolute top-4 right-4 w-6 h-6" style={{ borderTop: "1px solid rgba(0,229,255,0.3)", borderRight: "1px solid rgba(0,229,255,0.3)" }} />
        <div className="absolute bottom-4 left-4 w-6 h-6" style={{ borderBottom: "1px solid rgba(0,229,255,0.3)", borderLeft: "1px solid rgba(0,229,255,0.3)" }} />
        <div className="absolute bottom-4 right-4 w-6 h-6" style={{ borderBottom: "1px solid rgba(0,229,255,0.3)", borderRight: "1px solid rgba(0,229,255,0.3)" }} />
        <div className="absolute left-0 right-0 h-px animate-pulse"
          style={{ top: "35%", background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.15), transparent)", animationDuration: "3s" }} />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center w-full px-6 pt-8 pb-6 gap-5">

        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#4ADE80", boxShadow: "0 0 6px #4ADE80" }} />
          <span className="text-[9px] tracking-[0.4em] uppercase font-semibold" style={{ color: "#4ADE80", fontFamily: "Inter" }}>MAX OPERATING SYSTEM · ONLINE</span>
        </div>

        {/* Avatar — unique per selection */}
        <div className="relative cursor-pointer group" onClick={onOpenPicker}>
          <AvatarDisplay avatarId={avatarId} />
          <div className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: "rgba(5,11,30,0.5)" }}>
            <Pencil className="w-5 h-5" style={{ color: "#00E5FF" }} />
          </div>
        </div>

        {/* Name & title */}
        <div className="text-center -mt-1">
          <p className="text-2xl font-bold tracking-[0.2em]" style={{ color: av.accent, textShadow: `0 0 25px ${av.accent}`, fontFamily: "Inter" }}>MAX</p>
          <p className="text-[10px] tracking-[0.3em] uppercase mt-0.5" style={{ color: "rgba(148,185,230,0.45)", fontFamily: "Inter" }}>AI Operating System</p>
          <button onClick={onOpenPicker} className="text-[9px] tracking-widest uppercase mt-1 hover:opacity-80 transition-opacity" style={{ color: `${av.accent}70` }}>
            Change Avatar & Voice
          </button>
        </div>

        {/* Voice button */}
        <button
          onClick={() => setVoiceOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl transition-all hover:scale-105 w-full justify-center"
          style={{
            background: "linear-gradient(135deg, rgba(0,229,255,0.12), rgba(0,102,255,0.12))",
            border: "1px solid rgba(0,229,255,0.3)",
            boxShadow: "0 0 20px rgba(0,229,255,0.1)",
            color: "#00E5FF",
            fontFamily: "Inter",
          }}>
          <Mic className="w-4 h-4" />
          <span className="text-sm font-medium">Talk to Max</span>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse ml-1" style={{ background: "#4ADE80", boxShadow: "0 0 5px #4ADE80" }} />
        </button>

        {/* Ask Max bar */}
        <div className="w-full">
          <AskMaxBar externalQuery={chipQuery} onExternalQueryConsumed={() => setChipQuery(null)} firstName={firstName} />
        </div>

        {/* Quick prompt chips */}
        <div className="flex flex-wrap justify-center gap-1.5">
          {suggestedPrompts.map((p, i) => (
            <button key={i} onClick={() => setChipQuery(p)}
              className="px-2.5 py-1 rounded-full text-[10px] transition-all hover:opacity-90 hover:scale-105"
              style={{ background: "rgba(56,189,248,0.07)", border: "1px solid rgba(56,189,248,0.18)", color: "rgba(148,185,230,0.65)", fontFamily: "Inter" }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Voice Assistant Overlay */}
      <AnimatePresence>
        {voiceOpen && (
          <MaxVoiceAssistant
            firstName={firstName}
            avatarId={avatarId}
            voiceId={localStorage.getItem("maxVoice") || "el_adam"}
            emotion={localStorage.getItem("maxEmotion") || "friendly"}
            onClose={() => setVoiceOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}