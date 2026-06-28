/**
 * DailyBriefModal — Full briefing modal shell with action cards.
 *
 * Props:
 *   av           — avatar config { accent, glow }
 *   phase        — "loading" | "greeting" | "revealing" | "speaking" | "done"
 *   displayedText — typewriter string
 *   isSpeaking   — bool
 *   muted        — bool
 *   today        — formatted date string
 *   actionCards  — array of { label, route, priority }
 *   onMuteToggle — fn
 *   onDismiss    — fn
 *   children     — slot for VoiceSelector
 */
import { motion } from "framer-motion";
import { X, Zap } from "lucide-react";
import AvatarAnimationController from "./AvatarAnimationController";
import SpeakerToggle from "./SpeakerToggle";
import ActionCards from "./ActionCards";

export default function DailyBriefModal({
  av,
  phase,
  displayedText,
  isSpeaking,
  muted,
  today,
  actionCards = [],
  onMuteToggle,
  onDismiss,
  children,
}) {
  const accent = av.accent;
  const isDone = phase === "done";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto py-6"
      style={{ background: "rgba(3,8,20,0.92)", backdropFilter: "blur(24px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onDismiss(); }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center rounded-3xl overflow-hidden"
        style={{
          width: "min(520px, 92vw)",
          background: "linear-gradient(160deg, #071A2E 0%, #040E1E 55%, #071525 100%)",
          border: `1px solid ${accent}30`,
          boxShadow: `0 0 80px ${av.glow}, 0 32px 80px rgba(0,0,0,0.6)`,
          padding: "40px 36px 32px",
        }}
      >
        {/* Corner accents */}
        {[
          "top-4 left-4   border-t border-l",
          "top-4 right-16 border-t border-r",
          "bottom-4 left-4 border-b border-l",
          "bottom-4 right-4 border-b border-r",
        ].map((cls, i) => (
          <div key={i} className={`absolute w-5 h-5 ${cls}`}
            style={{ borderColor: `${accent}40` }} />
        ))}

        {/* Top-right controls */}
        <div className="absolute top-3 right-12 flex items-center gap-1.5">
          {children}
          <SpeakerToggle muted={muted} onToggle={onMuteToggle} accent={accent} />
        </div>
        <button
          onClick={onDismiss}
          className="absolute top-3 right-4 w-7 h-7 rounded-full flex items-center justify-center transition-all hover:opacity-80"
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "rgba(148,185,230,0.4)",
          }}
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* Status badge */}
        <div className="flex items-center gap-2 mb-6">
          <span className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: "#4ADE80", boxShadow: "0 0 6px #4ADE80" }} />
          <span className="text-[9px] tracking-[0.4em] uppercase font-semibold"
            style={{ color: "#4ADE80", fontFamily: "Inter" }}>
            MAX · DAILY BRIEFING
          </span>
        </div>

        {/* Avatar */}
        <AvatarAnimationController accent={accent} glow={av.glow} phase={phase} size={110} />

        {/* Date */}
        <p className="mt-4 text-[10px] tracking-[0.25em] uppercase"
          style={{ color: "rgba(148,185,230,0.35)", fontFamily: "Inter" }}>
          {today}
        </p>

        {/* Briefing text / loader */}
        <div className="mt-5 text-center min-h-[72px] flex items-center justify-center px-2">
          {phase === "loading" ? (
            <div className="flex gap-1.5 items-center">
              {[0, 1, 2].map(i => (
                <span key={i} className="w-1.5 h-1.5 rounded-full animate-bounce"
                  style={{ background: accent, animationDelay: `${i * 0.15}s`, opacity: 0.7 }} />
              ))}
            </div>
          ) : (
            <p className="text-sm leading-relaxed"
              style={{ color: "#D8EAFF", fontFamily: "Inter" }}>
              {displayedText}
              {(phase === "revealing" || phase === "greeting") && (
                <span className="inline-block w-0.5 h-4 ml-0.5 animate-pulse align-middle"
                  style={{ background: accent }} />
              )}
            </p>
          )}
        </div>

        {/* Waveform */}
        <div className="mt-4 flex items-center gap-1 h-5">
          {isSpeaking
            ? [0.5, 0.8, 1, 0.7, 0.9, 0.6, 0.4, 0.8, 1, 0.5].map((h, i) => (
                <div key={i} className="rounded-full animate-bounce"
                  style={{
                    width: 3, height: 4 + h * 12, background: accent,
                    opacity: 0.75, animationDelay: `${i * 0.08}s`, animationDuration: "0.6s",
                  }} />
              ))
            : Array(10).fill(0).map((_, i) => (
                <div key={i} className="rounded-full"
                  style={{ width: 3, height: 4, background: accent, opacity: 0.15 }} />
              ))
          }
        </div>

        {/* Action Cards — shown when done */}
        {isDone && actionCards.length > 0 && (
          <ActionCards cards={actionCards} accent={accent} />
        )}

        {/* CTA */}
        <button
          onClick={onDismiss}
          className="mt-6 px-8 py-2.5 rounded-full text-xs font-semibold tracking-wider transition-all hover:opacity-90"
          style={{
            background: isDone ? accent : "rgba(56,189,248,0.08)",
            color: isDone ? "#050B1E" : accent,
            border: isDone ? "none" : `1px solid ${accent}30`,
            boxShadow: isDone ? `0 0 20px ${av.glow}` : "none",
            fontFamily: "Inter",
          }}
        >
          {isDone ? "Begin Your Day →" : (
            <span className="flex items-center gap-2">
              <Zap className="w-3 h-3" /> Skip Briefing
            </span>
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}