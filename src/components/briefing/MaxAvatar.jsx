/**
 * MaxAvatar — Animated orb with rich avatar states:
 *   idle | greeting | speaking | thinking | success
 *
 * Props: accent, glow, state ("idle"|"greeting"|"speaking"|"thinking"|"success"), size
 */
import { useEffect, useState } from "react";

export default function MaxAvatar({
  accent = "#00E5FF",
  glow = "rgba(0,229,255,0.35)",
  state = "idle",   // idle | greeting | speaking | thinking | success
  size = 100,
}) {
  const [particleAngles] = useState(() =>
    Array.from({ length: 6 }, (_, i) => (i * 60) + Math.random() * 20)
  );
  const [blinkVisible, setBlinkVisible] = useState(true);

  // Occasional blink in idle / greeting
  useEffect(() => {
    if (state !== "idle" && state !== "greeting") return;
    const schedule = () => {
      const delay = 2500 + Math.random() * 4000;
      return setTimeout(() => {
        setBlinkVisible(false);
        setTimeout(() => {
          setBlinkVisible(true);
          schedule();
        }, 150);
      }, delay);
    };
    const t = schedule();
    return () => clearTimeout(t);
  }, [state]);

  const isSpeaking  = state === "speaking";
  const isThinking  = state === "thinking";
  const isGreeting  = state === "greeting";
  const isSuccess   = state === "success";
  const isIdle      = state === "idle";

  // ── Glow / scale params ─────────────────────────────────────────
  const glowSize = isSpeaking ? 48 : isSuccess ? 40 : isGreeting ? 32 : isThinking ? 22 : 18;
  const coreScale = isSpeaking ? 1.08 : isGreeting ? 1.04 : isSuccess ? 1.06 : isThinking ? 1.02 : 1;
  const ringSpeed = isSpeaking ? "2s" : isThinking ? "4s" : isGreeting ? "5s" : "10s";
  const accentAlpha = isSpeaking ? "90" : isGreeting ? "70" : isThinking ? "60" : "40";
  const coreSize = size * 0.78;

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: size, height: size }}>

      {/* ── Outer glow pulse ring (idle breathing) ── */}
      <div className="absolute inset-0 rounded-full animate-pulse"
        style={{
          background: `radial-gradient(circle, ${glow.replace("0.35", isIdle ? "0.08" : "0.04")} 0%, transparent 70%)`,
          animationDuration: isIdle ? "3s" : "1.5s",
          transform: "scale(1.3)",
        }} />

      {/* ── Idle floating particles ── */}
      {(isIdle || isGreeting) && particleAngles.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const r = size * 0.62;
        const px = Math.cos(rad) * r;
        const py = Math.sin(rad) * r;
        return (
          <div key={i} className="absolute rounded-full animate-pulse"
            style={{
              width: 3, height: 3,
              background: accent,
              boxShadow: `0 0 5px ${accent}`,
              top: "50%", left: "50%",
              transform: `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`,
              opacity: isGreeting ? 0.8 : 0.35,
              animationDuration: `${2 + i * 0.4}s`,
              animationDelay: `${i * 0.3}s`,
            }} />
        );
      })}

      {/* ── Energy wave rings (speaking / greeting / success) ── */}
      {(isSpeaking || isGreeting || isSuccess) && [0, 1].map(i => (
        <div key={i} className="absolute inset-0 rounded-full"
          style={{
            border: `1px solid ${accent}`,
            transform: `scale(${1.2 + i * 0.25})`,
            opacity: 0,
            animation: `energyRing ${0.9 + i * 0.3}s ease-out ${i * 0.25}s infinite`,
          }} />
      ))}

      {/* ── Reactive light rings (non-human / orb avatar) ── */}
      <div className="absolute inset-0 rounded-full border-2 pointer-events-none"
        style={{
          borderColor: "transparent",
          borderTopColor: `${accent}${accentAlpha}`,
          borderRightColor: `${accent}${parseInt(accentAlpha, 16) > 60 ? "35" : "15"}`,
          animation: `spin ${ringSpeed} linear infinite`,
          transition: "border-color 0.3s ease",
        }} />

      {/* ── Inner counter-ring ── */}
      <div className="absolute pointer-events-none"
        style={{
          inset: size * 0.1,
          borderRadius: "50%",
          border: `1px solid ${accent}${isThinking ? "50" : "20"}`,
          animation: `spin ${parseFloat(ringSpeed) * 1.6}s linear infinite reverse`,
          borderTopColor: isThinking ? accent : "transparent",
          borderRightColor: isThinking ? `${accent}60` : "transparent",
          transition: "border-color 0.3s ease",
        }} />

      {/* ── Core orb ── */}
      <div className="relative rounded-full flex items-center justify-center overflow-hidden"
        style={{
          width: coreSize, height: coreSize,
          background: `radial-gradient(circle at 38% 35%, ${accent}55 0%, #071A2E 60%, #040E1E 100%)`,
          border: `2px solid ${accent}${accentAlpha}`,
          boxShadow: `0 0 ${glowSize}px ${glow}`,
          transform: `scale(${coreScale})`,
          transition: "all 0.2s ease",
        }}>

        {/* Inner glow dot */}
        <div className="rounded-full transition-all duration-200"
          style={{
            width: "38%", height: "38%",
            background: `radial-gradient(circle, ${accent} 0%, ${accent}50 50%, transparent 100%)`,
            opacity: isSpeaking ? 0.95 : isSuccess ? 0.9 : isGreeting ? 0.8 : isThinking ? 0.6 : 0.4,
            boxShadow: `0 0 ${isSpeaking ? 20 : 8}px ${accent}`,
          }} />

        {/* Waveform bars — speaking */}
        {isSpeaking && (
          <div className="absolute bottom-2 flex gap-0.5 items-end">
            {[0.4, 0.9, 1, 0.7, 0.5, 0.8, 0.6].map((h, i) => (
              <div key={i} className="rounded-full animate-bounce"
                style={{
                  width: 2.5, height: 3 + h * 9,
                  background: accent,
                  animationDelay: `${i * 0.08}s`,
                  animationDuration: "0.5s",
                }} />
            ))}
          </div>
        )}

        {/* Scanning animation — thinking */}
        {isThinking && (
          <div className="absolute inset-0 rounded-full overflow-hidden">
            <div className="absolute w-full h-0.5 animate-bounce"
              style={{
                background: `linear-gradient(90deg, transparent, ${accent}80, transparent)`,
                top: "40%", animationDuration: "1s",
              }} />
          </div>
        )}

        {/* Success shimmer */}
        {isSuccess && (
          <div className="absolute inset-0 rounded-full animate-pulse"
            style={{
              background: `radial-gradient(circle, ${accent}30 0%, transparent 70%)`,
              animationDuration: "0.7s",
            }} />
        )}

        {/* Blink effect — eye metaphor for idle/greeting */}
        {(isIdle || isGreeting) && !blinkVisible && (
          <div className="absolute inset-0 rounded-full"
            style={{ background: "#040E1E", opacity: 0.85, transition: "opacity 0.08s" }} />
        )}
      </div>
    </div>
  );
}