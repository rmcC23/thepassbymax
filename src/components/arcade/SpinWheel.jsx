import { useState, useRef, useEffect } from "react";
import { SPIN_PRIZES, spinWheel } from "@/lib/arcadeData";
import { Check, Clock } from "lucide-react";

const SLICE_ANGLE = 360 / SPIN_PRIZES.length;

// Richer alternating color pairs for each slice
const SLICE_PALETTES = [
  { outer: "#1a0a3a", inner: "#2d1060", rim: "#A78BFA", text: "#E2C6FF" },
  { outer: "#0a1a3a", inner: "#0d2d60", rim: "#38BDF8", text: "#C6E8FF" },
  { outer: "#1a2a0a", inner: "#2a4010", rim: "#4ADE80", text: "#C6FFDA" },
  { outer: "#3a1a0a", inner: "#602010", rim: "#FF4D7A", text: "#FFC6D8" },
  { outer: "#3a2a0a", inner: "#604020", rim: "#FACC15", text: "#FFF0C6" },
  { outer: "#0a2a2a", inner: "#0d4040", rim: "#00E5FF", text: "#C6FFFF" },
  { outer: "#2a0a2a", inner: "#401060", rim: "#C084FC", text: "#F0C6FF" },
  { outer: "#1a1a0a", inner: "#303010", rim: "#86EFAC", text: "#DAFFC6" },
];

function toRad(deg) { return (deg * Math.PI) / 180; }

// Scalloped border path (like candy wheel)
function scallop(cx, cy, r, segments = 36) {
  let d = "";
  const bump = 4;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2 - Math.PI / 2;
    const wave = r + (i % 2 === 0 ? bump : -bump * 0.3);
    const x = cx + wave * Math.cos(a);
    const y = cy + wave * Math.sin(a);
    d += i === 0 ? `M${x},${y}` : `L${x},${y}`;
  }
  return d + "Z";
}

export default function SpinWheel({ profile, onSpin }) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(null);
  const [canSpin, setCanSpin] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    return profile?.last_spin_date !== today;
  });
  const [shimmer, setShimmer] = useState(false);
  const baseRotation = useRef(0);
  const shimmerRef = useRef(null);

  const today = new Date().toISOString().slice(0, 10);
  const alreadySpun = profile?.last_spin_date === today;

  // Shimmer on hub while spinning
  useEffect(() => {
    if (spinning) {
      shimmerRef.current = setInterval(() => setShimmer(s => !s), 300);
    } else {
      clearInterval(shimmerRef.current);
      setShimmer(false);
    }
    return () => clearInterval(shimmerRef.current);
  }, [spinning]);

  function handleSpin() {
    if (spinning || !canSpin) return;
    setSpinning(true);
    setResult(null);

    const prize = spinWheel();
    const prizeIndex = SPIN_PRIZES.findIndex(p => p.id === prize.id);

    const sliceCenter = prizeIndex * SLICE_ANGLE + SLICE_ANGLE / 2;
    const targetAngle = 360 - sliceCenter;
    const extraSpins = 6 * 360;
    const finalRotation = baseRotation.current + extraSpins + targetAngle;

    setRotation(finalRotation);
    baseRotation.current = finalRotation % 360;

    setTimeout(() => {
      setSpinning(false);
      setResult(prize);
      setCanSpin(false);
      // Cache spin date so FloatingSpinReminder hides immediately
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem("arcade_spin_date", today);
      onSpin(prize);
    }, 4500);
  }

  const cx = 130, cy = 130, r = 108;

  return (
    <div className="rounded-2xl overflow-hidden" style={{
      border: "1px solid rgba(167,139,250,0.25)",
      background: "linear-gradient(180deg, rgba(20,8,50,0.98) 0%, rgba(8,18,40,0.98) 100%)",
    }}>
      {/* ── Header banner ── */}
      <div className="relative px-5 py-4 flex items-center justify-between overflow-hidden"
        style={{ background: "linear-gradient(135deg, rgba(167,139,250,0.18), rgba(196,132,252,0.1))", borderBottom: "1px solid rgba(167,139,250,0.15)" }}>
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(167,139,250,0.3) 0px, transparent 1px, transparent 8px, rgba(167,139,250,0.3) 9px)" }} />
        <div className="flex items-center gap-2.5 relative z-10">
          <span className="text-xl">🎰</span>
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold" style={{ color: "#C084FC" }}>Daily Spin</p>
            <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>Max's Reward Wheel</p>
          </div>
        </div>
        {alreadySpun && !result && (
          <span className="relative z-10 flex items-center gap-1 text-[9px] px-2.5 py-1 rounded-full font-bold"
            style={{ background: "rgba(74,222,128,0.12)", color: "#4ADE80", border: "1px solid rgba(74,222,128,0.25)" }}>
            <Check className="w-2.5 h-2.5" /> Spun Today
          </span>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* ── Wheel container ── */}
        <div className="relative flex items-center justify-center" style={{ height: 280 }}>

          {/* Outer glow ring */}
          <div className="absolute rounded-full pointer-events-none"
            style={{
              width: 272, height: 272,
              background: spinning
                ? "radial-gradient(circle, rgba(167,139,250,0.12) 0%, transparent 70%)"
                : "radial-gradient(circle, rgba(167,139,250,0.05) 0%, transparent 70%)",
              transition: "background 0.3s",
              boxShadow: spinning
                ? "0 0 40px rgba(167,139,250,0.35), 0 0 80px rgba(167,139,250,0.15)"
                : "0 0 20px rgba(167,139,250,0.1)",
            }} />

          {/* Pointer / ticker at top */}
          <div className="absolute z-20 flex flex-col items-center"
            style={{ top: 2, left: "50%", transform: "translateX(-50%)" }}>
            {/* Decorative gem */}
            <div className="w-5 h-5 rounded-full flex items-center justify-center mb-0.5"
              style={{
                background: "radial-gradient(circle at 35% 35%, #E879F9, #7C3AED)",
                boxShadow: "0 0 8px rgba(232,121,249,0.8), 0 2px 4px rgba(0,0,0,0.5)",
                border: "1.5px solid rgba(255,255,255,0.3)",
              }} />
            {/* Triangle pointer */}
            <div style={{
              width: 0, height: 0,
              borderLeft: "9px solid transparent",
              borderRight: "9px solid transparent",
              borderTop: "20px solid #E879F9",
              filter: "drop-shadow(0 0 6px rgba(232,121,249,0.9))",
            }} />
          </div>

          {/* The spinning wheel */}
          <svg
            width={260}
            height={260}
            viewBox="0 0 260 260"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? "transform 4.5s cubic-bezier(0.17, 0.67, 0.08, 1.0)" : "none",
            }}
          >
            <defs>
              {/* Radial gradient for each slice */}
              {SPIN_PRIZES.map((_, i) => {
                const pal = SLICE_PALETTES[i % SLICE_PALETTES.length];
                return (
                  <radialGradient key={`grad${i}`} id={`sg${i}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={pal.inner} />
                    <stop offset="100%" stopColor={pal.outer} />
                  </radialGradient>
                );
              })}
              {/* Rim gold gradient */}
              <linearGradient id="rimGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FACC15" />
                <stop offset="50%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#CA8A04" />
              </linearGradient>
              {/* Hub gradient */}
              <radialGradient id="hubGrad" cx="40%" cy="30%" r="60%">
                <stop offset="0%" stopColor="#6D28D9" />
                <stop offset="100%" stopColor="#1a0a3a" />
              </radialGradient>
              <radialGradient id="hubShine" cx="40%" cy="30%" r="60%">
                <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#6D28D9" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Scalloped outer rim */}
            <path d={scallop(cx, cy, r + 8, 48)} fill="url(#rimGold)" opacity="0.9" />

            {/* Dark ring behind slices */}
            <circle cx={cx} cy={cy} r={r + 2} fill="#0d0520" />

            {/* Slices */}
            {SPIN_PRIZES.map((prize, i) => {
              const pal = SLICE_PALETTES[i % SLICE_PALETTES.length];
              const startAngle = i * SLICE_ANGLE - 90;
              const endAngle = startAngle + SLICE_ANGLE;

              const x1 = cx + r * Math.cos(toRad(startAngle));
              const y1 = cy + r * Math.sin(toRad(startAngle));
              const x2 = cx + r * Math.cos(toRad(endAngle));
              const y2 = cy + r * Math.sin(toRad(endAngle));

              const midAngle = startAngle + SLICE_ANGLE / 2;
              const emojiR = 78;
              const ex = cx + emojiR * Math.cos(toRad(midAngle));
              const ey = cy + emojiR * Math.sin(toRad(midAngle));

              const labelR = 56;
              const lx = cx + labelR * Math.cos(toRad(midAngle));
              const ly = cy + labelR * Math.sin(toRad(midAngle));

              return (
                <g key={prize.id}>
                  {/* Slice fill */}
                  <path
                    d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`}
                    fill={`url(#sg${i})`}
                  />
                  {/* Colored rim accent per slice */}
                  <path
                    d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`}
                    fill="none"
                    stroke={pal.rim}
                    strokeWidth="1.5"
                    opacity="0.4"
                  />
                  {/* Divider line */}
                  <line
                    x1={cx} y1={cy}
                    x2={cx + r * Math.cos(toRad(startAngle))}
                    y2={cy + r * Math.sin(toRad(startAngle))}
                    stroke="rgba(255,255,255,0.08)" strokeWidth="1"
                  />
                  {/* Bubble/badge behind emoji */}
                  <circle cx={ex} cy={ey} r={16}
                    fill={pal.inner}
                    stroke={pal.rim}
                    strokeWidth="1.5"
                    opacity="0.85"
                  />
                  {/* Emoji */}
                  <text x={ex} y={ey} textAnchor="middle" dominantBaseline="middle" fontSize="14"
                    transform={`rotate(${midAngle + 90}, ${ex}, ${ey})`}>
                    {prize.emoji}
                  </text>
                  {/* Label */}
                  <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
                    fontSize="7" fontWeight="800" fill={pal.text}
                    transform={`rotate(${midAngle + 90}, ${lx}, ${ly})`}
                    style={{ textShadow: `0 0 4px ${pal.rim}` }}>
                    {prize.label}
                  </text>
                </g>
              );
            })}

            {/* Inner shadow ring */}
            <circle cx={cx} cy={cy} r={r} fill="none"
              stroke="rgba(0,0,0,0.6)" strokeWidth="4" />

            {/* Hub outer ring */}
            <circle cx={cx} cy={cy} r={24} fill="#0d0520"
              stroke="rgba(250,204,21,0.6)" strokeWidth="3" />

            {/* Hub gradient fill */}
            <circle cx={cx} cy={cy} r={21} fill="url(#hubGrad)" />

            {/* Hub shine */}
            <circle cx={cx} cy={cy} r={21} fill="url(#hubShine)" opacity="0.5" />

            {/* Hub star / bolt */}
            <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize="18">
              ⚡
            </text>

            {/* Hub shine dot */}
            <circle cx={cx - 7} cy={cy - 7} r={4}
              fill="rgba(255,255,255,0.25)" />
          </svg>

          {/* Base pedestal */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2"
            style={{ width: 160, height: 28 }}>
            {/* Trapezoid base */}
            <svg width="160" height="28" viewBox="0 0 160 28">
              <defs>
                <linearGradient id="baseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#1e3a5f" />
                  <stop offset="100%" stopColor="#0a1a2e" />
                </linearGradient>
              </defs>
              <path d="M15,0 L145,0 L160,28 L0,28 Z" fill="url(#baseGrad)"
                stroke="rgba(56,189,248,0.4)" strokeWidth="1" />
              {/* Shine */}
              <path d="M20,4 L140,4 L148,12 L12,12 Z" fill="rgba(56,189,248,0.08)" />
            </svg>
          </div>
        </div>

        {/* ── Result banner ── */}
        {result && (
          <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
            style={{
              background: `linear-gradient(135deg, ${result.color}18, ${result.color}08)`,
              border: `1.5px solid ${result.color}40`,
              boxShadow: `0 0 20px ${result.color}20`,
            }}>
            <span className="text-3xl">{result.emoji}</span>
            <div>
              <p className="font-bold text-sm" style={{ color: result.color }}>You won: {result.label}! 🎉</p>
              <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.5)" }}>
                {result.type === "xp" ? "XP added to your profile" : result.type === "raffle" ? "Raffle tickets added" : "Badge unlocked!"}
              </p>
            </div>
            <Check className="w-5 h-5 ml-auto shrink-0" style={{ color: result.color }} />
          </div>
        )}

        {/* ── Spin button ── */}
        <button
          onClick={handleSpin}
          disabled={spinning || alreadySpun}
          className="w-full py-4 rounded-2xl font-bold text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed relative overflow-hidden"
          style={{
            background: spinning || alreadySpun
              ? "rgba(255,255,255,0.04)"
              : "linear-gradient(135deg, #7C3AED, #A78BFA, #C084FC)",
            color: spinning || alreadySpun ? "rgba(148,185,230,0.35)" : "#fff",
            boxShadow: spinning || alreadySpun ? "none" : "0 0 24px rgba(167,139,250,0.4), 0 4px 12px rgba(0,0,0,0.3)",
            border: spinning || alreadySpun ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(196,132,252,0.4)",
          }}
        >
          {/* Shine sweep when active */}
          {!spinning && !alreadySpun && (
            <span className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                background: "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)",
                animation: "shine 2.5s infinite",
              }} />
          )}
          <span className="relative z-10">
            {spinning ? "✨ Spinning…" : alreadySpun && !result ? "🕐 Come Back Tomorrow" : "🎰 Spin the Wheel"}
          </span>
        </button>

        {/* Tomorrow countdown hint */}
        {alreadySpun && (
          <p className="text-center text-[10px] flex items-center justify-center gap-1.5"
            style={{ color: "rgba(148,185,230,0.35)" }}>
            <Clock className="w-3 h-3" />
            Next spin resets at midnight
          </p>
        )}

        {/* ── Prize legend ── */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {SPIN_PRIZES.map((p, i) => {
            const pal = SLICE_PALETTES[i % SLICE_PALETTES.length];
            return (
              <div key={p.id} className="flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl"
                style={{
                  background: `linear-gradient(135deg, ${pal.inner}, ${pal.outer})`,
                  border: `1px solid ${pal.rim}30`,
                }}>
                <span className="text-base">{p.emoji}</span>
                <span className="text-[8px] text-center font-bold leading-tight" style={{ color: pal.text }}>{p.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes shine {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
}