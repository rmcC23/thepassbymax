import { useState, useEffect } from "react";
import { Check, Crown, Zap, X, Sparkles, Star, ChevronRight, Lock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { AVATAR_PACKS, getAvatarById, DEFAULT_AVATAR_ID } from "@/lib/avatarRegistry";

// ── Animated Avatar Visuals ───────────────────────────────────────

function AvatarVisual({ avatar, size = 96 }) {
  const s = size;
  const st = { width: s, height: s };

  switch (avatar.id) {
    case "enterprise":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border animate-spin" style={{ borderColor: "rgba(0,229,255,0.2)", borderTopColor: "#00E5FF", animationDuration: "4s" }} />
          <div className="absolute inset-2 rounded-full border animate-spin" style={{ borderColor: "rgba(56,189,248,0.15)", borderBottomColor: "#38BDF8", animationDuration: "6s", animationDirection: "reverse" }} />
          <div className="absolute inset-5 rounded-full" style={{ background: "radial-gradient(circle, rgba(0,229,255,0.4) 0%, rgba(56,189,248,0.15) 60%, transparent 100%)" }} />
          <span className="relative font-thin select-none" style={{ fontSize: s * 0.3, color: "#00E5FF", textShadow: "0 0 20px #00E5FF", fontFamily: "Inter" }}>◈</span>
        </div>
      );
    case "phantom":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border animate-spin" style={{ borderColor: "transparent", borderTopColor: "#A78BFA", borderLeftColor: "rgba(167,139,250,0.3)", animationDuration: "8s" }} />
          <div className="absolute inset-2 rounded-full border animate-spin" style={{ borderColor: "transparent", borderBottomColor: "#7C3AED", animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute inset-4 rounded-full animate-pulse" style={{ background: "radial-gradient(circle, rgba(167,139,250,0.35) 0%, transparent 70%)", animationDuration: "2.5s" }} />
          <span className="relative font-thin select-none" style={{ fontSize: s * 0.28, color: "#A78BFA", textShadow: "0 0 25px #A78BFA, 0 0 50px rgba(167,139,250,0.4)", fontFamily: "Inter" }}>✧</span>
        </div>
      );
    case "nexus":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border animate-spin" style={{ borderColor: "transparent", borderTopColor: "#10B981", animationDuration: "3s" }} />
          <div className="absolute inset-2 rounded-full border animate-spin" style={{ borderColor: "transparent", borderRightColor: "rgba(16,185,129,0.5)", animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute inset-4 rounded-full border" style={{ borderColor: "rgba(16,185,129,0.15)", borderStyle: "dashed" }} />
          <div className="absolute inset-6 rounded-full animate-pulse" style={{ background: "radial-gradient(circle, rgba(16,185,129,0.4) 0%, transparent 70%)", animationDuration: "1.5s" }} />
          <span className="relative font-thin select-none" style={{ fontSize: s * 0.22, color: "#10B981", textShadow: "0 0 20px #10B981", fontFamily: "Inter" }}>⬛</span>
        </div>
      );
    case "chef":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border animate-spin" style={{ borderColor: "transparent", borderTopColor: "#FF4D7A", borderRightColor: "rgba(255,77,122,0.3)", animationDuration: "5s" }} />
          <div className="absolute inset-3 rounded-full border" style={{ borderColor: "rgba(255,77,122,0.2)" }} />
          <div className="absolute inset-5 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,77,122,0.3) 0%, transparent 70%)" }} />
          <span className="relative font-thin select-none" style={{ fontSize: s * 0.28, color: "#FF4D7A", textShadow: "0 0 20px #FF4D7A", fontFamily: "Inter" }}>✦</span>
        </div>
      );
    case "hospitality":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: "#C084FC", borderRightColor: "rgba(192,132,252,0.3)", animationDuration: "7s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: "10%", borderColor: "transparent", borderBottomColor: "#A855F7", animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border animate-pulse" style={{ inset: "22%", borderColor: "rgba(192,132,252,0.25)", animationDuration: "2s" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: "34%", background: "radial-gradient(circle, rgba(192,132,252,0.45) 0%, rgba(168,85,247,0.15) 60%, transparent 100%)", animationDuration: "3s" }} />
          {[0, 60, 120, 180, 240, 300].map((deg, i) => (
            <div key={i} className="absolute w-1 h-1 rounded-full animate-pulse"
              style={{ background: "#C084FC", boxShadow: "0 0 5px #C084FC", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.42}px) translateY(-50%)`,
                animationDuration: "2s", animationDelay: `${i * 0.2}s` }} />
          ))}
          <span className="relative font-thin select-none" style={{ fontSize: s * 0.28, color: "#C084FC", textShadow: "0 0 20px #C084FC, 0 0 40px rgba(192,132,252,0.4)", fontFamily: "Inter" }}>❋</span>
        </div>
      );
    case "neo":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2 animate-pulse" style={{ borderColor: "rgba(56,189,248,0.3)", animationDuration: "2s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: "8%", borderColor: "transparent", borderTopColor: "#38BDF8", borderRightColor: "rgba(56,189,248,0.25)", animationDuration: "5s" }} />
          <div className="relative flex flex-col items-center" style={{ gap: 0 }}>
            <div style={{ width: 2, height: s * 0.09, background: "rgba(56,189,248,0.55)", marginBottom: -1 }} />
            <div className="rounded-full animate-pulse" style={{ width: s * 0.06, height: s * 0.06, background: "#38BDF8", boxShadow: "0 0 8px #38BDF8", marginBottom: s * 0.01, animationDuration: "1.5s" }} />
            <div className="flex flex-col items-center justify-center rounded-xl"
              style={{ width: s * 0.46, height: s * 0.4, background: "linear-gradient(160deg, #0D2840 0%, #071525 100%)", border: "2px solid rgba(56,189,248,0.6)", boxShadow: "0 0 14px rgba(56,189,248,0.2)" }}>
              <div className="flex gap-2 mb-1">
                <div className="rounded-full animate-pulse" style={{ width: s * 0.1, height: s * 0.075, background: "#38BDF8", boxShadow: "0 0 10px #38BDF8", animationDuration: "3s" }} />
                <div className="rounded-full animate-pulse" style={{ width: s * 0.1, height: s * 0.075, background: "#38BDF8", boxShadow: "0 0 10px #38BDF8", animationDuration: "3s", animationDelay: "0.3s" }} />
              </div>
              <div className="flex gap-0.5">
                {[0.3, 0.7, 0.7, 0.7, 0.3].map((op, i) => (
                  <div key={i} className="rounded-sm" style={{ width: s * 0.035, height: s * 0.022, background: `rgba(56,189,248,${op})` }} />
                ))}
              </div>
            </div>
            <div style={{ width: s * 0.14, height: s * 0.045, background: "rgba(56,189,248,0.2)", border: "1px solid rgba(56,189,248,0.35)", marginTop: -1 }} />
          </div>
        </div>
      );
    case "command":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: "#38BDF8", animationDuration: "6s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: "12%", borderColor: "transparent", borderBottomColor: "rgba(56,189,248,0.5)", animationDuration: "4s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border" style={{ inset: "22%", borderColor: "rgba(56,189,248,0.2)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: "34%", background: "radial-gradient(circle, rgba(56,189,248,0.4) 0%, transparent 70%)", animationDuration: "2s" }} />
          {[0, 90, 180, 270].map((deg) => (
            <div key={deg} className="absolute w-1.5 h-1.5 rounded-full"
              style={{ background: "#38BDF8", boxShadow: "0 0 6px #38BDF8", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.42}px) translateY(-50%)` }} />
          ))}
          <span className="relative font-thin select-none" style={{ fontSize: s * 0.28, color: "#38BDF8", textShadow: "0 0 20px #38BDF8", fontFamily: "Inter" }}>◉</span>
        </div>
      );
    case "analyst":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: "#4ADE80", borderRightColor: "rgba(74,222,128,0.3)", animationDuration: "3s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: "10%", borderColor: "transparent", borderBottomColor: "#4ADE80", borderLeftColor: "rgba(74,222,128,0.25)", animationDuration: "5s", animationDirection: "reverse" }} />
          <div className="absolute rounded-full border" style={{ inset: "22%", borderColor: "rgba(74,222,128,0.2)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full animate-pulse" style={{ inset: "32%", background: "radial-gradient(circle, rgba(74,222,128,0.45) 0%, rgba(74,222,128,0.1) 60%, transparent 100%)", animationDuration: "2s" }} />
          {[0, 90, 180, 270].map((deg, i) => (
            <div key={i} className="absolute rounded-sm"
              style={{ width: s * 0.04, height: s * (0.08 + i * 0.02), background: "#4ADE80",
                boxShadow: "0 0 4px #4ADE80", top: "50%", left: "50%",
                transform: `rotate(${deg}deg) translateX(${s * 0.38}px) translateY(-50%)` }} />
          ))}
          <span className="relative font-thin select-none" style={{ fontSize: s * 0.28, color: "#4ADE80", textShadow: "0 0 15px #4ADE80, 0 0 30px rgba(74,222,128,0.4)", fontFamily: "Inter" }}>▦</span>
        </div>
      );
    case "vision":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)" }} />
          <div className="absolute inset-3 rounded-full border animate-pulse" style={{ borderColor: "rgba(226,232,240,0.15)", animationDuration: "4s" }} />
          <div className="absolute inset-6 rounded-full border animate-pulse" style={{ borderColor: "rgba(226,232,240,0.1)", animationDuration: "3s", animationDelay: "1s" }} />
          <div className="absolute rounded-full animate-pulse" style={{ width: s * 0.28, height: s * 0.28, background: "radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(226,232,240,0.3) 50%, transparent 100%)", boxShadow: "0 0 30px rgba(255,255,255,0.35)", animationDuration: "3s" }} />
        </div>
      );
    case "pulse":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2 animate-spin" style={{ borderColor: "transparent", borderTopColor: "#F472B6", borderRightColor: "rgba(244,114,182,0.3)", animationDuration: "5s" }} />
          <div className="absolute rounded-full border animate-spin" style={{ inset: "10%", borderColor: "transparent", borderBottomColor: "#EC4899", animationDuration: "7s", animationDirection: "reverse" }} />
          {/* Waveform bars */}
          <div className="absolute flex items-center gap-0.5" style={{ bottom: "28%" }}>
            {[0.4, 0.7, 1, 0.6, 0.9, 0.5, 0.8, 0.4].map((h, i) => (
              <div key={i} className="rounded-full animate-pulse"
                style={{ width: s * 0.028, height: s * h * 0.18, background: "#F472B6",
                  boxShadow: "0 0 4px #F472B6", animationDuration: `${0.8 + i * 0.1}s`, animationDelay: `${i * 0.1}s` }} />
            ))}
          </div>
          <div className="absolute rounded-full animate-pulse" style={{ inset: "36%", background: "radial-gradient(circle, rgba(244,114,182,0.5) 0%, transparent 70%)", animationDuration: "1.5s" }} />
        </div>
      );
    // ── LEGENDARY — locked visuals (dimmed + lock icon overlay handled in card) ──
    case "titan":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2" style={{ borderColor: "rgba(245,158,11,0.3)" }} />
          <div className="absolute rounded-full border" style={{ inset: "14%", borderColor: "rgba(245,158,11,0.15)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full" style={{ inset: "28%", background: "radial-gradient(circle, rgba(245,158,11,0.3) 0%, transparent 70%)" }} />
          <span className="relative" style={{ fontSize: s * 0.28, color: "#F59E0B", textShadow: "0 0 15px #F59E0B", fontFamily: "Inter" }}>⚔</span>
        </div>
      );
    case "maestro":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2" style={{ borderColor: "rgba(129,140,248,0.3)" }} />
          <div className="absolute rounded-full border" style={{ inset: "14%", borderColor: "rgba(129,140,248,0.15)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full" style={{ inset: "28%", background: "radial-gradient(circle, rgba(129,140,248,0.3) 0%, transparent 70%)" }} />
          <span className="relative" style={{ fontSize: s * 0.28, color: "#818CF8", textShadow: "0 0 15px #818CF8", fontFamily: "Inter" }}>♪</span>
        </div>
      );
    case "forge":
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border-2" style={{ borderColor: "rgba(251,146,60,0.3)" }} />
          <div className="absolute rounded-full border" style={{ inset: "14%", borderColor: "rgba(251,146,60,0.15)", borderStyle: "dashed" }} />
          <div className="absolute rounded-full" style={{ inset: "28%", background: "radial-gradient(circle, rgba(251,146,60,0.3) 0%, transparent 70%)" }} />
          <span className="relative" style={{ fontSize: s * 0.28, color: "#FB923C", textShadow: "0 0 15px #FB923C", fontFamily: "Inter" }}>⚙</span>
        </div>
      );
    default:
      return (
        <div className="relative flex items-center justify-center" style={st}>
          <div className="absolute inset-0 rounded-full border animate-pulse" style={{ borderColor: `${avatar.accent}40` }} />
          <span className="relative" style={{ fontSize: s * 0.28, color: avatar.accent, textShadow: `0 0 20px ${avatar.accent}` }}>{avatar.emoji}</span>
        </div>
      );
  }
}

// ── Avatar Card (grid item) ───────────────────────────────────────

function AvatarCard({ avatar, isActive, isPreviewing, onClick }) {
  const isLocked = avatar.isLocked;
  return (
    <motion.div
      whileHover={{ scale: isLocked ? 1.01 : 1.03 }}
      whileTap={{ scale: isLocked ? 1 : 0.97 }}
      onClick={onClick}
      className="relative cursor-pointer rounded-2xl p-3 flex flex-col items-center gap-2.5 transition-all"
      style={{
        background: isLocked ? "rgba(255,255,255,0.01)" : isPreviewing ? `${avatar.accent}08` : "rgba(255,255,255,0.02)",
        border: `1px solid ${isLocked ? "rgba(255,255,255,0.06)" : isPreviewing ? avatar.accent : isActive ? `${avatar.accent}60` : "rgba(56,189,248,0.1)"}`,
        boxShadow: isPreviewing && !isLocked ? `0 0 18px ${avatar.glow}` : "none",
        opacity: isLocked ? 0.6 : 1,
      }}
    >
      {/* Lock overlay for legendary */}
      {isLocked && (
        <div className="absolute inset-0 rounded-2xl flex items-center justify-center z-10" style={{ background: "rgba(4,13,28,0.4)" }}>
          <div className="flex flex-col items-center gap-1">
            <Lock className="w-4 h-4" style={{ color: "rgba(148,185,230,0.5)" }} />
            <span className="text-[8px]" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>Unlocks as you grow</span>
          </div>
        </div>
      )}

      {/* Premium/Legendary badge */}
      {avatar.isPremium && !isLocked && (
        <div className="absolute top-2 left-2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full" style={{ background: `${avatar.accent}20`, border: `1px solid ${avatar.accent}40` }}>
          <Star className="w-2 h-2" style={{ color: avatar.accent }} />
          <span className="text-[7px] font-bold uppercase tracking-wider" style={{ color: avatar.accent, fontFamily: "Inter" }}>
            {avatar.badge === "LEGENDARY" ? "LEGENDARY" : "PREMIUM"}
          </span>
        </div>
      )}

      {/* Active check */}
      {isActive && !isLocked && (
        <div className="absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center" style={{ background: avatar.accent }}>
          <Check className="w-2.5 h-2.5" style={{ color: "#050B1E" }} />
        </div>
      )}

      <div className="mt-2">
        <AvatarVisual avatar={avatar} size={80} />
      </div>

      <div className="text-center w-full">
        <p className="text-[11px] font-semibold leading-tight" style={{ color: isLocked ? "rgba(148,185,230,0.4)" : isPreviewing ? avatar.accent : "#E2F0FF", fontFamily: "Inter" }}>
          {avatar.name}
        </p>
        <p className="text-[9px] mt-0.5 truncate" style={{ color: "rgba(148,185,230,0.35)", fontFamily: "Inter" }}>
          {avatar.tagline.split(" · ")[0]}
        </p>
      </div>
    </motion.div>
  );
}

// ── Main Component ────────────────────────────────────────────────

export default function MaxAvatarLibrary({ onClose, onSelect }) {
  const [activeAvatarId, setActiveAvatarId] = useState(DEFAULT_AVATAR_ID);
  const [previewId, setPreviewId] = useState(DEFAULT_AVATAR_ID);
  const [activePackId, setActivePackId] = useState(AVATAR_PACKS[0].id);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    base44.auth.me().then(u => {
      const id = u?.max_avatar || DEFAULT_AVATAR_ID;
      setActiveAvatarId(id);
      setPreviewId(id);
      const pack = AVATAR_PACKS.find(p => p.avatars.some(a => a.id === id));
      if (pack) setActivePackId(pack.id);
    }).catch(() => {});
  }, []);

  const handleSetDefault = async () => {
    setSaving(true);
    await base44.auth.updateMe({ max_avatar: previewId });
    setActiveAvatarId(previewId);
    setSaving(false);
    setSaved(true);
    if (onSelect) onSelect(previewId);
    setTimeout(() => { setSaved(false); if (onClose) onClose(); }, 1400);
  };

  const previewAvatar = getAvatarById(previewId);
  const activePack = AVATAR_PACKS.find(p => p.id === activePackId) || AVATAR_PACKS[0];
  const currentAvatar = getAvatarById(activeAvatarId);
  const isPreviewLocked = previewAvatar.isLocked;

  return (
    <div className="fixed inset-0 z-50 flex overflow-hidden" style={{ background: "rgba(4,13,28,0.98)", backdropFilter: "blur(20px)", fontFamily: "Inter, sans-serif" }}>

      {/* ── LEFT SIDEBAR ── */}
      <div className="w-64 shrink-0 flex flex-col h-full" style={{ borderRight: "1px solid rgba(56,189,248,0.1)", background: "rgba(5,12,26,0.9)" }}>
        <div className="px-5 pt-5 pb-4 shrink-0" style={{ borderBottom: "1px solid rgba(56,189,248,0.08)" }}>
          <p className="text-[8px] tracking-[0.4em] uppercase mb-1" style={{ color: "#00E5FF" }}>MAX OS · AVATAR SYSTEM</p>
          <h1 className="text-base font-semibold" style={{ color: "#E2F0FF" }}>Max Avatar Library</h1>
        </div>

        <div className="px-5 py-4 shrink-0" style={{ borderBottom: "1px solid rgba(56,189,248,0.08)" }}>
          <p className="text-[9px] tracking-widest uppercase mb-3" style={{ color: "rgba(148,185,230,0.4)" }}>Current Selection</p>
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: `${currentAvatar.accent}08`, border: `1px solid ${currentAvatar.accent}30` }}>
            <div className="shrink-0"><AvatarVisual avatar={currentAvatar} size={44} /></div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color: currentAvatar.accent }}>{currentAvatar.name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#4ADE80" }} />
                <span className="text-[9px]" style={{ color: "rgba(148,185,230,0.5)" }}>Active</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-3 px-3">
          <p className="text-[9px] tracking-widest uppercase mb-2 px-2" style={{ color: "rgba(148,185,230,0.35)" }}>Categories</p>
          <div className="space-y-1">
            {AVATAR_PACKS.map(pack => {
              const isActive = activePackId === pack.id;
              const hasCurrentAvatar = pack.avatars.some(a => a.id === activeAvatarId);
              return (
                <button key={pack.id} onClick={() => setActivePackId(pack.id)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left"
                  style={{ background: isActive ? "rgba(56,189,248,0.08)" : "transparent", border: `1px solid ${isActive ? "rgba(56,189,248,0.2)" : "transparent"}` }}>
                  <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: isActive ? "#00E5FF" : "rgba(148,185,230,0.25)", boxShadow: isActive ? "0 0 6px #00E5FF" : "none" }} />
                  <span className="flex-1 text-xs" style={{ color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.5)", fontWeight: isActive ? 500 : 400 }}>{pack.label}</span>
                  <div className="flex items-center gap-1.5">
                    {pack.isLegendary && <Lock className="w-2.5 h-2.5" style={{ color: "rgba(148,185,230,0.3)" }} />}
                    {hasCurrentAvatar && <div className="w-1 h-1 rounded-full" style={{ background: "#4ADE80" }} />}
                    <span className="text-[9px]" style={{ color: "rgba(148,185,230,0.3)" }}>{pack.avatars.length}</span>
                    <ChevronRight className="w-3 h-3" style={{ color: isActive ? "#00E5FF" : "rgba(148,185,230,0.3)" }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {onClose && (
          <div className="p-4 shrink-0" style={{ borderTop: "1px solid rgba(56,189,248,0.08)" }}>
            <button onClick={onClose} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs transition-all"
              style={{ color: "rgba(148,185,230,0.4)", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>
        )}
      </div>

      {/* ── MAIN GRID ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-6 py-4 shrink-0 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(56,189,248,0.08)" }}>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold" style={{ color: "#E2F0FF" }}>{activePack.label}</h2>
              {activePack.isLegendary && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)" }}>
                  <Lock className="w-2.5 h-2.5" style={{ color: "#F59E0B" }} />
                  <span className="text-[8px] font-bold uppercase" style={{ color: "#F59E0B" }}>Unlocks as you grow</span>
                </div>
              )}
            </div>
            <p className="text-[11px] mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>{activePack.description}</p>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full" style={{ background: "rgba(56,189,248,0.06)", border: "1px solid rgba(56,189,248,0.12)", color: "rgba(148,185,230,0.5)" }}>
            {activePack.avatars.length} avatar{activePack.avatars.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {activePack.avatars.map(avatar => (
              <AvatarCard
                key={avatar.id}
                avatar={avatar}
                isActive={activeAvatarId === avatar.id}
                isPreviewing={previewId === avatar.id}
                onClick={() => setPreviewId(avatar.id)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT PREVIEW PANEL ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={previewId}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.18 }}
          className="w-80 shrink-0 flex flex-col h-full overflow-y-auto"
          style={{ borderLeft: "1px solid rgba(56,189,248,0.1)", background: "rgba(6,15,32,0.95)" }}
        >
          <div className="px-6 pt-8 pb-5 flex flex-col items-center text-center shrink-0" style={{ borderBottom: "1px solid rgba(56,189,248,0.08)" }}>
            <p className="text-[8px] tracking-[0.4em] uppercase mb-5" style={{ color: isPreviewLocked ? "rgba(148,185,230,0.3)" : previewAvatar.accent }}>AVATAR PREVIEW</p>
            <div className="w-36 h-36 rounded-full flex items-center justify-center mb-5 relative"
              style={{ background: previewAvatar.bg, boxShadow: `0 0 50px ${previewAvatar.glow}`, border: `1px solid ${previewAvatar.accent}25`, opacity: isPreviewLocked ? 0.5 : 1 }}>
              <AvatarVisual avatar={previewAvatar} size={130} />
              {isPreviewLocked && (
                <div className="absolute inset-0 rounded-full flex items-center justify-center" style={{ background: "rgba(4,13,28,0.6)" }}>
                  <Lock className="w-8 h-8" style={{ color: "rgba(148,185,230,0.5)" }} />
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-2 mb-3 flex-wrap">
              {previewAvatar.isLocked && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)" }}>
                  <Lock className="w-2.5 h-2.5" style={{ color: "#F59E0B" }} />
                  <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: "#F59E0B" }}>LEGENDARY</span>
                </div>
              )}
              {previewAvatar.isPremium && !previewAvatar.isLocked && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: `${previewAvatar.accent}15`, border: `1px solid ${previewAvatar.accent}35` }}>
                  <Star className="w-2.5 h-2.5" style={{ color: previewAvatar.accent }} />
                  <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: previewAvatar.accent }}>PREMIUM</span>
                </div>
              )}
              {previewAvatar.isDefault && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.25)" }}>
                  <Crown className="w-2.5 h-2.5" style={{ color: "#00E5FF" }} />
                  <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: "#00E5FF" }}>DEFAULT</span>
                </div>
              )}
            </div>

            <h2 className="text-base font-semibold mb-1" style={{ color: "#E2F0FF" }}>{previewAvatar.name}</h2>
            <p className="text-[10px]" style={{ color: isPreviewLocked ? "rgba(148,185,230,0.4)" : previewAvatar.accent }}>{previewAvatar.tagline}</p>
          </div>

          <div className="flex-1 px-5 py-4 space-y-4">
            <p className="text-xs leading-relaxed" style={{ color: "rgba(148,185,230,0.6)" }}>{previewAvatar.description}</p>

            <div className="rounded-xl p-3.5 space-y-3" style={{ background: "rgba(56,189,248,0.03)", border: "1px solid rgba(56,189,248,0.09)" }}>
              <div>
                <p className="text-[8px] tracking-widest uppercase mb-1.5" style={{ color: "rgba(148,185,230,0.35)" }}>BEST FOR</p>
                <p className="text-[11px] font-medium" style={{ color: isPreviewLocked ? "rgba(148,185,230,0.5)" : previewAvatar.accent }}>{previewAvatar.bestFor}</p>
              </div>
              <div style={{ borderTop: "1px solid rgba(56,189,248,0.06)", paddingTop: 10 }}>
                <p className="text-[8px] tracking-widest uppercase mb-1.5" style={{ color: "rgba(148,185,230,0.35)" }}>USE CASE</p>
                <p className="text-[11px] leading-relaxed" style={{ color: "rgba(148,185,230,0.6)" }}>{previewAvatar.useCase}</p>
              </div>
            </div>

            {!isPreviewLocked && (
              <div className="rounded-xl p-3.5" style={{ background: "rgba(56,189,248,0.04)", border: "1px solid rgba(56,189,248,0.1)" }}>
                <p className="text-[8px] tracking-widest uppercase mb-3" style={{ color: "rgba(148,185,230,0.35)" }}>GREETING PREVIEW</p>
                <div className="flex items-start gap-2">
                  <div className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center mt-0.5" style={{ background: `${previewAvatar.accent}20`, border: `1px solid ${previewAvatar.accent}35` }}>
                    <Sparkles className="w-2.5 h-2.5" style={{ color: previewAvatar.accent }} />
                  </div>
                  <div className="rounded-xl rounded-tl-sm p-2.5 flex-1" style={{ background: `${previewAvatar.accent}0C`, border: `1px solid ${previewAvatar.accent}15` }}>
                    <p className="text-[11px] leading-relaxed whitespace-pre-line" style={{ color: "#D8EAFF" }}>
                      {previewAvatar.greeting("Chef")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {isPreviewLocked && (
              <div className="rounded-xl p-4 text-center" style={{ background: "rgba(245,158,11,0.05)", border: "1px solid rgba(245,158,11,0.15)" }}>
                <Lock className="w-5 h-5 mx-auto mb-2" style={{ color: "#F59E0B" }} />
                <p className="text-xs font-medium mb-1" style={{ color: "#F59E0B" }}>Legendary Avatar</p>
                <p className="text-[11px]" style={{ color: "rgba(148,185,230,0.5)" }}>This avatar unlocks as your restaurant grows and hits key milestones.</p>
              </div>
            )}
          </div>

          <div className="px-5 pb-6 pt-2 space-y-2.5 shrink-0" style={{ borderTop: "1px solid rgba(56,189,248,0.08)" }}>
            {!isPreviewLocked && (
              <button
                onClick={() => { if (onSelect) onSelect(previewId); }}
                className="w-full py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-all"
                style={{ background: "rgba(56,189,248,0.07)", border: `1px solid ${previewAvatar.accent}25`, color: previewAvatar.accent }}
              >
                <Zap className="w-3.5 h-3.5" /> Preview Avatar
              </button>
            )}

            <button
              onClick={isPreviewLocked ? undefined : handleSetDefault}
              disabled={saving || activeAvatarId === previewId || isPreviewLocked}
              className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              style={{
                background: isPreviewLocked ? "rgba(245,158,11,0.08)" : saved ? "#4ADE80" : activeAvatarId === previewId ? "rgba(56,189,248,0.06)" : previewAvatar.accent,
                color: isPreviewLocked ? "#F59E0B" : activeAvatarId === previewId ? previewAvatar.accent : "#050B1E",
                border: (isPreviewLocked || activeAvatarId === previewId) ? `1px solid ${isPreviewLocked ? "rgba(245,158,11,0.2)" : `${previewAvatar.accent}30`}` : "none",
                boxShadow: (!isPreviewLocked && activeAvatarId !== previewId && !saved) ? `0 0 20px ${previewAvatar.glow}` : "none",
                cursor: isPreviewLocked ? "not-allowed" : "pointer",
              }}
            >
              {isPreviewLocked ? (
                <><Lock className="w-4 h-4" /> Locked — Unlocks as you grow</>
              ) : saving ? (
                <><div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" /> Saving…</>
              ) : saved ? (
                <><Check className="w-4 h-4" /> Avatar Saved!</>
              ) : activeAvatarId === previewId ? (
                <><Check className="w-4 h-4" /> Currently Active</>
              ) : (
                <><Crown className="w-4 h-4" /> Set As Default</>
              )}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}