import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { ARCADE_AVATARS } from "@/lib/arcadeData";
import { Lock, CheckCircle, Zap, ChevronRight } from "lucide-react";

// Visual renderer for an arcade avatar skin
function AvatarSkinVisual({ avatar, size = 72 }) {
  const emojiSize = size * 0.45;
  return (
    <div
      className="rounded-2xl flex items-center justify-center relative overflow-hidden"
      style={{
        width: size,
        height: size,
        background: avatar.gradient,
        boxShadow: `0 0 ${size * 0.4}px ${avatar.glow}`,
        border: `1.5px solid ${avatar.color}40`,
        flexShrink: 0,
      }}
    >
      {/* Glow ring */}
      <div
        className="absolute inset-0 rounded-2xl"
        style={{
          background: `radial-gradient(circle at 50% 30%, ${avatar.color}25, transparent 70%)`,
        }}
      />
      <span style={{ fontSize: emojiSize, lineHeight: 1, position: "relative", zIndex: 1 }}>
        {avatar.emoji}
      </span>
    </div>
  );
}

export default function ArcadeAvatarUnlock({ compact = false }) {
  const [user, setUser] = useState(null);
  const [activeId, setActiveId] = useState(() => localStorage.getItem("maxAvatarId") || "neo");
  const [switching, setSwitching] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile } = useQuery({
    queryKey: ["arcade-profile-avatars", user?.id],
    queryFn: () => base44.entities.ArcadeProfile.filter({ user_id: user.id }).then(r => r[0] || null),
    enabled: !!user?.id,
    staleTime: 60 * 1000,
  });

  async function handleSelect(avatar) {
    if (!isUnlocked(avatar)) return;
    setSwitching(avatar.id);
    localStorage.setItem("maxAvatarId", avatar.id);
    setActiveId(avatar.id);
    // Persist to profile if arcade_active_avatar field available
    if (profile?.id) {
      await base44.entities.ArcadeProfile.update(profile.id, { active_title: avatar.name }).catch(() => {});
    }
    setSwitching(null);
  }

  function isUnlocked(avatar) {
    return avatar.unlockCondition(profile);
  }

  if (compact) {
    // Compact horizontal scroll strip used on EmployeeHome / Command Center
    return (
      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: "rgba(0,229,255,0.5)" }}>
          Arcade Skins
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {ARCADE_AVATARS.map((avatar) => {
            const unlocked = isUnlocked(avatar);
            const isActive = activeId === avatar.id;
            return (
              <button
                key={avatar.id}
                onClick={() => handleSelect(avatar)}
                disabled={!unlocked || switching === avatar.id}
                className="flex flex-col items-center gap-1 shrink-0"
                style={{ opacity: unlocked ? 1 : 0.45 }}
              >
                <div className="relative">
                  <AvatarSkinVisual avatar={avatar} size={48} />
                  {!unlocked && (
                    <div className="absolute inset-0 rounded-2xl flex items-center justify-center"
                      style={{ background: "rgba(0,0,0,0.55)" }}>
                      <Lock className="w-3.5 h-3.5" style={{ color: "rgba(148,185,230,0.6)" }} />
                    </div>
                  )}
                  {isActive && (
                    <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center"
                      style={{ background: "#4ADE80" }}>
                      <CheckCircle className="w-2.5 h-2.5" style={{ color: "#000" }} />
                    </div>
                  )}
                </div>
                <span className="text-[9px]" style={{ color: isActive ? avatar.color : "rgba(148,185,230,0.5)" }}>
                  {avatar.name.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Full grid view (used in MaxArcade page)
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "rgba(0,229,255,0.6)" }}>
          Max Skins — Earn & Equip
        </p>
        <span className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>
          {ARCADE_AVATARS.filter(a => isUnlocked(a)).length} / {ARCADE_AVATARS.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {ARCADE_AVATARS.map((avatar) => {
          const unlocked = isUnlocked(avatar);
          const isActive = activeId === avatar.id;
          const isSwitching = switching === avatar.id;

          return (
            <button
              key={avatar.id}
              onClick={() => handleSelect(avatar)}
              disabled={!unlocked || isSwitching}
              className="text-left rounded-2xl overflow-hidden transition-all hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed"
              style={{
                background: isActive
                  ? `${avatar.color}12`
                  : "rgba(255,255,255,0.03)",
                border: isActive
                  ? `1.5px solid ${avatar.color}60`
                  : "1px solid rgba(56,189,248,0.08)",
                boxShadow: isActive ? `0 0 20px ${avatar.glow}` : "none",
                opacity: unlocked ? 1 : 0.6,
              }}
            >
              <div className="p-3 flex gap-3 items-center">
                {/* Avatar visual */}
                <div className="relative shrink-0">
                  <AvatarSkinVisual avatar={avatar} size={56} />
                  {!unlocked && (
                    <div className="absolute inset-0 rounded-2xl flex items-center justify-center"
                      style={{ background: "rgba(0,0,0,0.6)" }}>
                      <Lock className="w-4 h-4" style={{ color: "rgba(148,185,230,0.5)" }} />
                    </div>
                  )}
                  {isActive && unlocked && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center"
                      style={{ background: "#4ADE80", boxShadow: "0 0 8px rgba(74,222,128,0.6)" }}>
                      <CheckCircle className="w-3 h-3" style={{ color: "#000" }} />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <p className="text-xs font-bold truncate" style={{ color: unlocked ? "#E2F0FF" : "rgba(148,185,230,0.5)" }}>
                      {avatar.name}
                    </p>
                    {avatar.badgeLabel && (
                      <span className="text-[8px] px-1.5 py-0.5 rounded-full font-bold shrink-0"
                        style={{ background: `${avatar.badgeColor}18`, color: avatar.badgeColor, border: `1px solid ${avatar.badgeColor}30` }}>
                        {avatar.badgeLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-[9px] leading-tight" style={{ color: unlocked ? avatar.color : "rgba(148,185,230,0.3)" }}>
                    {avatar.tagline}
                  </p>
                  <p className="text-[9px] mt-1 leading-tight" style={{ color: "rgba(148,185,230,0.35)" }}>
                    {unlocked ? (isActive ? "✓ Active" : "Tap to equip") : `🔒 ${avatar.unlockRequirement}`}
                  </p>
                </div>
              </div>

              {/* Progress bar if locked and has XP requirement */}
              {!unlocked && avatar.unlockXP > 0 && profile && (
                <div className="px-3 pb-3">
                  <div className="flex justify-between text-[9px] mb-1" style={{ color: "rgba(148,185,230,0.3)" }}>
                    <span className="flex items-center gap-1">
                      <Zap className="w-2.5 h-2.5" style={{ color: "#FACC15" }} />
                      {(profile.xp || 0).toLocaleString()} / {avatar.unlockXP.toLocaleString()} XP
                    </span>
                    <span>{Math.min(100, Math.round(((profile.xp || 0) / avatar.unlockXP) * 100))}%</span>
                  </div>
                  <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, ((profile.xp || 0) / avatar.unlockXP) * 100)}%`,
                        background: avatar.color,
                      }}
                    />
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}