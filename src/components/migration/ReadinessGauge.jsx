/**
 * ReadinessGauge — Live migration readiness visualization
 */
const F = { fontFamily: "Inter, sans-serif" };

export default function ReadinessGauge({ total, resolved, open, inReview }) {
  const pct = total === 0 ? 100 : Math.round((resolved / total) * 100);
  const isReady = pct === 100;

  const SIZE = 140;
  const R = 56;
  const circ = 2 * Math.PI * R;
  const dash = (pct / 100) * circ;
  const color = pct === 100 ? "#22C55E" : pct >= 75 ? "#F59E0B" : "#EF4444";

  return (
    <div className="flex flex-col items-center gap-3">
      <div style={{ position: "relative", width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} style={{ transform: "rotate(-90deg)" }}>
          <defs>
            <linearGradient id="rg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={color} stopOpacity="0.9"/>
              <stop offset="100%" stopColor={color} stopOpacity="0.5"/>
            </linearGradient>
          </defs>
          <circle cx={SIZE/2} cy={SIZE/2} r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={10}/>
          <circle cx={SIZE/2} cy={SIZE/2} r={R} fill="none"
            stroke="url(#rg-grad)" strokeWidth={10} strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            style={{ transition: "stroke-dasharray 0.8s cubic-bezier(0.34,1.56,0.64,1)", filter: `drop-shadow(0 0 6px ${color}80)` }}
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1, ...F }}>{pct}<span style={{ fontSize: 14, fontWeight: 500, color: "rgba(148,185,230,0.5)" }}>%</span></span>
          <span style={{ fontSize: 9, color: "rgba(148,185,230,0.5)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2, ...F }}>Ready</span>
        </div>
      </div>
      {isReady ? (
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
          style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.35)" }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#22C55E", boxShadow: "0 0 6px rgba(34,197,94,0.8)" }}/>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#22C55E", ...F }}>Migration Ready</span>
        </div>
      ) : (
        <p style={{ fontSize: 11, color: "rgba(148,185,230,0.45)", textAlign: "center", ...F }}>
          {open} open · {inReview} in review
        </p>
      )}
    </div>
  );
}