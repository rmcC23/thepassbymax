import { useEffect, useRef, useState, useCallback } from "react";

/**
 * MaxAudioReactiveAvatar
 * 
 * Analyzes live audio volume from speechSynthesis (or a passed AudioNode)
 * and maps it to:
 *   - Glow intensity
 *   - Pulse speed
 *   - Energy wave ring scale
 * 
 * Usage:
 *   const { avatarProps, startAnalyzing, stopAnalyzing } = useAudioReactiveAvatar();
 *   <MaxAudioReactiveAvatar {...avatarProps} />
 * 
 *   // Or pass your own audio element:
 *   <MaxAudioReactiveAvatar audioRef={audioRef} accent="#00E5FF" size={200} />
 */

export function useAudioReactiveAvatar() {
  const [volume, setVolume] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const analyzerRef = useRef(null);
  const rafRef = useRef(null);
  const contextRef = useRef(null);

  const startAnalyzing = useCallback((audioElement) => {
    if (!audioElement) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const source = ctx.createMediaElementSource(audioElement);
    const analyzer = ctx.createAnalyser();
    analyzer.fftSize = 256;
    source.connect(analyzer);
    analyzer.connect(ctx.destination);
    analyzerRef.current = analyzer;
    contextRef.current = ctx;
    setIsActive(true);

    const data = new Uint8Array(analyzer.frequencyBinCount);
    const tick = () => {
      analyzer.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      setVolume(avg);
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const stopAnalyzing = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    contextRef.current?.close();
    setVolume(0);
    setIsActive(false);
  }, []);

  return { volume, isActive, startAnalyzing, stopAnalyzing };
}

export default function MaxAudioReactiveAvatar({
  volume = 0,         // 0–128 from analyzer
  isActive = false,
  accent = "#00E5FF",
  size = 200,
}) {
  // Normalize volume 0–1
  const norm = Math.min(volume / 80, 1);

  // Derived animation values
  const glowRadius = 20 + norm * 60;
  const glowOpacity = 0.15 + norm * 0.6;
  const pulseScale = 1 + norm * 0.12;
  const ringScale = 1 + norm * 0.35;
  const ringOpacity = norm * 0.7;
  const waveSpeed = isActive ? `${0.8 - norm * 0.5}s` : "2s";

  const glow = `rgba(${accent === "#00E5FF" ? "0,229,255" : "56,189,248"},${glowOpacity})`;

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Energy ring — expands with volume */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          transform: `scale(${ringScale})`,
          opacity: ringOpacity,
          background: `radial-gradient(circle, transparent 40%, ${accent}30 70%, transparent 100%)`,
          transition: "transform 0.08s ease-out, opacity 0.08s ease-out",
        }}
      />

      {/* Secondary pulse ring */}
      {norm > 0.3 && (
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            transform: `scale(${1 + norm * 0.55})`,
            opacity: norm * 0.35,
            border: `1px solid ${accent}`,
            borderRadius: "50%",
            transition: "transform 0.12s ease-out, opacity 0.12s ease-out",
          }}
        />
      )}

      {/* Main avatar orb */}
      <div
        className="relative rounded-full flex items-center justify-center overflow-hidden"
        style={{
          width: "80%",
          height: "80%",
          background: `radial-gradient(circle at 40% 35%, ${accent}40 0%, #071A2E 60%, #040E1E 100%)`,
          border: `2px solid ${accent}${isActive ? "80" : "30"}`,
          boxShadow: `0 0 ${glowRadius}px ${glow}, inset 0 0 ${glowRadius * 0.5}px ${glow}`,
          transform: `scale(${pulseScale})`,
          transition: "transform 0.08s ease-out, box-shadow 0.08s ease-out",
        }}
      >
        {/* Inner core */}
        <div
          className="rounded-full"
          style={{
            width: "40%",
            height: "40%",
            background: `radial-gradient(circle, ${accent} 0%, ${accent}50 50%, transparent 100%)`,
            opacity: 0.4 + norm * 0.6,
            boxShadow: `0 0 ${10 + norm * 20}px ${accent}`,
            transition: "all 0.08s ease-out",
          }}
        />

        {/* Waveform bars — 7 bars reactive to volume */}
        <div className="absolute bottom-3 flex gap-0.5 items-end">
          {[0.3, 0.6, 1, 0.8, 1, 0.6, 0.3].map((base, i) => {
            const barHeight = isActive ? 4 + (base * norm * 24) : 3;
            return (
              <div
                key={i}
                className="rounded-full"
                style={{
                  width: 3,
                  height: barHeight,
                  background: accent,
                  opacity: isActive ? 0.5 + norm * 0.5 : 0.2,
                  transition: "height 0.08s ease-out, opacity 0.08s ease-out",
                  boxShadow: norm > 0.4 ? `0 0 4px ${accent}` : "none",
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Outer spin ring — speed reacts to volume */}
      <div
        className="absolute inset-0 rounded-full border pointer-events-none"
        style={{
          borderColor: "transparent",
          borderTopColor: `${accent}${isActive ? "60" : "20"}`,
          borderRightColor: `${accent}${isActive ? "30" : "10"}`,
          animation: `spin ${isActive ? Math.max(1, 4 - norm * 3).toFixed(1) : 6}s linear infinite`,
        }}
      />
    </div>
  );
}