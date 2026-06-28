import { useState } from "react";
import { Mic, MicOff, Volume2 } from "lucide-react";

// ── AvatarRenderer ────────────────────────────────────────────────
// Supports types: "robot" | "human" | "orb" | "alien"
export function AvatarRenderer({ type = "robot", speaking = false, thinking = false }) {
  const accent = "#00E5FF";
  const glow = "rgba(0,229,255,0.4)";

  return (
    <div
      className={`avatar relative flex items-center justify-center w-full h-full rounded-full overflow-hidden ${speaking ? "speaking" : ""} ${thinking ? "thinking" : ""}`}
      style={{
        background: "radial-gradient(circle, #071A2E 0%, #040E1E 100%)",
        boxShadow: speaking ? `0 0 40px ${glow}` : thinking ? `0 0 20px rgba(0,229,255,0.15)` : "none",
        transition: "box-shadow 0.4s ease",
      }}
    >
      {/* robot — animated holographic orb */}
      {type === "robot" && (
        <>
          <div className="absolute inset-0 rounded-full border-2" style={{ borderColor: speaking ? accent : "rgba(0,229,255,0.2)", animation: speaking ? "spin 3s linear infinite" : "none" }} />
          <div className="absolute rounded-full border" style={{ inset: "10%", borderColor: thinking ? accent : "rgba(0,229,255,0.1)", animation: thinking ? "spin 2s linear infinite reverse" : "none" }} />
          <div className="rounded-full flex items-center justify-center" style={{ width: "55%", height: "55%", background: `radial-gradient(circle, ${accent}30 0%, transparent 100%)`, border: `2px solid ${accent}60`, boxShadow: (speaking || thinking) ? `0 0 20px ${glow}` : "none", transition: "all 0.3s ease" }}>
            <Volume2 style={{ width: "30%", height: "30%", color: accent, opacity: speaking ? 1 : 0.4 }} />
          </div>
          {speaking && (
            <div className="absolute bottom-2 flex gap-1 items-end">
              {[0.4, 0.8, 1, 0.7, 0.5].map((h, i) => (
                <div key={i} className="rounded-full animate-bounce" style={{ width: 4, height: 4 + h * 12, background: accent, animationDelay: `${i * 0.1}s`, animationDuration: "0.6s" }} />
              ))}
            </div>
          )}
          {thinking && !speaking && (
            <div className="absolute inset-0 rounded-full animate-pulse" style={{ background: `radial-gradient(circle, ${accent}08 0%, transparent 70%)` }} />
          )}
        </>
      )}

      {/* human — photo avatar with glow ring */}
      {type === "human" && (
        <>
          <img src="/avatars/max-human.png" alt="Max" className="w-full h-full object-cover" />
          <div className="absolute inset-0 rounded-full border-2" style={{ borderColor: speaking ? accent : "transparent", boxShadow: speaking ? `inset 0 0 20px ${glow}` : "none", transition: "all 0.3s ease" }} />
          {speaking && (
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1 items-end pb-1">
              {[0.5, 1, 0.7, 1, 0.5].map((h, i) => (
                <div key={i} className="rounded-full animate-bounce" style={{ width: 3, height: 3 + h * 8, background: accent, animationDelay: `${i * 0.1}s`, animationDuration: "0.5s" }} />
              ))}
            </div>
          )}
        </>
      )}

      {/* orb — pure CSS energy orb */}
      {type === "orb" && (
        <>
          <div className="absolute inset-0 rounded-full animate-pulse" style={{ background: `radial-gradient(circle, ${accent}25 0%, rgba(56,189,248,0.08) 60%, transparent 100%)`, animationDuration: speaking ? "0.8s" : "3s" }} />
          <div className="absolute rounded-full border-2 animate-spin" style={{ inset: "8%", borderColor: "transparent", borderTopColor: accent, borderRightColor: `${accent}40`, animationDuration: speaking ? "1s" : "4s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: "20%", borderColor: "transparent", borderBottomColor: accent, animationDuration: speaking ? "0.8s" : "3s", animationDirection: "reverse" }} />
          <div className="rounded-full animate-pulse" style={{ width: "36%", height: "36%", background: `radial-gradient(circle, ${accent} 0%, rgba(0,229,255,0.4) 60%, transparent 100%)`, boxShadow: `0 0 20px ${glow}`, animationDuration: speaking ? "0.5s" : "2s" }} />
        </>
      )}

      {/* alien — tinted photo with eerie green accent */}
      {type === "alien" && (
        <>
          <img src="/avatars/max-alien.png" alt="Max" className="w-full h-full object-cover" />
          <div className="absolute inset-0 rounded-full border-2" style={{ borderColor: speaking ? "#4ADE80" : "rgba(74,222,128,0.2)", boxShadow: speaking ? "0 0 30px rgba(74,222,128,0.5)" : "none", transition: "all 0.3s ease" }} />
          {thinking && !speaking && (
            <div className="absolute inset-0 rounded-full animate-pulse" style={{ background: "radial-gradient(circle, rgba(74,222,128,0.08) 0%, transparent 70%)" }} />
          )}
        </>
      )}
    </div>
  );
}

// ── MaxVoiceAvatar ────────────────────────────────────────────────
export default function MaxVoiceAvatar({
  isThinking = false,
  avatarType = "robot",
  onMicToggle,
  micActive = false,
  size = 120,
}) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const accent = "#00E5FF";
  const glow = "rgba(0,229,255,0.4)";

  const speak = (text) => {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    speechSynthesis.speak(utterance);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Avatar */}
      <div style={{ width: size, height: size }}>
        <AvatarRenderer type={avatarType} speaking={isSpeaking} thinking={isThinking} />
      </div>

      {/* Status label */}
      <div className="flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full" style={{
          background: isSpeaking ? "#4ADE80" : isThinking ? accent : "rgba(148,185,230,0.3)",
          boxShadow: isSpeaking ? "0 0 6px #4ADE80" : isThinking ? `0 0 6px ${accent}` : "none",
        }} />
        <span className="text-[10px] tracking-widest uppercase" style={{ color: "rgba(148,185,230,0.5)", fontFamily: "Inter" }}>
          {isSpeaking ? "Speaking…" : isThinking ? "Thinking…" : "Ready"}
        </span>
      </div>

      {/* Mic button */}
      {onMicToggle && (
        <button onClick={onMicToggle} className="w-10 h-10 rounded-full flex items-center justify-center transition-all"
          style={{
            background: micActive ? accent : "rgba(56,189,248,0.08)",
            border: `1px solid ${micActive ? accent : "rgba(56,189,248,0.2)"}`,
            boxShadow: micActive ? `0 0 16px ${glow}` : "none",
            color: micActive ? "#050B1E" : accent,
          }}>
          {micActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}