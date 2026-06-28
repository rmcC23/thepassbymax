// Shared avatar visual component — used on Home (MaxCommandCenter) and MaxAvatarLibrary
// All avatars share the same intelligence; only appearance changes.
import HydroModeAvatar from "@/components/avatars/HydroModeAvatar";

export default function AvatarVisual({ avatar, size = 96, animationState = "idle", audioAmplitude = 0 }) {
  const s = size;
  const style = { width: s, height: s, position: "relative" };

  switch (avatar?.id) {
    // ── HYDRO: Living water sphere ──
    case "hydro":
      return (
        <div style={{ width: s, height: s, display: "flex", alignItems: "center", justifyContent: "center", overflow: "visible" }}>
          <HydroModeAvatar size={s * 0.82} animationState={animationState} audioAmplitude={audioAmplitude} quality="high" />
        </div>
      );
    // ── ENTERPRISE: Holographic AI OS — Tesla/Jarvis/Vision Pro inspired ──
    case "enterprise":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin"
            style={{ borderColor: "transparent", borderTopColor: "#00E5FF", borderRightColor: "rgba(0,229,255,0.25)", animationDuration: "10s" }} />
          <div className="absolute rounded-full border-2 animate-spin"
            style={{ inset: s * 0.075, borderColor: "transparent", borderBottomColor: "#00E5FF", borderLeftColor: "rgba(0,229,255,0.35)", animationDuration: "6s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.163, borderColor: "transparent", borderTopColor: "rgba(0,229,255,0.8)", animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-pulse"
            style={{ inset: s * 0.238, borderColor: "rgba(0,229,255,0.45)", animationDuration: "2s" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.313, background: "radial-gradient(circle, rgba(0,229,255,0.5) 0%, rgba(0,229,255,0.18) 50%, transparent 100%)", animationDuration: "3s" }} />
          {[0,45,90,135,180,225,270,315].map(deg => (
            <div key={deg} className="absolute rounded-full"
              style={{ width: s * 0.094, height: s * 0.094, background: "rgba(0,229,255,0.9)", boxShadow: "0 0 6px #00E5FF", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.475}px) translateY(-50%)` }} />
          ))}
          {[0,120,240].map((deg, i) => (
            <div key={i} className="absolute rounded-full animate-spin"
              style={{ width: s * 0.063, height: s * 0.063, background: "#00E5FF", boxShadow: "0 0 8px #00E5FF", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.25}px) translateY(-50%)`,
                animationDuration: "4s", animationDelay: `${i * 0.3}s` }} />
          ))}
          <span className="relative font-thin select-none animate-pulse"
            style={{ fontSize: s * 0.28, color: "#00E5FF", textShadow: "0 0 20px #00E5FF, 0 0 40px rgba(0,229,255,0.8), 0 0 80px rgba(0,229,255,0.4)", fontFamily: "Inter", animationDuration: "3s" }}>
            ◈
          </span>
        </div>
      );

    // ── PHANTOM: Mysterious purple shadow AI ──
    case "phantom":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border animate-spin"
            style={{ borderColor: "transparent", borderTopColor: "#A78BFA", borderLeftColor: "rgba(167,139,250,0.3)", animationDuration: "8s" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.083, borderColor: "transparent", borderBottomColor: "#7C3AED", animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.167, background: "radial-gradient(circle, rgba(167,139,250,0.35) 0%, transparent 70%)", animationDuration: "2.5s" }} />
          <span className="relative font-thin select-none"
            style={{ fontSize: s * 0.28, color: "#A78BFA", textShadow: "0 0 25px #A78BFA, 0 0 50px rgba(167,139,250,0.4)", fontFamily: "Inter" }}>✧</span>
        </div>
      );

    // ── AURORA: Warm hospitality AI ──
    case "aurora":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border animate-spin"
            style={{ borderColor: "transparent", borderTopColor: "#FB923C", borderRightColor: "rgba(251,146,60,0.4)", animationDuration: "6s" }} />
          <div className="absolute rounded-full border animate-pulse"
            style={{ inset: s * 0.125, borderColor: "rgba(251,146,60,0.25)", animationDuration: "2s" }} />
          <div className="absolute rounded-full"
            style={{ inset: s * 0.208, background: "radial-gradient(circle, rgba(251,146,60,0.4) 0%, rgba(244,63,94,0.2) 50%, transparent 100%)" }} />
          <span className="relative font-thin select-none"
            style={{ fontSize: s * 0.28, color: "#FB923C", textShadow: "0 0 20px #FB923C", fontFamily: "Inter" }}>❋</span>
        </div>
      );

    // ── CHEF: Culinary intelligence AI with culinary styling ──
    case "chef":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin"
            style={{ borderColor: "transparent", borderTopColor: "#FF4D7A", borderRightColor: "rgba(255,77,122,0.3)", animationDuration: "5s" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.1, borderColor: "transparent", borderBottomColor: "#FF4D7A", borderLeftColor: "rgba(255,77,122,0.2)", animationDuration: "8s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border"
            style={{ inset: s * 0.21, borderColor: "rgba(255,77,122,0.2)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.3, background: "radial-gradient(circle, rgba(255,77,122,0.4) 0%, transparent 70%)", animationDuration: "2s" }} />
          {/* Flame flicker dots */}
          {[30, 150, 270].map((deg, i) => (
            <div key={i} className="absolute rounded-full animate-pulse"
              style={{ width: s * 0.055, height: s * 0.055, background: "#FF4D7A", boxShadow: "0 0 5px #FF4D7A", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.35}px) translateY(-50%)`,
                animationDuration: `${1.2 + i * 0.3}s` }} />
          ))}
          <span className="relative font-thin select-none"
            style={{ fontSize: s * 0.28, color: "#FF4D7A", textShadow: "0 0 20px #FF4D7A, 0 0 40px rgba(255,77,122,0.4)", fontFamily: "Inter" }}>✦</span>
        </div>
      );

    // ── ANALYST: Financial intelligence with data viz rings ──
    case "analyst":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin"
            style={{ borderColor: "transparent", borderTopColor: "#4ADE80", borderRightColor: "rgba(74,222,128,0.3)", animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.1, borderColor: "transparent", borderBottomColor: "#4ADE80", borderLeftColor: "rgba(74,222,128,0.25)", animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border"
            style={{ inset: s * 0.22, borderColor: "rgba(74,222,128,0.2)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.32, background: "radial-gradient(circle, rgba(74,222,128,0.45) 0%, rgba(74,222,128,0.1) 60%, transparent 100%)", animationDuration: "2s" }} />
          {[0, 90, 180, 270].map((deg, i) => (
            <div key={i} className="absolute rounded-sm"
              style={{ width: s * 0.04, height: s * (0.08 + i * 0.02), background: "#4ADE80",
                boxShadow: "0 0 4px #4ADE80", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.38}px) translateY(-50%)` }} />
          ))}
          <span className="relative font-thin select-none"
            style={{ fontSize: s * 0.28, color: "#4ADE80", textShadow: "0 0 15px #4ADE80, 0 0 30px rgba(74,222,128,0.4)", fontFamily: "Inter" }}>▦</span>
        </div>
      );

    // ── COMMAND: Blue holographic tactical armor ──
    case "command":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin"
            style={{ borderColor: "transparent", borderTopColor: "#38BDF8", borderRightColor: "rgba(56,189,248,0.3)", animationDuration: "8s" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.1, borderColor: "rgba(56,189,248,0.25)", borderStyle: "dashed", animationDuration: "12s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.2, borderColor: "transparent", borderBottomColor: "#38BDF8", borderLeftColor: "rgba(56,189,248,0.4)", animationDuration: "4s" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.32, background: "radial-gradient(circle, rgba(56,189,248,0.5) 0%, rgba(56,189,248,0.15) 60%, transparent 100%)", animationDuration: "2s" }} />
          {[0, 90, 180, 270].map((deg) => (
            <div key={deg} className="absolute rounded-full"
              style={{ width: s * 0.094, height: s * 0.094, background: "#38BDF8", boxShadow: "0 0 5px #38BDF8", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.45}px) translateY(-50%)` }} />
          ))}
          <span className="relative font-thin select-none"
            style={{ fontSize: s * 0.28, color: "#38BDF8", textShadow: "0 0 20px #38BDF8, 0 0 40px rgba(56,189,248,0.4)", fontFamily: "Inter" }}>◉</span>
        </div>
      );

    // ── NEO: Friendly robot mascot — bright energetic hexagonal ──
    case "neo":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border-2 animate-pulse"
            style={{ borderColor: "rgba(56,189,248,0.3)", animationDuration: "1.5s" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.1, borderColor: "transparent", borderTopColor: "#38BDF8", borderRightColor: "rgba(56,189,248,0.4)", animationDuration: "2.5s" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.2, borderColor: "transparent", borderBottomColor: "rgba(56,189,248,0.6)", animationDuration: "4s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.3, background: "radial-gradient(circle, rgba(56,189,248,0.5) 0%, rgba(56,189,248,0.2) 50%, transparent 100%)", animationDuration: "1s" }} />
          {[0, 60, 120, 180, 240, 300].map((deg, i) => (
            <div key={i} className="absolute rounded-full animate-pulse"
              style={{ width: s * 0.063, height: s * 0.063, background: "#38BDF8", boxShadow: "0 0 6px #38BDF8", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.42}px) translateY(-50%)`,
                animationDuration: "1.5s", animationDelay: `${i * 0.15}s` }} />
          ))}
          <span className="relative font-thin select-none"
            style={{ fontSize: s * 0.28, color: "#38BDF8", textShadow: "0 0 20px #38BDF8, 0 0 40px rgba(56,189,248,0.5)", fontFamily: "Inter" }}>⬡</span>
        </div>
      );

    // ── VISION: Floating orb — Apple Vision Pro minimalism ──
    case "vision":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 70%)" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.1, borderColor: "rgba(226,232,240,0.15)", animationDuration: "20s" }} />
          <div className="absolute rounded-full border animate-pulse"
            style={{ inset: s * 0.2, borderColor: "rgba(226,232,240,0.2)", animationDuration: "3s" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.3, background: "radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 100%)", animationDuration: "4s" }} />
          <div className="rounded-full"
            style={{ width: s * 0.25, height: s * 0.25, background: "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(226,232,240,0.4) 50%, transparent 100%)", boxShadow: "0 0 30px rgba(255,255,255,0.3), 0 0 60px rgba(226,232,240,0.15)" }} />
        </div>
      );

    // ── NEXUS ──
    case "nexus":
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border animate-spin"
            style={{ borderColor: "transparent", borderTopColor: "#10B981", animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-spin"
            style={{ inset: s * 0.083, borderColor: "transparent", borderRightColor: "rgba(16,185,129,0.5)", animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border"
            style={{ inset: s * 0.167, borderColor: "rgba(16,185,129,0.15)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.25, background: "radial-gradient(circle, rgba(16,185,129,0.4) 0%, transparent 70%)", animationDuration: "1.5s" }} />
          <span className="relative font-thin select-none"
            style={{ fontSize: s * 0.22, color: "#10B981", textShadow: "0 0 20px #10B981", fontFamily: "Inter" }}>⬛</span>
        </div>
      );

    // ── DEFAULT FALLBACK ──
    default:
      return (
        <div className="relative flex items-center justify-center" style={style}>
          <div className="absolute inset-0 rounded-full border animate-pulse"
            style={{ borderColor: `${avatar?.accent || "#00E5FF"}40` }} />
          <div className="absolute rounded-full animate-pulse"
            style={{ inset: s * 0.2, background: `radial-gradient(circle, ${avatar?.accent || "#00E5FF"}30 0%, transparent 70%)` }} />
          <span className="relative"
            style={{ fontSize: s * 0.28, color: avatar?.accent || "#00E5FF", textShadow: `0 0 20px ${avatar?.accent || "#00E5FF"}` }}>
            {avatar?.emoji || "◈"}
          </span>
        </div>
      );
  }
}