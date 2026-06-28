/**
 * MaxVoiceStatusBar — State indicator strip
 */
const STATE_CONFIG = {
  idle:      { label: "Ready",       color: "#00E5FF", pulse: false, dot: "#4ADE80" },
  listening: { label: "Listening…",  color: "#3B82F6", pulse: true,  dot: "#3B82F6" },
  thinking:  { label: "Thinking…",   color: "#A78BFA", pulse: true,  dot: "#A78BFA" },
  speaking:  { label: "Speaking",    color: "#00E5FF", pulse: false, dot: "#00E5FF" },
  loading:   { label: "Processing…", color: "#FACC15", pulse: true,  dot: "#FACC15" },
};

export default function MaxVoiceStatusBar({ state = "idle", transcript = "", intent = "" }) {
  const cfg = STATE_CONFIG[state] || STATE_CONFIG.idle;

  return (
    <div className="flex items-center gap-3 px-4 py-2 rounded-xl"
      style={{ background: "rgba(5,11,30,0.8)", border: `1px solid ${cfg.color}30` }}>
      <span
        className={cfg.pulse ? "animate-pulse" : ""}
        style={{ width: 8, height: 8, borderRadius: "50%", background: cfg.dot, boxShadow: `0 0 8px ${cfg.dot}`, display: "inline-block", flexShrink: 0 }}
      />
      <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: cfg.color, fontFamily: "Inter", minWidth: 90 }}>
        {cfg.label}
      </span>
      {transcript && (
        <span className="text-xs flex-1 truncate" style={{ color: "rgba(148,185,230,0.6)", fontFamily: "Inter" }}>
          "{transcript}"
        </span>
      )}
      {intent && !transcript && (
        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "rgba(167,139,250,0.1)", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.2)" }}>
          {intent}
        </span>
      )}
    </div>
  );
}