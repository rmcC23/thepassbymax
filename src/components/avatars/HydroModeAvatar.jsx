/**
 * HydroModeAvatar — Visual Fidelity Pass
 * ─────────────────────────────────────────────────────────────────
 * Props (unchanged):
 *   size            — number (px), default 140
 *   animationState  — "idle" | "listening" | "thinking" | "speaking" | "celebration"
 *   audioAmplitude  — 0–1 float
 *   quality         — "low" | "medium" | "high"
 *
 * Fidelity features:
 *  1. Swirling vortex current lines across the water surface
 *  2. Edge droplets of varying size + blurred depth + splash trails
 *  3. Fresnel rim — bright sharp cyan/white halo at silhouette edge
 *  4. Crisp glowing ring core with dark void surround, gentle pulse
 *  5. 3 translucent volumetric depth layers inside the sphere
 *  6. Holographic ring repositioned as a floor light-pool below the form
 */
import { useEffect } from "react";

const STYLE_ID = "hydro-fidelity-styles";

function injectStyles() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = `
    @keyframes hm-breathe      { 0%,100%{transform:scale(1);opacity:.92}          50%{transform:scale(1.045);opacity:1} }
    @keyframes hm-breathe-lg   { 0%,100%{transform:scale(1);opacity:.88}          50%{transform:scale(1.07);opacity:1} }
    @keyframes hm-spin-cw      { from{transform:rotate(0deg)}                      to{transform:rotate(360deg)} }
    @keyframes hm-spin-ccw     { from{transform:rotate(0deg)}                      to{transform:rotate(-360deg)} }
    @keyframes hm-pulse-ring   { 0%,100%{opacity:.5;box-shadow:0 0 0 0 rgba(0,217,255,.7)}  50%{opacity:1;box-shadow:0 0 0 4px rgba(0,217,255,.15)} }
    @keyframes hm-glow         { 0%,100%{opacity:.4}                               50%{opacity:1} }
    @keyframes hm-wave-1       { 0%{transform:translateX(0)}                       100%{transform:translateX(-50%)} }
    @keyframes hm-wave-2       { 0%{transform:translateX(-50%)}                    100%{transform:translateX(0)} }

    /* Vortex current arms — each arm is a thin arc that spins */
    @keyframes hm-vortex-arm   { from{transform:rotate(0deg)}   to{transform:rotate(360deg)} }
    @keyframes hm-vortex-arm-r { from{transform:rotate(0deg)}   to{transform:rotate(-360deg)} }

    /* Droplets: orbit + gentle bob */
    @keyframes hm-orbit        { from{transform:rotate(var(--start)) translateX(var(--r)) translateY(-50%)}
                                  to{transform:rotate(calc(var(--start) + 360deg)) translateX(var(--r)) translateY(-50%)} }
    @keyframes hm-drop-bob     { 0%,100%{opacity:.75;transform:rotate(var(--start)) translateX(var(--r)) translateY(-50%) scaleY(1)}
                                  50%{opacity:1;transform:rotate(var(--start)) translateX(var(--r)) translateY(calc(-50% - 2px)) scaleY(1.1)} }
    /* Splash trail */
    @keyframes hm-trail        { 0%{opacity:.6;transform:scaleX(1)}   100%{opacity:0;transform:scaleX(0)} }

    /* Bubbles inside */
    @keyframes hm-bubble       { 0%{transform:translateY(0) scale(1);opacity:.5} 100%{transform:translateY(-18px) scale(.3);opacity:0} }

    /* Floor light-pool ripple */
    @keyframes hm-pool-ripple  { 0%{transform:translateX(-50%) scaleX(.7);opacity:.55}  100%{transform:translateX(-50%) scaleX(1.15);opacity:0} }
    @keyframes hm-pool-pulse   { 0%,100%{opacity:.3;transform:translateX(-50%) scaleX(1)}  50%{opacity:.6;transform:translateX(-50%) scaleX(1.06)} }

    /* Celebration */
    @keyframes hm-burst        { 0%{transform:translate(0,0) scale(1);opacity:1} 100%{transform:translate(var(--bx),var(--by)) scale(.1);opacity:0} }
    @keyframes hm-flash        { 0%,100%{opacity:0} 15%,35%{opacity:.9} }

    /* Scanning sweep */
    @keyframes hm-scan         { 0%{transform:translateY(-100%)} 100%{transform:translateY(300%)} }
  `;
  document.head.appendChild(el);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

const STATE_PARAMS = {
  idle:        { waveSpeed: "8s",   waveAmp: 1,    orbitSpeed: 9,   glowOpacity: .55, bubbles: 2, corePulse: "3.5s", breathe: "hm-breathe 4s ease-in-out infinite",      vortexSpeed: 18 },
  listening:   { waveSpeed: "5s",   waveAmp: 1.4,  orbitSpeed: 5,   glowOpacity: .75, bubbles: 4, corePulse: "2s",   breathe: "hm-breathe 3s ease-in-out infinite",       vortexSpeed: 11 },
  thinking:    { waveSpeed: "2.5s", waveAmp: 1.8,  orbitSpeed: 3,   glowOpacity: .65, bubbles: 6, corePulse: "1.2s", breathe: "hm-breathe 2s ease-in-out infinite",       vortexSpeed: 6  },
  speaking:    { waveSpeed: "1.5s", waveAmp: 2.2,  orbitSpeed: 2,   glowOpacity: .9,  bubbles: 5, corePulse: "0.8s", breathe: "hm-breathe-lg 1.5s ease-in-out infinite",  vortexSpeed: 4  },
  celebration: { waveSpeed: "1s",   waveAmp: 2.5,  orbitSpeed: 1,   glowOpacity: 1,   bubbles: 8, corePulse: "0.5s", breathe: "hm-breathe-lg 1s ease-in-out infinite",    vortexSpeed: 2  },
};

/* ── Vortex current arm (thin curved arc inside sphere) ─────── */
function VortexArm({ size, speed, delay, rotation, opacity, reverse }) {
  const w = size * 0.7;
  const h = size * 0.7;
  return (
    <div style={{
      position: "absolute",
      top: "50%", left: "50%",
      width: w, height: h,
      marginTop: -h / 2, marginLeft: -w / 2,
      borderRadius: "50%",
      border: `1.5px solid transparent`,
      borderTopColor: `rgba(79,209,255,${opacity})`,
      borderRightColor: `rgba(0,217,255,${opacity * 0.5})`,
      animation: `${reverse ? "hm-vortex-arm-r" : "hm-vortex-arm"} ${speed}s ${delay}s linear infinite`,
      pointerEvents: "none",
    }} />
  );
}

/* ── Inner vortex current lines (SVG wavy lines) ─────────────── */
function VortexCurrentLines({ size, speed }) {
  const cx = size / 2;
  const cy = size / 2;
  const r  = size * 0.38;
  // 4 spiral-like arcs at different offsets
  const arcs = [
    { rx: r * 0.95, ry: r * 0.42, rotation: 0,   color: "rgba(79,209,255,0.45)", w: 1.2 },
    { rx: r * 0.82, ry: r * 0.35, rotation: 55,  color: "rgba(0,217,255,0.30)", w: 0.8 },
    { rx: r * 0.65, ry: r * 0.28, rotation: 120, color: "rgba(120,230,255,0.35)", w: 1 },
    { rx: r * 0.5,  ry: r * 0.22, rotation: 210, color: "rgba(0,217,255,0.22)", w: 0.7 },
  ];
  return (
    <svg
      style={{
        position: "absolute", top: 0, left: 0,
        width: size, height: size,
        animation: `hm-vortex-arm ${speed}s linear infinite`,
        pointerEvents: "none",
        overflow: "visible",
      }}
      viewBox={`0 0 ${size} ${size}`}
    >
      {arcs.map((arc, i) => (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx={arc.rx}
          ry={arc.ry}
          fill="none"
          stroke={arc.color}
          strokeWidth={arc.w}
          strokeDasharray={`${arc.rx * 0.9} ${arc.rx * 0.6}`}
          transform={`rotate(${arc.rotation}, ${cx}, ${cy})`}
          strokeLinecap="round"
        />
      ))}
      {/* Counter-rotating second set */}
      {arcs.map((arc, i) => (
        <ellipse
          key={`r${i}`}
          cx={cx}
          cy={cy}
          rx={arc.rx * 0.72}
          ry={arc.ry * 0.72}
          fill="none"
          stroke={arc.color.replace(/[\d.]+\)$/, m => String(Math.max(0, parseFloat(m) - 0.1) + ")"))}
          strokeWidth={arc.w * 0.7}
          strokeDasharray={`${arc.rx * 0.5} ${arc.rx * 1.1}`}
          transform={`rotate(${arc.rotation + 30}, ${cx}, ${cy})`}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/* ── Single orbiting droplet with optional splash trail ─────── */
function Droplet({ size, radius, startAngle, dropSize, speed, delay, showTrail, blurPx }) {
  return (
    <div style={{
      position: "absolute", top: "50%", left: "50%",
      "--r": `${radius}px`,
      "--start": `${startAngle}deg`,
      width: dropSize, height: dropSize * 1.45,
      borderRadius: "50% 50% 50% 50% / 65% 65% 35% 35%",
      background: "radial-gradient(ellipse at 38% 28%, rgba(255,255,255,0.95) 0%, #7EEEFF 35%, #00D9FF 75%)",
      boxShadow: `0 0 ${dropSize * 1.0}px rgba(0,217,255,0.75), 0 0 ${dropSize * 0.4}px rgba(255,255,255,0.4)`,
      filter: blurPx > 0 ? `blur(${blurPx}px)` : "none",
      transformOrigin: "0 0",
      transform: `rotate(${startAngle}deg) translateX(${radius}px) translateY(-50%)`,
      animation: `hm-orbit ${speed}s ${delay}s linear infinite`,
    }}>
      {showTrail && (
        <div style={{
          position: "absolute",
          top: "50%", right: "100%",
          width: dropSize * 3.5, height: dropSize * 0.5,
          marginTop: -dropSize * 0.25,
          background: "linear-gradient(90deg, transparent, rgba(0,217,255,0.35))",
          borderRadius: dropSize,
          animation: `hm-trail ${speed}s ${delay}s linear infinite`,
          transformOrigin: "right center",
        }} />
      )}
    </div>
  );
}

/* ── Bubble ─────────────────────────────────────────────────── */
function Bubble({ x, y, s, delay }) {
  return (
    <div style={{
      position: "absolute", left: x, top: y,
      width: s, height: s, borderRadius: "50%",
      background: "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.65), rgba(0,217,255,0.18))",
      border: "0.5px solid rgba(79,209,255,0.5)",
      animation: `hm-bubble 2.2s ${delay}s ease-out infinite`,
      pointerEvents: "none",
    }} />
  );
}

/* ── Main Component ──────────────────────────────────────────── */
export default function HydroModeAvatar({
  size = 140,
  animationState = "idle",
  audioAmplitude = 0,
  quality = "high",
}) {
  useEffect(() => { injectStyles(); }, []);

  const p = STATE_PARAMS[animationState] || STATE_PARAMS.idle;
  const r = size / 2;
  const isCelebration = animationState === "celebration";
  const isSpeaking    = animationState === "speaking";
  const isThinking    = animationState === "thinking";

  const ampBoost  = isSpeaking ? clamp(audioAmplitude, 0, 1) * 0.6 : 0;
  const waveScale = p.waveAmp + ampBoost;

  const dropletCount = quality === "low" ? 3 : quality === "medium" ? 6 : 10;
  const bubbleCount  = quality === "low" ? 0 : Math.min(p.bubbles, quality === "medium" ? 4 : 8);

  // Each droplet: outer ring (larger, sharp) and inner ring (smaller, blurred for depth)
  const droplets = Array.from({ length: dropletCount }, (_, i) => {
    const outerRing  = i % 3 !== 2;
    const radius     = outerRing ? r * 1.38 : r * 1.18;
    const startAngle = (i / dropletCount) * 360;
    const dropSize   = size * (0.036 + (i % 4) * 0.01);
    const speed      = p.orbitSpeed + (i % 3) * 0.7;
    const delay      = (i / dropletCount) * speed;
    const blurPx     = outerRing ? 0 : (i % 2 === 0 ? 0.6 : 0);
    const showTrail  = quality === "high" && i % 3 === 0;
    return { radius, startAngle, dropSize, speed, delay, blurPx, showTrail };
  });

  return (
    <div style={{
      width: size,
      height: size + size * 0.32,
      position: "relative", flexShrink: 0,
      display: "flex", flexDirection: "column", alignItems: "center",
    }}>

      {/* ── 1. Outer ambient glow halo ──────────────────────── */}
      <div style={{
        position: "absolute",
        top: -size * 0.15, left: -size * 0.15,
        width: size * 1.3, height: size * 1.3,
        borderRadius: "50%",
        background: `radial-gradient(circle, rgba(0,217,255,${p.glowOpacity * 0.18}) 0%, rgba(0,100,200,0.06) 55%, transparent 75%)`,
        animation: p.breathe,
        pointerEvents: "none",
      }} />

      {/* ── 3. Fresnel rim ring (sharp bright edge) ─────────── */}
      <div style={{
        position: "absolute", top: 0, left: 0,
        width: size, height: size, borderRadius: "50%",
        boxShadow: `
          inset 0 0 ${size * 0.06}px rgba(255,255,255,0.18),
          inset 0 ${-size * 0.02}px ${size * 0.08}px rgba(0,217,255,0.12),
          0 0 0 ${size * 0.018}px rgba(140,235,255,0.55),
          0 0 0 ${size * 0.034}px rgba(0,217,255,0.25),
          0 0 ${size * 0.22}px rgba(0,217,255,0.5),
          0 0 ${size * 0.45}px rgba(0,217,255,0.15)
        `,
        animation: p.breathe,
        pointerEvents: "none",
        borderRadius: "50%",
        border: "none",
      }} />

      {/* ── Sphere body (overflow hidden) ───────────────────── */}
      <div style={{
        position: "absolute", top: 0, left: 0,
        width: size, height: size, borderRadius: "50%",
        overflow: "hidden",
        // Base dark ocean gradient
        background: `radial-gradient(circle at 50% 50%,
          rgba(0,30,60,0.92) 0%,
          rgba(0,50,110,0.88) 35%,
          rgba(0,80,155,0.82) 60%,
          rgba(0,100,180,0.72) 80%,
          rgba(0,120,200,0.55) 100%)`,
        animation: p.breathe,
      }}>

        {/* ── 5. Volumetric depth layer 1 — deep dark base ──── */}
        <div style={{
          position: "absolute", inset: 0,
          background: `radial-gradient(ellipse at 50% 60%,
            rgba(0,15,40,0.65) 0%,
            rgba(0,40,90,0.4) 45%,
            transparent 75%)`,
          pointerEvents: "none",
        }} />

        {/* ── 5. Volumetric depth layer 2 — mid-water ─────── */}
        <div style={{
          position: "absolute", inset: 0,
          background: `radial-gradient(ellipse at 50% 40%,
            transparent 20%,
            rgba(0,100,190,0.3) 50%,
            rgba(0,60,140,0.45) 75%,
            transparent 100%)`,
          animation: `hm-vortex-arm 14s ease-in-out infinite`,
          pointerEvents: "none",
        }} />

        {/* ── 5. Volumetric depth layer 3 — near-surface teal ─ */}
        <div style={{
          position: "absolute", inset: 0,
          background: `radial-gradient(ellipse at 45% 35%,
            rgba(0,200,240,0.12) 0%,
            rgba(0,160,220,0.08) 40%,
            transparent 70%)`,
          animation: `hm-vortex-arm-r 20s linear infinite`,
          pointerEvents: "none",
        }} />

        {/* ── 1. Vortex current lines (SVG arcs) ───────────── */}
        <VortexCurrentLines size={size} speed={p.vortexSpeed} />

        {/* ── 1. Vortex spinning arms (ring fragments) ─────── */}
        <VortexArm size={size} speed={p.vortexSpeed * 0.9}  delay={0}   rotation={0}   opacity={0.45} reverse={false} />
        <VortexArm size={size} speed={p.vortexSpeed * 0.65} delay={0.3} rotation={72}  opacity={0.30} reverse={true}  />
        <VortexArm size={size} speed={p.vortexSpeed * 1.2}  delay={0.6} rotation={144} opacity={0.22} reverse={false} />
        {quality === "high" && (
          <>
            <VortexArm size={size} speed={p.vortexSpeed * 0.8} delay={1.1} rotation={216} opacity={0.18} reverse={true} />
            <VortexArm size={size} speed={p.vortexSpeed * 1.5} delay={0.9} rotation={288} opacity={0.14} reverse={false} />
          </>
        )}

        {/* Water surface wave 1 */}
        <div style={{
          position: "absolute",
          bottom: `${size * (0.3 - (waveScale - 1) * 0.04)}px`,
          left: 0, width: "200%", height: `${size * 0.55}px`,
          background: `linear-gradient(180deg,
            rgba(0,217,255,0) 0%,
            rgba(0,217,255,0.18) 18%,
            rgba(0,160,225,0.42) 50%,
            rgba(0,90,175,0.65) 100%)`,
          borderRadius: "40% 50% 0 0 / 22% 26% 0 0",
          animation: `hm-wave-1 ${p.waveSpeed} linear infinite`,
          transform: `scaleY(${waveScale * 0.88})`,
          transformOrigin: "bottom center",
        }} />

        {/* Water surface wave 2 */}
        <div style={{
          position: "absolute",
          bottom: `${size * (0.26 - (waveScale - 1) * 0.032)}px`,
          left: "-50%", width: "200%", height: `${size * 0.48}px`,
          background: `linear-gradient(180deg,
            rgba(79,209,255,0) 0%,
            rgba(79,209,255,0.14) 22%,
            rgba(0,130,210,0.40) 58%,
            rgba(0,70,155,0.58) 100%)`,
          borderRadius: "45% 40% 0 0 / 24% 20% 0 0",
          animation: `hm-wave-2 ${p.waveSpeed} linear infinite`,
          transform: `scaleY(${waveScale})`,
          transformOrigin: "bottom center",
        }} />

        {/* ── 4. Dark void ring surrounding core ───────────── */}
        <div style={{
          position: "absolute",
          top: "50%", left: "50%",
          width: size * 0.34, height: size * 0.34,
          marginTop: -size * 0.17, marginLeft: -size * 0.17,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(0,8,22,0.92) 0%, rgba(0,20,50,0.75) 60%, transparent 100%)",
          pointerEvents: "none",
        }} />

        {/* ── 4. Crisp glowing ring — the core ─────────────── */}
        <div style={{
          position: "absolute",
          top: "50%", left: "50%",
          width: size * 0.28, height: size * 0.28,
          marginTop: -size * 0.14, marginLeft: -size * 0.14,
          borderRadius: "50%",
          background: "transparent",
          border: `${size * 0.018}px solid rgba(0,217,255,0.9)`,
          boxShadow: `
            0 0 ${size * 0.06}px rgba(0,217,255,1),
            0 0 ${size * 0.14}px rgba(0,217,255,0.6),
            inset 0 0 ${size * 0.04}px rgba(0,217,255,0.5)
          `,
          animation: `hm-pulse-ring ${p.corePulse} ease-in-out infinite`,
          pointerEvents: "none",
        }} />

        {/* Inner core white center dot */}
        <div style={{
          position: "absolute",
          top: "50%", left: "50%",
          width: size * 0.08, height: size * 0.08,
          marginTop: -size * 0.04, marginLeft: -size * 0.04,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(0,217,255,0.7) 60%, transparent 100%)",
          boxShadow: `0 0 ${size * 0.06}px rgba(255,255,255,0.9), 0 0 ${size * 0.1}px rgba(0,217,255,0.8)`,
          animation: `hm-glow ${p.corePulse} ease-in-out infinite`,
          pointerEvents: "none",
        }} />

        {/* ── 3. Fresnel specular highlight (top-left) ──────── */}
        <div style={{
          position: "absolute",
          top: "5%", left: "12%",
          width: "38%", height: "25%",
          background: "radial-gradient(ellipse at 40% 40%, rgba(255,255,255,0.32) 0%, rgba(180,240,255,0.12) 50%, transparent 75%)",
          borderRadius: "50%",
          pointerEvents: "none",
        }} />
        {/* Secondary Fresnel arc — right edge */}
        <div style={{
          position: "absolute",
          top: "15%", right: "5%",
          width: "22%", height: "55%",
          background: "radial-gradient(ellipse at 80% 50%, rgba(140,235,255,0.22) 0%, transparent 70%)",
          borderRadius: "50%",
          pointerEvents: "none",
        }} />

        {/* Scanning sweep (thinking/speaking) */}
        {(isThinking || isSpeaking) && (
          <div style={{
            position: "absolute", left: 0, right: 0, height: "18%",
            background: `linear-gradient(180deg, transparent, rgba(0,217,255,${isSpeaking ? ".22" : ".15"}), transparent)`,
            animation: `hm-scan ${isThinking ? "1.8s" : "1.2s"} ease-in-out infinite`,
          }} />
        )}

        {/* Internal bubbles */}
        {quality !== "low" && Array.from({ length: Math.min(bubbleCount, 6) }, (_, i) => (
          <Bubble
            key={i}
            x={`${18 + i * 13}%`}
            y={`${52 + (i % 3) * 12}%`}
            s={size * (0.028 + (i % 3) * 0.012)}
            delay={i * 0.45}
          />
        ))}
      </div>

      {/* ── 2. Celebration flash ────────────────────────────── */}
      {isCelebration && (
        <div style={{
          position: "absolute", inset: -8, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(0,217,255,0.3) 0%, transparent 70%)",
          animation: "hm-flash 0.8s ease-out forwards",
          pointerEvents: "none",
        }} />
      )}

      {/* ── 2. Orbiting droplets (outer rim) ───────────────── */}
      {quality !== "low" && droplets.map((d, i) => (
        <Droplet key={i} size={size} {...d} />
      ))}

      {/* ── 2. Celebration burst droplets ──────────────────── */}
      {isCelebration && quality === "high" && Array.from({ length: 12 }, (_, i) => {
        const a    = (i / 12) * Math.PI * 2;
        const dist = size * (0.55 + (i % 3) * 0.1);
        return (
          <div key={i} style={{
            position: "absolute", top: "50%", left: "50%",
            width: size * 0.04, height: size * 0.055,
            borderRadius: "50%",
            background: "#00D9FF",
            boxShadow: "0 0 6px rgba(0,217,255,0.8)",
            "--bx": `${Math.cos(a) * dist}px`,
            "--by": `${Math.sin(a) * dist}px`,
            animation: "hm-burst 0.7s ease-out forwards",
          }} />
        );
      })}

      {/* ── 6. Floor light-pool (holographic projection below) ─ */}
      <div style={{
        position: "absolute",
        top: size * 0.92,
        left: "50%",
        width: size * 0.78,
        height: size * 0.14,
        pointerEvents: "none",
      }}>
        {/* Primary pool ellipse */}
        <div style={{
          position: "absolute",
          top: 0, left: "50%",
          width: "100%", height: "100%",
          transform: "translateX(-50%)",
          borderRadius: "50%",
          background: `radial-gradient(ellipse at 50% 50%,
            rgba(0,217,255,0.22) 0%,
            rgba(0,140,210,0.12) 50%,
            transparent 75%)`,
          boxShadow: "0 0 18px rgba(0,217,255,0.18)",
          animation: `hm-pool-pulse 3s ease-in-out infinite`,
        }} />

        {/* Ripple rings expanding outward */}
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            position: "absolute",
            top: `${i * 2}px`,
            left: `${i * (size * 0.78 * 0.06)}px`,
            right: `${i * (size * 0.78 * 0.06)}px`,
            height: "100%",
            borderRadius: "50%",
            border: `1px solid rgba(0,217,255,${0.4 - i * 0.1})`,
            animation: `hm-pool-ripple ${2.2 + i * 0.55}s ${i * 0.4}s ease-out infinite`,
          }} />
        ))}

        {/* Bright center caustic line */}
        <div style={{
          position: "absolute",
          bottom: 2, left: "25%", right: "25%", height: 1.5,
          background: "linear-gradient(90deg, transparent, rgba(0,217,255,0.7), rgba(255,255,255,0.4), rgba(0,217,255,0.7), transparent)",
          borderRadius: 2,
          animation: "hm-glow 2s ease-in-out infinite",
        }} />
      </div>
    </div>
  );
}