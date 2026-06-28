/**
 * MaxAICoreAvatar
 * Pure CSS/SVG animated AI core visuals — no robot/humanoid imagery.
 * Five distinct designs, each self-contained.
 */
import { useEffect, useRef } from "react";

const STYLE_ID = "max-aicore-styles";
function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = `
    @keyframes aic-spin-cw   { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes aic-spin-ccw  { from{transform:rotate(0deg)} to{transform:rotate(-360deg)} }
    @keyframes aic-breathe   { 0%,100%{transform:scale(1);opacity:.85} 50%{transform:scale(1.08);opacity:1} }
    @keyframes aic-orb-pulse { 0%,100%{transform:scale(1);filter:brightness(1)} 50%{transform:scale(1.06);filter:brightness(1.25)} }
    @keyframes aic-ring-ping { 0%{transform:scale(.9);opacity:.7} 100%{transform:scale(1.5);opacity:0} }
    @keyframes aic-wave      { 0%,100%{transform:scaleY(.3)} 50%{transform:scaleY(1)} }
    @keyframes aic-dash      { 0%{stroke-dashoffset:0} 100%{stroke-dashoffset:-200} }
    @keyframes aic-float     { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
    @keyframes aic-glow      { 0%,100%{opacity:.4} 50%{opacity:1} }
    @keyframes aic-particle  { 0%{transform:translate(0,0);opacity:0} 15%{opacity:.8} 85%{opacity:.5} 100%{transform:translate(var(--px),var(--py));opacity:0} }
    @keyframes aic-scan      { 0%{transform:translateY(-100%)} 100%{transform:translateY(300%)} }
    @keyframes aic-neural    { 0%,100%{opacity:.2} 50%{opacity:.9} }
    @keyframes aic-conic     { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
    @keyframes aic-data-flow { 0%{stroke-dashoffset:100} 100%{stroke-dashoffset:0} }
    @keyframes aic-symbol    { 0%,100%{opacity:.6;transform:scale(.96)} 50%{opacity:1;transform:scale(1.04)} }
    @keyframes aic-orbit     { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
    @keyframes aic-plasma    { 0%,100%{opacity:.5;transform:scale(.95)} 50%{opacity:1;transform:scale(1.05)} }
    @keyframes aic-eye-scan  { 0%{transform:rotate(-30deg);opacity:.8} 50%{transform:rotate(30deg);opacity:1} 100%{transform:rotate(-30deg);opacity:.8} }
    @keyframes aic-radar     { 0%{transform:scale(.7);opacity:.9} 100%{transform:scale(2.2);opacity:0} }
    @keyframes aic-galaxy    { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
    @keyframes aic-blink     { 0%,90%,100%{transform:scaleY(1)} 95%{transform:scaleY(0.05)} }
    @keyframes aic-loop      { 0%{stroke-dashoffset:0} 100%{stroke-dashoffset:-600} }
    @keyframes aic-waveform  { 0%,100%{transform:scaleY(.2)} 50%{transform:scaleY(1)} }
    @keyframes aic-station   { 0%,100%{opacity:.25} 50%{opacity:.9} }
    @keyframes aic-warp      { 0%{transform:rotate(0deg) scale(1)} 50%{transform:rotate(180deg) scale(1.08)} 100%{transform:rotate(360deg) scale(1)} }
    @keyframes aic-gravity   { 0%{transform:translate(0,0) scale(1);opacity:.6} 100%{transform:translate(var(--gx),var(--gy)) scale(.2);opacity:0} }
    @keyframes aic-distort   { 0%,100%{opacity:.3;transform:scale(1)} 50%{opacity:.7;transform:scale(1.12)} }
  `;
  document.head.appendChild(el);
}

/* ── 1. Holographic Energy Orb ──────────────────────────────────── */
export function HoloEnergyOrb({ size = 140, accent = "#00E5FF" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      {/* Expanding ping rings */}
      {[0, 0.7, 1.4].map(d => (
        <div key={d} style={{
          position: "absolute", inset: -8, borderRadius: "50%",
          border: `1px solid ${accent}60`,
          animation: `aic-ring-ping 2.4s ${d}s ease-out infinite`,
          pointerEvents: "none",
        }} />
      ))}
      {/* Outer rotating ring */}
      <div style={{
        position: "absolute", inset: -6, borderRadius: "50%",
        border: `1.5px solid ${accent}40`,
        borderTopColor: `${accent}CC`,
        animation: "aic-spin-cw 6s linear infinite",
        pointerEvents: "none",
      }} />
      {/* Counter ring */}
      <div style={{
        position: "absolute", inset: -14, borderRadius: "50%",
        border: `1px solid rgba(122,92,255,0.3)`,
        borderBottomColor: "rgba(122,92,255,0.8)",
        animation: "aic-spin-ccw 9s linear infinite",
        pointerEvents: "none",
      }} />
      {/* Orb body */}
      <div style={{
        width: size, height: size, borderRadius: "50%",
        background: `radial-gradient(circle at 35% 35%, ${accent}CC 0%, ${accent}55 30%, rgba(0,30,60,0.9) 70%, rgba(0,10,30,1) 100%)`,
        boxShadow: `0 0 30px ${accent}60, 0 0 60px ${accent}25, inset 0 0 30px ${accent}20`,
        animation: "aic-orb-pulse 3.5s ease-in-out infinite",
        position: "relative", overflow: "hidden",
      }}>
        {/* Scanning line */}
        <div style={{
          position: "absolute", left: 0, right: 0, height: "25%",
          background: `linear-gradient(180deg, transparent, ${accent}30, transparent)`,
          animation: "aic-scan 3s ease-in-out infinite",
        }} />
        {/* Highlight */}
        <div style={{
          position: "absolute", top: "8%", left: "20%", width: "40%", height: "30%",
          background: "radial-gradient(ellipse, rgba(255,255,255,0.25) 0%, transparent 70%)",
          borderRadius: "50%",
        }} />
        {/* Waveform bars */}
        <div style={{ position: "absolute", bottom: "22%", left: "50%", transform: "translateX(-50%)", display: "flex", gap: 3, alignItems: "flex-end" }}>
          {[8,14,20,26,20,14,8].map((h, i) => (
            <div key={i} style={{
              width: size * 0.04, height: h * (size / 140), borderRadius: 2,
              background: `${accent}CC`,
              transformOrigin: "bottom",
              animation: `aic-wave .9s ${i * 0.12}s ease-in-out infinite`,
            }} />
          ))}
        </div>
        {/* Center M symbol */}
        <div style={{
          position: "absolute", top: "25%", left: "50%", transform: "translateX(-50%)",
          fontSize: size * 0.28, fontWeight: 900, color: "rgba(255,255,255,0.9)",
          fontFamily: "Inter, sans-serif", letterSpacing: "-0.04em",
          textShadow: `0 0 20px ${accent}`,
          animation: "aic-glow 2s ease-in-out infinite",
        }}>M</div>
      </div>
    </div>
  );
}

/* ── 2. Digital Consciousness Sphere ───────────────────────────── */
export function DigitalSphere({ size = 140, accent = "#A78BFA" }) {
  useEffect(() => injectStyles(), []);
  const nodes = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const rx = size * 0.36, ry = size * 0.22;
    return { x: size / 2 + Math.cos(a) * rx, y: size / 2 + Math.sin(a) * ry * (Math.cos(a * 0.5) > 0 ? 1 : 0.6) };
  });
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      {/* Outer glow */}
      <div style={{
        position: "absolute", inset: -10, borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}25 0%, transparent 70%)`,
        animation: "aic-breathe 4s ease-in-out infinite",
        pointerEvents: "none",
      }} />
      {/* Rotating rings */}
      {[0, 60, 120].map((tilt, i) => (
        <div key={i} style={{
          position: "absolute", inset: size * 0.08, borderRadius: "50%",
          border: `1px solid ${accent}${["50","35","20"][i]}`,
          transform: `rotateX(${tilt}deg)`,
          animation: `${i % 2 === 0 ? "aic-spin-cw" : "aic-spin-ccw"} ${[8,11,14][i]}s linear infinite`,
        }} />
      ))}
      {/* SVG neural net */}
      <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
        {nodes.map((n, i) => nodes.slice(i + 1).map((m, j) => (
          Math.abs(i - (i + 1 + j)) < 3 && (
            <line key={`${i}-${j}`} x1={n.x} y1={n.y} x2={m.x} y2={m.y}
              stroke={accent} strokeWidth="0.6" strokeOpacity="0.25"
              style={{ animation: `aic-neural ${2 + i * 0.3}s ${j * 0.2}s ease-in-out infinite` }} />
          )
        )))}
        {nodes.map((n, i) => (
          <circle key={i} cx={n.x} cy={n.y} r={2.5} fill={accent}
            style={{ animation: `aic-neural ${1.5 + i * 0.2}s ${i * 0.15}s ease-in-out infinite` }} />
        ))}
      </svg>
      {/* Core sphere */}
      <div style={{
        position: "absolute", inset: size * 0.18, borderRadius: "50%",
        background: `radial-gradient(circle at 38% 38%, ${accent}BB 0%, ${accent}44 40%, rgba(10,5,30,0.95) 100%)`,
        boxShadow: `0 0 25px ${accent}50, 0 0 50px ${accent}18`,
        animation: "aic-orb-pulse 3s ease-in-out infinite",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <div style={{
          fontSize: size * 0.2, fontWeight: 900, color: "rgba(255,255,255,0.95)",
          fontFamily: "Inter, sans-serif", textShadow: `0 0 15px ${accent}`,
          animation: "aic-glow 2.5s ease-in-out infinite",
        }}>AI</div>
      </div>
    </div>
  );
}

/* ── 3. Glowing AI Core ─────────────────────────────────────────── */
export function GlowingAICore({ size = 140, accent = "#10B981" }) {
  useEffect(() => injectStyles(), []);
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      {/* Multi-layer glow */}
      <div style={{ position: "absolute", inset: -20, borderRadius: "50%", background: `radial-gradient(circle, ${accent}18 0%, transparent 65%)`, animation: "aic-breathe 4s ease-in-out infinite", pointerEvents: "none" }} />
      {/* Hex grid bg */}
      <div style={{
        position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden",
        background: `radial-gradient(circle, rgba(0,30,20,0.95) 0%, rgba(0,10,10,1) 100%)`,
        boxShadow: `0 0 40px ${accent}45, 0 0 80px ${accent}15`,
      }}>
        <svg width={size} height={size} style={{ position: "absolute", opacity: 0.12 }}>
          <defs>
            <pattern id="hex" x="0" y="0" width="20" height="17.3" patternUnits="userSpaceOnUse">
              <polygon points="10,0 20,5 20,15 10,20 0,15 0,5" fill="none" stroke={accent} strokeWidth="0.8"/>
            </pattern>
          </defs>
          <rect width={size} height={size} fill="url(#hex)"/>
        </svg>
        {/* Scan sweep */}
        <div style={{
          position: "absolute", left: 0, right: 0, height: "30%",
          background: `linear-gradient(180deg, transparent, ${accent}25, transparent)`,
          animation: "aic-scan 2.8s ease-in-out infinite",
        }} />
      </div>
      {/* Rotating dashed ring */}
      <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
        <circle cx={size/2} cy={size/2} r={size/2 - 4} fill="none" stroke={accent} strokeWidth="1.5"
          strokeDasharray="8 6" strokeOpacity="0.5"
          style={{ transformOrigin: `${size/2}px ${size/2}px`, animation: "aic-spin-cw 8s linear infinite" }} />
        <circle cx={size/2} cy={size/2} r={size/2 - 14} fill="none" stroke={accent} strokeWidth="1"
          strokeDasharray="4 10" strokeOpacity="0.3"
          style={{ transformOrigin: `${size/2}px ${size/2}px`, animation: "aic-spin-ccw 12s linear infinite" }} />
        {/* Data flow arc */}
        <path d={`M ${size/2} 8 A ${size/2-8} ${size/2-8} 0 0 1 ${size-8} ${size/2}`}
          fill="none" stroke={accent} strokeWidth="2" strokeOpacity="0.7"
          strokeDasharray="20 80" style={{ animation: "aic-dash 2s linear infinite" }} />
      </svg>
      {/* Core circle */}
      <div style={{
        position: "absolute", inset: size * 0.22, borderRadius: "50%",
        background: `radial-gradient(circle at 35% 30%, ${accent}AA 0%, ${accent}30 60%, transparent 100%)`,
        boxShadow: `0 0 30px ${accent}60`,
        animation: "aic-orb-pulse 3.5s ease-in-out infinite",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {/* Waveform */}
        <div style={{ display: "flex", gap: 2.5, alignItems: "center" }}>
          {[5,9,14,18,14,9,5].map((h, i) => (
            <div key={i} style={{
              width: 2.5, height: h, borderRadius: 2,
              background: `rgba(255,255,255,0.9)`,
              transformOrigin: "center",
              animation: `aic-wave 1s ${i * 0.1}s ease-in-out infinite`,
            }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 4. Animated Max Symbol ─────────────────────────────────────── */
export function AnimatedMaxSymbol({ size = 140, accent = "#F59E0B" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      {/* Outer glow field */}
      <div style={{ position: "absolute", inset: -16, borderRadius: "50%", background: `radial-gradient(circle, ${accent}20 0%, transparent 65%)`, animation: "aic-breathe 3.5s ease-in-out infinite", pointerEvents: "none" }} />
      {/* Background disc */}
      <div style={{
        width: size, height: size, borderRadius: "50%",
        background: `radial-gradient(circle at 40% 40%, rgba(40,25,0,0.98) 0%, rgba(15,10,0,1) 100%)`,
        boxShadow: `0 0 35px ${accent}45, 0 0 70px ${accent}18`,
        position: "relative", overflow: "hidden",
      }}>
        <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
          {/* Orbit rings */}
          {[0.75, 0.88].map((s, i) => (
            <circle key={i} cx={r} cy={r} r={r * s - 3} fill="none"
              stroke={accent} strokeWidth="1" strokeOpacity={i === 0 ? "0.3" : "0.15"}
              strokeDasharray="6 4"
              style={{ transformOrigin: `${r}px ${r}px`, animation: `${i%2===0?"aic-spin-cw":"aic-spin-ccw"} ${[7,11][i]}s linear infinite` }} />
          ))}
          {/* Energy arcs */}
          {[0, 72, 144, 216, 288].map((angle, i) => (
            <path key={i} d={`M ${r} ${r} L ${r + Math.cos((angle*Math.PI)/180) * r * 0.7} ${r + Math.sin((angle*Math.PI)/180) * r * 0.7}`}
              stroke={accent} strokeWidth="1" strokeOpacity="0.2"
              style={{ animation: `aic-glow ${1.5 + i * 0.3}s ${i * 0.2}s ease-in-out infinite` }} />
          ))}
        </svg>
        {/* Scan sweep */}
        <div style={{ position: "absolute", left: 0, right: 0, height: "20%", background: `linear-gradient(180deg, transparent, ${accent}20, transparent)`, animation: "aic-scan 3.5s ease-in-out infinite" }} />
      </div>
      {/* MAX text overlay */}
      <div style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column",
      }}>
        <div style={{
          fontSize: size * 0.32, fontWeight: 900, color: accent,
          fontFamily: "Inter, sans-serif", letterSpacing: "0.05em",
          textShadow: `0 0 20px ${accent}, 0 0 40px ${accent}80`,
          animation: "aic-symbol 3s ease-in-out infinite",
          lineHeight: 1,
        }}>MAX</div>
        {/* Underline data stream */}
        <div style={{ width: size * 0.55, height: 2, marginTop: 4, borderRadius: 2, background: `linear-gradient(90deg, transparent, ${accent}, transparent)`, animation: "aic-glow 2s ease-in-out infinite" }} />
        <div style={{ fontSize: size * 0.085, color: `${accent}80`, letterSpacing: "0.22em", marginTop: 3, fontFamily: "Inter, sans-serif", fontWeight: 600 }}>AI OS</div>
      </div>
    </div>
  );
}

/* ── 5. Neural Intelligence Visualization ───────────────────────── */
export function NeuralViz({ size = 140, accent = "#C084FC" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  // Build neural layers: input(4) → hidden(6) → hidden(6) → output(4)
  const layers = [
    [0.2, [0.2, 0.38, 0.56, 0.74]],
    [0.4, [0.12, 0.27, 0.42, 0.57, 0.72, 0.87]],
    [0.6, [0.12, 0.27, 0.42, 0.57, 0.72, 0.87]],
    [0.8, [0.2, 0.38, 0.56, 0.74]],
  ];
  const nodeCoords = layers.flatMap(([xRatio, yRatios]) =>
    yRatios.map(yRatio => ({ x: r * 2 * xRatio, y: r * 2 * yRatio }))
  );
  const edges = [];
  const layerNodes = layers.map(([xR, yRs]) => yRs.map(yR => ({ x: r*2*xR, y: r*2*yR })));
  for (let l = 0; l < layerNodes.length - 1; l++) {
    for (const a of layerNodes[l]) {
      for (const b of layerNodes[l + 1]) {
        edges.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
    }
  }

  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      {/* Glow aura */}
      <div style={{ position: "absolute", inset: -14, borderRadius: "50%", background: `radial-gradient(circle, ${accent}22 0%, transparent 65%)`, animation: "aic-breathe 4s ease-in-out infinite", pointerEvents: "none" }} />
      {/* Background */}
      <div style={{
        width: size, height: size, borderRadius: "50%",
        background: "radial-gradient(circle at 50% 50%, rgba(20,5,40,0.97) 0%, rgba(5,2,15,1) 100%)",
        boxShadow: `0 0 35px ${accent}40, 0 0 70px ${accent}15`,
        overflow: "hidden", position: "relative",
      }}>
        {/* Scan line */}
        <div style={{ position: "absolute", left: 0, right: 0, height: "18%", background: `linear-gradient(180deg, transparent, ${accent}18, transparent)`, animation: "aic-scan 4s ease-in-out infinite" }} />
        <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
          {/* Clip to circle */}
          <defs>
            <clipPath id="ncircle"><circle cx={r} cy={r} r={r - 2} /></clipPath>
          </defs>
          <g clipPath="url(#ncircle)">
            {/* Edges */}
            {edges.map((e, i) => (
              <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
                stroke={accent} strokeWidth="0.5" strokeOpacity="0.18"
                style={{ animation: `aic-neural ${2 + (i % 5) * 0.4}s ${(i % 7) * 0.15}s ease-in-out infinite` }} />
            ))}
            {/* Data flow pulses on edges */}
            {edges.filter((_, i) => i % 5 === 0).map((e, i) => (
              <circle key={i} r="2" fill={accent} fillOpacity="0.7">
                <animateMotion dur={`${1.5 + i * 0.3}s`} repeatCount="indefinite" begin={`${i * 0.4}s`}>
                  <mpath href={`#path${i}`} />
                </animateMotion>
              </circle>
            ))}
            {/* Nodes */}
            {nodeCoords.map((n, i) => (
              <g key={i}>
                <circle cx={n.x} cy={n.y} r={4} fill={accent} fillOpacity="0.15" />
                <circle cx={n.x} cy={n.y} r={2.5} fill={accent} fillOpacity="0.8"
                  style={{ animation: `aic-neural ${1.5 + i * 0.15}s ${i * 0.08}s ease-in-out infinite` }} />
              </g>
            ))}
          </g>
          {/* Outer orbit ring */}
          <circle cx={r} cy={r} r={r - 3} fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.3"
            strokeDasharray="8 5"
            style={{ transformOrigin: `${r}px ${r}px`, animation: "aic-spin-cw 10s linear infinite" }} />
        </svg>
      </div>
      {/* Center label */}
      <div style={{
        position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
        display: "flex", flexDirection: "column", alignItems: "center",
      }}>
        <div style={{ width: size * 0.18, height: size * 0.18, borderRadius: "50%", background: `radial-gradient(circle, ${accent}CC 0%, ${accent}33 100%)`, boxShadow: `0 0 20px ${accent}`, animation: "aic-orb-pulse 2.5s ease-in-out infinite" }} />
      </div>
    </div>
  );
}

/* ── 6. Command Nexus ───────────────────────────────────────────── */
export function CommandNexus({ size = 140, accent = "#00E5FF" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  const rings = [0.92, 0.76, 0.60];
  const packets = Array.from({ length: 8 }, (_, i) => i);
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -18, borderRadius: "50%", background: `radial-gradient(circle, ${accent}18 0%, transparent 65%)`, animation: "aic-breathe 4s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id="cn-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0a1a30" />
            <stop offset="100%" stopColor="#020810" />
          </radialGradient>
          <filter id="cn-glow"><feGaussianBlur stdDeviation="2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <circle cx={r} cy={r} r={r - 1} fill="url(#cn-bg)" />
        {rings.map((rs, i) => (
          <circle key={i} cx={r} cy={r} r={r * rs} fill="none"
            stroke={i === 0 ? accent : i === 1 ? "#0066FF" : `${accent}80`}
            strokeWidth={i === 0 ? 1.5 : 1}
            strokeDasharray={i === 0 ? "12 4" : i === 1 ? "6 8" : "3 12"}
            strokeOpacity={i === 0 ? 0.7 : 0.4}
            style={{ transformOrigin: `${r}px ${r}px`, animation: `${i%2===0?"aic-spin-cw":"aic-spin-ccw"} ${[7,11,5][i]}s linear infinite` }} />
        ))}
        {/* Tactical UI bracket corners */}
        {[[r*0.3,r*0.3],[r*1.7-r*0.3,r*0.3],[r*0.3,r*1.7-r*0.3],[r*1.7-r*0.3,r*1.7-r*0.3]].map(([x,y], i) => (
          <g key={i} style={{ animation: `aic-glow 2s ${i*0.5}s ease-in-out infinite` }}>
            <line x1={x} y1={y} x2={x+(i%2===0?8:-8)} y2={y} stroke={accent} strokeWidth="1.5" strokeOpacity="0.7" />
            <line x1={x} y1={y} x2={x} y2={y+(i<2?8:-8)} stroke={accent} strokeWidth="1.5" strokeOpacity="0.7" />
          </g>
        ))}
        {/* Data packets on outer ring */}
        {packets.map(i => {
          const startAngle = (i / packets.length) * 360;
          return (
            <circle key={i} r="2.5" fill={i % 3 === 0 ? accent : "#0066FF"} fillOpacity="0.9"
              filter="url(#cn-glow)"
              style={{ animation: `aic-orbit ${3 + (i%3)*0.8}s ${i*0.4}s linear infinite` }}>
              <animateTransform attributeName="transform" type="rotate"
                from={`${startAngle} ${r} ${r}`} to={`${startAngle + 360} ${r} ${r}`}
                dur={`${4 + i*0.3}s`} repeatCount="indefinite" />
            </circle>
          );
        })}
        {/* Crosshair lines */}
        <line x1={r} y1={r*0.35} x2={r} y2={r*0.6} stroke={accent} strokeWidth="1" strokeOpacity="0.4" style={{ animation: "aic-glow 2s ease-in-out infinite" }} />
        <line x1={r} y1={r*1.4} x2={r} y2={r*1.65} stroke={accent} strokeWidth="1" strokeOpacity="0.4" style={{ animation: "aic-glow 2s .3s ease-in-out infinite" }} />
        <line x1={r*0.35} y1={r} x2={r*0.6} y2={r} stroke={accent} strokeWidth="1" strokeOpacity="0.4" style={{ animation: "aic-glow 2s .6s ease-in-out infinite" }} />
        <line x1={r*1.4} y1={r} x2={r*1.65} y2={r} stroke={accent} strokeWidth="1" strokeOpacity="0.4" style={{ animation: "aic-glow 2s .9s ease-in-out infinite" }} />
        {/* Center emblem */}
        <circle cx={r} cy={r} r={r*0.22} fill={`${accent}15`} stroke={accent} strokeWidth="1.5" strokeOpacity="0.8"
          style={{ animation: "aic-orb-pulse 2.5s ease-in-out infinite" }} />
        <text x={r} y={r} textAnchor="middle" dominantBaseline="central"
          fontSize={size * 0.16} fontWeight="900" fill={accent} fontFamily="Inter, sans-serif"
          style={{ animation: "aic-glow 2s ease-in-out infinite", filter: `drop-shadow(0 0 4px ${accent})` }}>M</text>
      </svg>
    </div>
  );
}

/* ── 7. Neural Network ──────────────────────────────────────────── */
export function NeuralNetwork({ size = 140, accent = "#A855F7" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  // Sphere-arranged nodes
  const nodeCount = 20;
  const nodes = Array.from({ length: nodeCount }, (_, i) => {
    const phi = Math.acos(1 - 2*(i+0.5)/nodeCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const nx = r + (r*0.78) * Math.sin(phi) * Math.cos(theta);
    const ny = r + (r*0.78) * Math.sin(phi) * Math.sin(theta);
    return { x: nx, y: ny };
  });
  const edges = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i+1; j < nodes.length; j++) {
      const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d < size * 0.38) edges.push({ x1: nodes[i].x, y1: nodes[i].y, x2: nodes[j].x, y2: nodes[j].y, d });
    }
  }
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -14, borderRadius: "50%", background: `radial-gradient(circle, ${accent}20 0%, transparent 65%)`, animation: "aic-breathe 4.5s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
        <defs>
          <clipPath id="nn-clip"><circle cx={r} cy={r} r={r-1}/></clipPath>
          <filter id="nn-glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="rgba(15,5,30,0.97)" />
        <circle cx={r} cy={r} r={r-2} fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.25"
          strokeDasharray="5 7" style={{ transformOrigin:`${r}px ${r}px`, animation:"aic-spin-cw 12s linear infinite" }} />
        <g clipPath="url(#nn-clip)">
          {edges.map((e,i) => (
            <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
              stroke={accent} strokeWidth="0.6"
              strokeOpacity="0.22"
              style={{ animation: `aic-neural ${2+(i%6)*0.35}s ${(i%8)*0.18}s ease-in-out infinite` }} />
          ))}
          {/* Synaptic fire pulses */}
          {edges.filter((_,i)=>i%4===0).slice(0,8).map((e,i) => (
            <circle key={i} r="1.8" fill={accent} fillOpacity="0.85" filter="url(#nn-glow)">
              <animateMotion dur={`${1.2+i*0.25}s`} repeatCount="indefinite" begin={`${i*0.5}s`}>
                <mpath href={`#nnpath${i}`}/>
              </animateMotion>
            </circle>
          ))}
          {edges.filter((_,i)=>i%4===0).slice(0,8).map((e,i) => (
            <path key={i} id={`nnpath${i}`} d={`M ${e.x1} ${e.y1} L ${e.x2} ${e.y2}`} fill="none" />
          ))}
          {nodes.map((n,i) => (
            <g key={i}>
              <circle cx={n.x} cy={n.y} r={3.5} fill={accent} fillOpacity="0.1" />
              <circle cx={n.x} cy={n.y} r={2} fill={accent} fillOpacity="0.85"
                filter="url(#nn-glow)"
                style={{ animation: `aic-neural ${1.4+(i%5)*0.28}s ${i*0.09}s ease-in-out infinite` }} />
            </g>
          ))}
        </g>
        <circle cx={r} cy={r} r={r*0.2} fill={`${accent}25`} stroke={accent} strokeWidth="1.5" strokeOpacity="0.7"
          style={{ animation: "aic-orb-pulse 2.8s ease-in-out infinite" }} />
        <text x={r} y={r} textAnchor="middle" dominantBaseline="central"
          fontSize={size*0.14} fontWeight="900" fill={accent} fontFamily="Inter,sans-serif"
          style={{ filter:`drop-shadow(0 0 5px ${accent})`, animation:"aic-glow 2s ease-in-out infinite" }}>M</text>
      </svg>
    </div>
  );
}

/* ── 8. Quantum Reactor ─────────────────────────────────────────── */
export function QuantumReactor({ size = 140, accent = "#60A5FA" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -20, borderRadius: "50%", background: `radial-gradient(circle, ${accent}22 0%, transparent 60%)`, animation: "aic-breathe 3.5s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <radialGradient id="qr-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9"/>
            <stop offset="30%" stopColor={accent} stopOpacity="0.8"/>
            <stop offset="100%" stopColor="#020a1a" stopOpacity="1"/>
          </radialGradient>
          <filter id="qr-bloom"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="#010a1c" />
        {/* Magnetic containment rings at angles */}
        {[0, 60, 120].map((angle, i) => (
          <ellipse key={i} cx={r} cy={r}
            rx={r*0.82} ry={r*0.25}
            fill="none" stroke={accent} strokeWidth="1.2" strokeOpacity={0.5 - i*0.1}
            transform={`rotate(${angle} ${r} ${r})`}
            style={{ animation: `${i%2===0?"aic-spin-cw":"aic-spin-ccw"} ${[6,9,12][i]}s linear infinite`, transformOrigin:`${r}px ${r}px` }} />
        ))}
        {/* Arc reactor segments */}
        {Array.from({length:8},(_,i)=>{
          const a = (i/8)*Math.PI*2;
          const x1 = r + Math.cos(a)*r*0.45;
          const y1 = r + Math.sin(a)*r*0.45;
          const x2 = r + Math.cos(a)*r*0.72;
          const y2 = r + Math.sin(a)*r*0.72;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth="1.5" strokeOpacity="0.5"
            style={{ animation: `aic-glow 1.5s ${i*0.18}s ease-in-out infinite` }} />;
        })}
        {/* Plasma center */}
        <circle cx={r} cy={r} r={r*0.32} fill="url(#qr-core)"
          filter="url(#qr-bloom)"
          style={{ animation: "aic-plasma 2s ease-in-out infinite" }} />
        {/* Energy surge ring */}
        {[0,1].map(i=>(
          <circle key={i} cx={r} cy={r} r={r*0.44} fill="none"
            stroke={accent} strokeWidth="2" strokeOpacity="0.5"
            style={{ transformOrigin:`${r}px ${r}px`, animation:`aic-radar 2.5s ${i*1.25}s ease-out infinite` }} />
        ))}
        <text x={r} y={r} textAnchor="middle" dominantBaseline="central"
          fontSize={size*0.16} fontWeight="900" fill="white" fontFamily="Inter,sans-serif"
          fillOpacity="0.9"
          style={{ filter:"drop-shadow(0 0 8px white)", animation:"aic-glow 2s ease-in-out infinite" }}>M</text>
      </svg>
    </div>
  );
}

/* ── 9. Sentinel Eye ─────────────────────────────────────────────── */
export function SentinelEye({ size = 140, accent = "#10B981" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -16, borderRadius: "50%", background: `radial-gradient(circle, ${accent}18 0%, transparent 65%)`, animation: "aic-breathe 5s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <clipPath id="se-clip"><circle cx={r} cy={r} r={r-1}/></clipPath>
          <filter id="se-glow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <radialGradient id="se-iris" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000" />
            <stop offset="40%" stopColor={accent} stopOpacity="0.8"/>
            <stop offset="70%" stopColor={`${accent}44`}/>
            <stop offset="100%" stopColor="transparent"/>
          </radialGradient>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="#020e10" />
        {/* Radar rings */}
        {[0.88, 0.72, 0.56].map((rs, i) => (
          <circle key={i} cx={r} cy={r} r={r*rs} fill="none"
            stroke={accent} strokeWidth="1" strokeOpacity={0.35 - i*0.06}
            strokeDasharray="6 5"
            style={{ transformOrigin:`${r}px ${r}px`, animation:`aic-spin-cw ${[14,10,7][i]}s linear infinite` }} />
        ))}
        {/* Radar pulse */}
        {[0,1].map(i=>(
          <circle key={i} cx={r} cy={r} r={r*0.3} fill="none"
            stroke={accent} strokeWidth="1.5" strokeOpacity="0.6"
            style={{ transformOrigin:`${r}px ${r}px`, animation:`aic-radar 3s ${i*1.5}s ease-out infinite` }} />
        ))}
        {/* Eye outline */}
        <ellipse cx={r} cy={r} rx={r*0.68} ry={r*0.4}
          fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.6" />
        {/* Iris */}
        <circle cx={r} cy={r} r={r*0.3} fill="url(#se-iris)"
          style={{ animation:"aic-orb-pulse 3s ease-in-out infinite" }} />
        {/* Pupil */}
        <circle cx={r} cy={r} r={r*0.12} fill="#000"
          style={{ animation:"aic-orb-pulse 2.5s .3s ease-in-out infinite" }} />
        {/* Scan sweep arm */}
        <line x1={r} y1={r} x2={r+r*0.8} y2={r}
          stroke={accent} strokeWidth="1.5" strokeOpacity="0.7"
          filter="url(#se-glow)"
          style={{ transformOrigin:`${r}px ${r}px`, animation:"aic-spin-cw 3s linear infinite" }} />
        {/* Scan trail */}
        <path d={`M ${r} ${r} A ${r*0.8} ${r*0.8} 0 0 1 ${r+r*0.8} ${r}`}
          fill={`${accent}12`} style={{ transformOrigin:`${r}px ${r}px`, animation:"aic-spin-cw 3s linear infinite" }} />
        {/* Targeting brackets */}
        {[[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sy],i)=>{
          const bx = r + sx*r*0.42, by = r + sy*r*0.28;
          return (
            <g key={i} style={{ animation:`aic-glow 2s ${i*0.4}s ease-in-out infinite` }}>
              <line x1={bx} y1={by} x2={bx+sx*7} y2={by} stroke={accent} strokeWidth="1.5" strokeOpacity="0.8"/>
              <line x1={bx} y1={by} x2={bx} y2={by+sy*7} stroke={accent} strokeWidth="1.5" strokeOpacity="0.8"/>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ── 10. Data Galaxy ─────────────────────────────────────────────── */
export function DataGalaxy({ size = 140, accent = "#818CF8" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  const planets = [
    { orbit: 0.78, size: 5, color: "#F59E0B", speed: 9, start: 0 },
    { orbit: 0.64, size: 4, color: "#10B981", speed: 6, start: 120 },
    { orbit: 0.50, size: 3.5, color: "#F87171", speed: 4, start: 240 },
    { orbit: 0.88, size: 3, color: "#60A5FA", speed: 13, start: 60 },
  ];
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -18, borderRadius: "50%", background: `radial-gradient(circle, ${accent}15 0%, transparent 60%)`, animation: "aic-breathe 5s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <clipPath id="dg-clip"><circle cx={r} cy={r} r={r-1}/></clipPath>
          <radialGradient id="dg-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0d0820"/>
            <stop offset="100%" stopColor="#02040e"/>
          </radialGradient>
          <filter id="dg-glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="url(#dg-bg)" />
        {/* Galaxy spiral arms */}
        {[0,120,240].map((offset,i) => (
          <path key={i}
            d={`M ${r} ${r} Q ${r+Math.cos((offset+45)*Math.PI/180)*r*0.5} ${r+Math.sin((offset+45)*Math.PI/180)*r*0.5} ${r+Math.cos(offset*Math.PI/180)*r*0.85} ${r+Math.sin(offset*Math.PI/180)*r*0.85}`}
            fill="none" stroke={accent} strokeWidth="6"
            strokeOpacity="0.06"
            style={{ transformOrigin:`${r}px ${r}px`, animation:`aic-galaxy 20s linear infinite` }} />
        ))}
        {/* Star field */}
        {Array.from({length:20},(_,i) => {
          const a = (i/20)*Math.PI*2;
          const d = r*(0.3 + (i%5)*0.12);
          return <circle key={i} cx={r+Math.cos(a)*d} cy={r+Math.sin(a)*d} r={0.8} fill="white" fillOpacity={0.3+Math.random()*0.4}
            style={{ animation:`aic-glow ${1.5+(i%4)*0.5}s ${i*0.15}s ease-in-out infinite` }} />;
        })}
        {/* Orbit rings */}
        {planets.map((p, i) => (
          <circle key={i} cx={r} cy={r} r={r*p.orbit} fill="none"
            stroke={p.color} strokeWidth="0.6" strokeOpacity="0.2"
            strokeDasharray="4 6" />
        ))}
        {/* Orbiting planet nodes */}
        {planets.map((p, i) => (
          <g key={i}>
            <circle r={p.size} fill={p.color} fillOpacity="0.9" filter="url(#dg-glow)">
              <animateTransform attributeName="transform" type="rotate"
                from={`${p.start} ${r} ${r}`} to={`${p.start+360} ${r} ${r}`}
                dur={`${p.speed}s`} repeatCount="indefinite" />
            </circle>
            {/* Data stream line to center */}
            <line x1={r+Math.cos(p.start*Math.PI/180)*r*p.orbit} y1={r+Math.sin(p.start*Math.PI/180)*r*p.orbit} x2={r} y2={r}
              stroke={p.color} strokeWidth="0.5" strokeOpacity="0.1" strokeDasharray="3 5" />
          </g>
        ))}
        {/* Center MAX system */}
        <circle cx={r} cy={r} r={r*0.2} fill={`${accent}20`} stroke={accent} strokeWidth="1.5" strokeOpacity="0.7"
          style={{ animation:"aic-orb-pulse 3s ease-in-out infinite" }} />
        <text x={r} y={r} textAnchor="middle" dominantBaseline="central"
          fontSize={size*0.13} fontWeight="900" fill={accent} fontFamily="Inter,sans-serif"
          style={{ filter:`drop-shadow(0 0 4px ${accent})`, animation:"aic-glow 2s ease-in-out infinite" }}>M</text>
      </svg>
    </div>
  );
}

/* ── 11. Holographic Face ────────────────────────────────────────── */
export function HolographicFace({ size = 140, accent = "#7DD3FC" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -14, borderRadius: "50%", background: `radial-gradient(circle, ${accent}18 0%, transparent 65%)`, animation: "aic-breathe 5s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <clipPath id="hf-clip"><circle cx={r} cy={r} r={r-1}/></clipPath>
          <filter id="hf-glow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="#03080f" />
        <circle cx={r} cy={r} r={r-2} fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.3"
          strokeDasharray="8 6" style={{ transformOrigin:`${r}px ${r}px`, animation:"aic-spin-cw 12s linear infinite" }} />
        <g clipPath="url(#hf-clip)">
          {/* Face contour - wireframe style */}
          {/* Head outline */}
          <ellipse cx={r} cy={r*0.9} rx={r*0.52} ry={r*0.62} fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.45" />
          {/* Contour lines */}
          {[0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => {
            const y = r*0.28 + t*r*1.24;
            const hw = r*0.52 * Math.sqrt(Math.max(0,1 - Math.pow((y - r*0.9)/(r*0.62),2)));
            return <line key={i} x1={r-hw} y1={y} x2={r+hw} y2={y}
              stroke={accent} strokeWidth="0.6" strokeOpacity={0.15 + t*0.2}
              style={{ animation:`aic-glow ${2+i*0.3}s ${i*0.2}s ease-in-out infinite` }} />;
          })}
          {/* Eyes */}
          <ellipse cx={r-r*0.2} cy={r*0.8} rx={r*0.12} ry={r*0.07}
            fill={`${accent}15`} stroke={accent} strokeWidth="1.2" strokeOpacity="0.8"
            style={{ animation:"aic-blink 4s ease-in-out infinite" }} />
          <ellipse cx={r+r*0.2} cy={r*0.8} rx={r*0.12} ry={r*0.07}
            fill={`${accent}15`} stroke={accent} strokeWidth="1.2" strokeOpacity="0.8"
            style={{ animation:"aic-blink 4s 0.05s ease-in-out infinite" }} />
          {/* Pupils */}
          <circle cx={r-r*0.2} cy={r*0.8} r={r*0.04} fill={accent} fillOpacity="0.9"
            filter="url(#hf-glow)"
            style={{ animation:"aic-orb-pulse 3s ease-in-out infinite" }} />
          <circle cx={r+r*0.2} cy={r*0.8} r={r*0.04} fill={accent} fillOpacity="0.9"
            filter="url(#hf-glow)"
            style={{ animation:"aic-orb-pulse 3s .2s ease-in-out infinite" }} />
          {/* Nose bridge */}
          <path d={`M ${r-r*0.06} ${r*0.88} Q ${r} ${r*1.0} ${r+r*0.06} ${r*0.88}`}
            fill="none" stroke={accent} strokeWidth="0.8" strokeOpacity="0.35" />
          {/* Mouth - speaking animation */}
          <ellipse cx={r} cy={r*1.08} rx={r*0.16} ry={r*0.04}
            fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.5"
            style={{ animation:"aic-waveform 2s ease-in-out infinite" }} />
          {/* Face grid dots */}
          {Array.from({length:6},(_,i)=>{
            const angle = (i/6)*Math.PI*2;
            return <circle key={i} cx={r+Math.cos(angle)*r*0.48} cy={r*0.9+Math.sin(angle)*r*0.58} r="1"
              fill={accent} fillOpacity="0.5"
              style={{ animation:`aic-glow ${1.5+i*0.3}s ${i*0.25}s ease-in-out infinite` }} />;
          })}
        </g>
      </svg>
    </div>
  );
}

/* ── 12. Infinity Core ───────────────────────────────────────────── */
export function InfinityCore({ size = 140, accent = "#F59E0B" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  const secondAccent = "#60A5FA";
  // Möbius / infinity path
  const w = r * 0.85, h = r * 0.42;
  const cx = r, cy = r;
  const loop = `M ${cx-w} ${cy} C ${cx-w} ${cy-h} ${cx} ${cy-h} ${cx} ${cy} C ${cx} ${cy+h} ${cx+w} ${cy+h} ${cx+w} ${cy} C ${cx+w} ${cy-h} ${cx} ${cy-h} ${cx} ${cy} C ${cx} ${cy+h} ${cx-w} ${cy+h} ${cx-w} ${cy}`;
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -18, borderRadius: "50%", background: `radial-gradient(circle, ${accent}18 0%, transparent 60%)`, animation: "aic-breathe 4s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <filter id="ic-glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <linearGradient id="ic-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accent}/>
            <stop offset="50%" stopColor={secondAccent}/>
            <stop offset="100%" stopColor={accent}/>
          </linearGradient>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="#070410" />
        {/* Background glow rings */}
        {[0.92, 0.78].map((rs,i)=>(
          <circle key={i} cx={r} cy={r} r={r*rs} fill="none"
            stroke={accent} strokeWidth="0.8" strokeOpacity={0.15-i*0.05}
            strokeDasharray="4 8"
            style={{ transformOrigin:`${r}px ${r}px`, animation:`${i%2===0?"aic-spin-cw":"aic-spin-ccw"} ${[15,20][i]}s linear infinite` }} />
        ))}
        {/* Infinity loop body — thick glow version */}
        <path d={loop} fill="none" stroke={accent} strokeWidth="5" strokeOpacity="0.15" />
        <path d={loop} fill="none" stroke="url(#ic-grad)" strokeWidth="2.5"
          filter="url(#ic-glow)"
          strokeDasharray="40 360"
          style={{ animation:"aic-loop 3s linear infinite" }} />
        <path d={loop} fill="none" stroke="url(#ic-grad)" strokeWidth="2.5"
          strokeDasharray="40 360"
          strokeDashoffset="200"
          style={{ animation:"aic-loop 3s linear infinite" }} />
        {/* Traveling light particles */}
        {[0,1,2].map(i=>(
          <circle key={i} r="3" fill={i%2===0?accent:secondAccent} fillOpacity="0.95"
            filter="url(#ic-glow)">
            <animateMotion dur={`${2.5+i*0.6}s`} repeatCount="indefinite" begin={`${i*0.8}s`}>
              <mpath href="#icpath"/>
            </animateMotion>
          </circle>
        ))}
        <path id="icpath" d={loop} fill="none" />
        {/* Center intelligence node */}
        <circle cx={r} cy={r} r={r*0.12} fill={`${accent}25`} stroke={accent} strokeWidth="1.5"
          style={{ animation:"aic-orb-pulse 2.5s ease-in-out infinite" }} />
        <circle cx={r} cy={r} r={r*0.06} fill={accent} fillOpacity="0.9" filter="url(#ic-glow)"
          style={{ animation:"aic-plasma 2s ease-in-out infinite" }} />
      </svg>
    </div>
  );
}

/* ── 13. Pulse Engine ────────────────────────────────────────────── */
export function PulseEngine({ size = 140, accent = "#EC4899" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  const waveHeights = [6,10,16,22,28,34,28,22,16,10,6,8,14,20,26,20,14,8];
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -16, borderRadius: "50%", background: `radial-gradient(circle, ${accent}20 0%, transparent 60%)`, animation: "aic-breathe 3s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <clipPath id="pe-clip"><circle cx={r} cy={r} r={r-1}/></clipPath>
          <filter id="pe-glow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <radialGradient id="pe-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1a0520"/>
            <stop offset="100%" stopColor="#04010a"/>
          </radialGradient>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="url(#pe-bg)" />
        <g clipPath="url(#pe-clip)">
          {/* Audio-reactive rings */}
          {[0.88, 0.72, 0.56].map((rs, i) => (
            <circle key={i} cx={r} cy={r} r={r*rs} fill="none"
              stroke={accent} strokeWidth={i===0?1.5:1} strokeOpacity={0.3-i*0.07}
              style={{ animation:`aic-waveform ${1.2+i*0.4}s ${i*0.2}s ease-in-out infinite`, transformOrigin:`${r}px ${r}px` }} />
          ))}
          {/* Outer energy bands */}
          {[0,1].map(i=>(
            <circle key={i} cx={r} cy={r} r={r*0.82} fill="none"
              stroke={accent} strokeWidth="1.5" strokeOpacity="0.4"
              strokeDasharray="12 8"
              style={{ transformOrigin:`${r}px ${r}px`, animation:`${i===0?"aic-spin-cw":"aic-spin-ccw"} ${[5,8][i]}s linear infinite` }} />
          ))}
          {/* Waveform bars arranged in arc */}
          {waveHeights.map((h, i) => {
            const angle = (i / waveHeights.length) * Math.PI * 2;
            const innerR = r * 0.38, outerR = r * 0.38 + h * (size/140);
            const x1 = r + Math.cos(angle) * innerR;
            const y1 = r + Math.sin(angle) * innerR;
            const x2 = r + Math.cos(angle) * outerR;
            const y2 = r + Math.sin(angle) * outerR;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={accent} strokeWidth="2.5" strokeLinecap="round"
              strokeOpacity="0.8"
              style={{ animation:`aic-waveform ${0.6+i*0.05}s ${i*0.04}s ease-in-out infinite` }} />;
          })}
          {/* Horizontal waveform in center */}
          <g transform={`translate(${r - r*0.3}, ${r})`}>
            {[4,7,11,15,20,15,11,7,4].map((h,i)=>(
              <rect key={i} x={i*(r*0.6/9)} y={-h/2} width={r*0.6/9-1} height={h}
                rx="1" fill={accent} fillOpacity="0.85"
                style={{ animation:`aic-waveform ${0.5+i*0.06}s ${i*0.07}s ease-in-out infinite` }} />
            ))}
          </g>
        </g>
        {/* Center M */}
        <circle cx={r} cy={r} r={r*0.2} fill={`${accent}15`} stroke={accent} strokeWidth="1.5" strokeOpacity="0.6"
          style={{ animation:"aic-plasma 2s ease-in-out infinite" }} />
        <text x={r} y={r} textAnchor="middle" dominantBaseline="central"
          fontSize={size*0.14} fontWeight="900" fill={accent} fontFamily="Inter,sans-serif"
          filter="url(#pe-glow)"
          style={{ animation:"aic-glow 1.5s ease-in-out infinite" }}>M</text>
      </svg>
    </div>
  );
}

/* ── 14. Restaurant Grid Core ────────────────────────────────────── */
export function RestaurantGrid({ size = 140, accent = "#F59E0B" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  const secondAccent = "#60A5FA";
  // Kitchen stations as grid nodes
  const stations = [
    { x: 0.3, y: 0.35, label: "K" }, // Kitchen
    { x: 0.7, y: 0.35, label: "B" }, // Bar
    { x: 0.5, y: 0.5,  label: "M" }, // MAX center
    { x: 0.3, y: 0.65, label: "F" }, // FOH
    { x: 0.7, y: 0.65, label: "E" }, // Expo
    { x: 0.5, y: 0.22, label: "P" }, // Prep
    { x: 0.5, y: 0.78, label: "D" }, // Delivery
  ].map(s => ({ ...s, px: s.x * size, py: s.y * size }));
  const connections = [[0,2],[1,2],[2,3],[2,4],[5,2],[2,6],[0,3],[1,4]];
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -14, borderRadius: "50%", background: `radial-gradient(circle, ${accent}15 0%, transparent 60%)`, animation: "aic-breathe 4.5s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <clipPath id="rg-clip"><circle cx={r} cy={r} r={r-1}/></clipPath>
          <filter id="rg-glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="#080510" />
        {/* Hex ring */}
        <circle cx={r} cy={r} r={r-3} fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.25"
          strokeDasharray="10 6"
          style={{ transformOrigin:`${r}px ${r}px`, animation:"aic-spin-cw 18s linear infinite" }} />
        <g clipPath="url(#rg-clip)">
          {/* Connection pathways */}
          {connections.map(([a, b], i) => {
            const s = stations[a], e = stations[b];
            return (
              <g key={i}>
                <line x1={s.px} y1={s.py} x2={e.px} y2={e.py}
                  stroke={i<3?accent:secondAccent} strokeWidth="1" strokeOpacity="0.3"
                  strokeDasharray="4 4" />
                {/* Order flow particle */}
                <circle r="2" fill={i<3?accent:secondAccent} fillOpacity="0.9" filter="url(#rg-glow)">
                  <animateMotion dur={`${1.5+i*0.4}s`} repeatCount="indefinite" begin={`${i*0.35}s`}>
                    <mpath href={`#rgpath${i}`}/>
                  </animateMotion>
                </circle>
                <path id={`rgpath${i}`} d={`M ${s.px} ${s.py} L ${e.px} ${e.py}`} fill="none" />
              </g>
            );
          })}
          {/* Station nodes */}
          {stations.map((s, i) => (
            <g key={i} style={{ animation:`aic-station ${2+i*0.4}s ${i*0.3}s ease-in-out infinite` }}>
              <circle cx={s.px} cy={s.py} r={i===2?r*0.17:r*0.1}
                fill={i===2?`${accent}20`:`${secondAccent}12`}
                stroke={i===2?accent:secondAccent}
                strokeWidth={i===2?1.5:1}
                strokeOpacity={i===2?0.8:0.5} />
              <text x={s.px} y={s.py} textAnchor="middle" dominantBaseline="central"
                fontSize={i===2?size*0.14:size*0.08} fontWeight="900"
                fill={i===2?accent:secondAccent} fontFamily="Inter,sans-serif"
                fillOpacity={i===2?1:0.7}
                style={i===2?{ filter:`drop-shadow(0 0 4px ${accent})`, animation:"aic-glow 2s ease-in-out infinite" }:{}} />
            </g>
          ))}
          {/* Blueprint grid lines */}
          {[0.25, 0.5, 0.75].map((t,i)=>(
            <g key={i} style={{ opacity: 0.06 }}>
              <line x1={t*size} y1={0} x2={t*size} y2={size} stroke={accent} strokeWidth="0.5" />
              <line x1={0} y1={t*size} x2={size} y2={t*size} stroke={accent} strokeWidth="0.5" />
            </g>
          ))}
        </g>
        {/* M center label */}
        <text x={r} y={r} textAnchor="middle" dominantBaseline="central"
          fontSize={size*0.14} fontWeight="900" fill={accent} fontFamily="Inter,sans-serif"
          style={{ filter:`drop-shadow(0 0 5px ${accent})`, animation:"aic-glow 2s ease-in-out infinite" }}>M</text>
      </svg>
    </div>
  );
}

/* ── 15. MAX Singularity ─────────────────────────────────────────── */
export function MaxSingularity({ size = 140, accent = "#A855F7" }) {
  useEffect(() => injectStyles(), []);
  const r = size / 2;
  const gold = "#F59E0B";
  const blue = "#3B82F6";
  const particles = Array.from({length:16}, (_, i) => {
    const a = (i/16)*Math.PI*2;
    const d = r*(0.3 + (i%4)*0.15);
    return { x: r + Math.cos(a)*d, y: r + Math.sin(a)*d, gx: Math.cos(a+Math.PI)*d*0.8, gy: Math.sin(a+Math.PI)*d*0.8 };
  });
  return (
    <div style={{ width: size, height: size, position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -20, borderRadius: "50%", background: `radial-gradient(circle, ${accent}25 0%, transparent 60%)`, animation: "aic-breathe 5s ease-in-out infinite", pointerEvents: "none" }} />
      <svg width={size} height={size} style={{ position: "absolute", top:0, left:0 }}>
        <defs>
          <radialGradient id="ms-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000"/>
            <stop offset="40%" stopColor={accent} stopOpacity="0.3"/>
            <stop offset="70%" stopColor={blue} stopOpacity="0.2"/>
            <stop offset="100%" stopColor="transparent"/>
          </radialGradient>
          <filter id="ms-glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id="ms-warp"><feGaussianBlur stdDeviation="1.5" result="b"/><feDisplacementMap in="SourceGraphic" in2="b" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
        </defs>
        <circle cx={r} cy={r} r={r-1} fill="#030108" />
        {/* Gravity distortion rings */}
        {[0.95, 0.82, 0.68, 0.54, 0.40].map((rs, i) => {
          const colors = [accent, blue, gold, accent, blue];
          return (
            <ellipse key={i} cx={r} cy={r}
              rx={r*rs} ry={r*rs*(1-i*0.04)}
              fill="none" stroke={colors[i]} strokeWidth={i===0?1:0.8}
              strokeOpacity={0.15 + i*0.06}
              style={{ transformOrigin:`${r}px ${r}px`, animation:`aic-warp ${[25,18,13,9,6][i]}s linear infinite` }} />
          );
        })}
        {/* Light bending arcs */}
        {[0,60,120,180,240,300].map((a,i)=>{
          const x1 = r + Math.cos(a*Math.PI/180)*r*0.85;
          const y1 = r + Math.sin(a*Math.PI/180)*r*0.85;
          const cx1 = r + Math.cos((a+30)*Math.PI/180)*r*0.4;
          const cy1 = r + Math.sin((a+30)*Math.PI/180)*r*0.4;
          return (
            <path key={i}
              d={`M ${x1} ${y1} Q ${cx1} ${cy1} ${r} ${r}`}
              fill="none" stroke={i%3===0?accent:i%3===1?blue:gold}
              strokeWidth="0.8" strokeOpacity="0.25"
              style={{ animation:`aic-glow ${2+i*0.3}s ${i*0.25}s ease-in-out infinite` }} />
          );
        })}
        {/* Particles being attracted */}
        {particles.slice(0,10).map((p,i)=>(
          <circle key={i} cx={p.x} cy={p.y} r="1.5"
            fill={i%3===0?accent:i%3===1?gold:blue} fillOpacity="0.7"
            style={{
              '--gx': `${p.gx}px`, '--gy': `${p.gy}px`,
              animation:`aic-gravity ${2+i*0.3}s ${i*0.2}s ease-in infinite`
            }} />
        ))}
        {/* Black hole center */}
        <circle cx={r} cy={r} r={r*0.28} fill="url(#ms-core)"
          style={{ animation:"aic-distort 3s ease-in-out infinite" }} />
        <circle cx={r} cy={r} r={r*0.16} fill="#000" />
        <circle cx={r} cy={r} r={r*0.16} fill="none"
          stroke={accent} strokeWidth="2" strokeOpacity="0.7"
          filter="url(#ms-glow)"
          style={{ animation:"aic-plasma 2s ease-in-out infinite" }} />
        {/* Gold accent ring */}
        <circle cx={r} cy={r} r={r*0.21} fill="none"
          stroke={gold} strokeWidth="1" strokeOpacity="0.5"
          strokeDasharray="8 6"
          style={{ transformOrigin:`${r}px ${r}px`, animation:"aic-spin-cw 4s linear infinite" }} />
        <text x={r} y={r} textAnchor="middle" dominantBaseline="central"
          fontSize={size*0.13} fontWeight="900" fill="white" fontFamily="Inter,sans-serif"
          fillOpacity="0.9"
          filter="url(#ms-glow)"
          style={{ animation:"aic-glow 2s ease-in-out infinite" }}>M</text>
      </svg>
    </div>
  );
}

/* ── Hydro Mode wrapper for AI_CORES ─────────────────────────────── */
import HydroModeAvatarCore from "@/components/avatars/HydroModeAvatar";
export function HydroMode({ size = 140 }) {
  return <HydroModeAvatarCore size={size} animationState="idle" quality="high" />;
}

/* ── Registry map ───────────────────────────────────────────────── */
export const AI_CORES = [
  { id: "aicore_holo",        label: "Holo Orb",          accent: "#00E5FF", component: HoloEnergyOrb,     desc: "Holographic energy orb with waveform and scanning effects" },
  { id: "aicore_sphere",      label: "Digital Sphere",     accent: "#A78BFA", component: DigitalSphere,     desc: "Digital consciousness with neural network nodes" },
  { id: "aicore_glow",        label: "AI Core",            accent: "#10B981", component: GlowingAICore,     desc: "Glowing intelligence core with hex grid and data flow" },
  { id: "aicore_symbol",      label: "MAX Symbol",         accent: "#F59E0B", component: AnimatedMaxSymbol, desc: "Animated MAX symbol with orbit rings and energy arcs" },
  { id: "aicore_neural",      label: "Neural Net",         accent: "#C084FC", component: NeuralViz,         desc: "Neural intelligence visualization with live data pulses" },
  { id: "aicore_command",     label: "Command Nexus",      accent: "#00E5FF", component: CommandNexus,      desc: "Executive command center with rotating tactical rings and data streams" },
  { id: "aicore_network",     label: "Neural Network",     accent: "#A855F7", component: NeuralNetwork,     desc: "Advanced intelligence with synaptic pathways that fire continuously" },
  { id: "aicore_quantum",     label: "Quantum Reactor",    accent: "#60A5FA", component: QuantumReactor,    desc: "Arc reactor core with magnetic containment and plasma energy" },
  { id: "aicore_sentinel",    label: "Sentinel Eye",       accent: "#10B981", component: SentinelEye,       desc: "AI guardian eye with radar sweep and real-time threat detection" },
  { id: "aicore_galaxy",      label: "Data Galaxy",        accent: "#818CF8", component: DataGalaxy,        desc: "Galaxy of orbiting nodes representing all your locations and data" },
  { id: "aicore_face",        label: "Holographic Face",   accent: "#7DD3FC", component: HolographicFace,   desc: "Holographic AI face that blinks and reacts naturally" },
  { id: "aicore_infinity",    label: "Infinity Core",      accent: "#F59E0B", component: InfinityCore,      desc: "Infinite Möbius loop of energy representing limitless AI capability" },
  { id: "aicore_pulse",       label: "Pulse Engine",       accent: "#EC4899", component: PulseEngine,       desc: "Audio-waveform core that reacts in real time to your voice and commands" },
  { id: "aicore_restaurant",  label: "Restaurant Grid",    accent: "#F59E0B", component: RestaurantGrid,    desc: "Smart restaurant blueprint with live order flow and station activity" },
  { id: "aicore_singularity", label: "MAX Singularity",    accent: "#A855F7", component: MaxSingularity,    desc: "Black-hole inspired flagship core with gravitational data pull" },
  { id: "aicore_hydro",      label: "Hydro Mode",         accent: "#00D9FF", component: HydroMode,          desc: "Living water sphere — cinematic water vortex with holographic projection" },
];