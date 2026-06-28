/**
 * MaxVoiceOrb — Holographic avatar orb with state-reactive animations
 * States: idle | listening | thinking | speaking
 */
import { useEffect, useRef } from "react";

const STATE_COLORS = {
  idle:      { primary: "#00E5FF", secondary: "#0066FF", glow: "rgba(0,229,255,0.3)",  rings: "rgba(0,229,255,0.15)" },
  listening: { primary: "#3B82F6", secondary: "#1D4ED8", glow: "rgba(59,130,246,0.5)", rings: "rgba(59,130,246,0.3)" },
  thinking:  { primary: "#A78BFA", secondary: "#7C3AED", glow: "rgba(167,139,250,0.4)", rings: "rgba(167,139,250,0.25)" },
  speaking:  { primary: "#00E5FF", secondary: "#00BFFF", glow: "rgba(0,229,255,0.6)",  rings: "rgba(0,229,255,0.35)" },
};

export default function MaxVoiceOrb({ state = "idle", amplitude = 0, avatarImage, size = 200 }) {
  const canvasRef = useRef(null);
  const animRef   = useRef(null);
  const timeRef   = useRef(0);
  const ampRef    = useRef(amplitude);

  useEffect(() => { ampRef.current = amplitude; }, [amplitude]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width  = size * window.devicePixelRatio;
    const H = canvas.height = size * window.devicePixelRatio;
    const cx = W / 2, cy = H / 2;
    const scale = window.devicePixelRatio;

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      const colors = STATE_COLORS[state] || STATE_COLORS.idle;
      const amp    = ampRef.current;
      const pulse  = state === "speaking" ? amp : (state === "listening" ? 0.5 + Math.sin(t * 3) * 0.3 : 0.2 + Math.sin(t * 1.5) * 0.1);

      // Outer glow rings
      const numRings = state === "speaking" ? 4 : state === "listening" ? 3 : 2;
      for (let r = 0; r < numRings; r++) {
        const ringRadius = (size / 2 - 4) * scale * (0.7 + r * 0.12 + pulse * 0.08);
        const alpha = (0.18 - r * 0.04) * (1 + pulse * 0.5);
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = colors.rings.replace("0.35", String(alpha));
        ctx.lineWidth = (3 - r * 0.5) * scale;
        ctx.stroke();
      }

      // Thinking: orbiting particles
      if (state === "thinking") {
        for (let i = 0; i < 8; i++) {
          const angle = t * 2 + (i / 8) * Math.PI * 2;
          const r = (size / 2 - 20) * scale;
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r;
          const psize = (2 + Math.sin(t * 4 + i) * 1) * scale;
          ctx.beginPath();
          ctx.arc(px, py, psize, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(167,139,250,${0.3 + Math.sin(t * 3 + i) * 0.2})`;
          ctx.fill();
        }
      }

      // Speaking: energy wave bars
      if (state === "speaking") {
        const bars = 20;
        for (let i = 0; i < bars; i++) {
          const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
          const barHeight = ((size / 2 - 18) * scale) * (0.05 + amp * 0.25 * (0.5 + Math.sin(t * 12 + i * 0.8) * 0.5));
          const innerR = (size / 2 - 28) * scale;
          const x1 = cx + Math.cos(angle) * innerR;
          const y1 = cy + Math.sin(angle) * innerR;
          const x2 = cx + Math.cos(angle) * (innerR + barHeight);
          const y2 = cy + Math.sin(angle) * (innerR + barHeight);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = `rgba(0,229,255,${0.5 + amp * 0.5})`;
          ctx.lineWidth = 2.5 * scale;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }

      // Listening: expanding pulse rings
      if (state === "listening") {
        const ringCount = 3;
        for (let i = 0; i < ringCount; i++) {
          const progress = ((t * 0.7 + i / ringCount) % 1);
          const lr = (size / 2 - 10) * scale * (0.6 + progress * 0.5);
          const la = (1 - progress) * 0.4;
          ctx.beginPath();
          ctx.arc(cx, cy, lr, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(59,130,246,${la})`;
          ctx.lineWidth = 2 * scale;
          ctx.stroke();
        }
      }

      // Core orb
      const orbR = (size / 2 - 22) * scale;
      const gradient = ctx.createRadialGradient(
        cx - orbR * 0.25, cy - orbR * 0.25, orbR * 0.1,
        cx, cy, orbR
      );
      gradient.addColorStop(0, colors.primary + "CC");
      gradient.addColorStop(0.5, colors.secondary + "99");
      gradient.addColorStop(1, "#050B1E");
      ctx.beginPath();
      ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Glow
      const glowGrad = ctx.createRadialGradient(cx, cy, orbR * 0.8, cx, cy, orbR * 1.2);
      glowGrad.addColorStop(0, "transparent");
      glowGrad.addColorStop(1, colors.glow);
      ctx.beginPath();
      ctx.arc(cx, cy, orbR * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();

      // Inner highlight
      ctx.beginPath();
      ctx.arc(cx - orbR * 0.2, cy - orbR * 0.25, orbR * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fill();
    }

    function loop(ts) {
      timeRef.current = ts / 1000;
      draw(timeRef.current);
      animRef.current = requestAnimationFrame(loop);
    }
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [state, size]);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      {/* Avatar image clipped to orb */}
      {avatarImage && (
        <div className="absolute rounded-full overflow-hidden"
          style={{
            width: size - 44, height: size - 44,
            top: 22, left: 22,
            border: "1px solid rgba(0,229,255,0.3)",
          }}>
          <img src={avatarImage} alt="Max" className="w-full h-full object-cover" style={{ opacity: 0.85 }} />
        </div>
      )}
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size, position: "absolute", top: 0, left: 0, pointerEvents: "none" }}
      />
    </div>
  );
}