import { useState, useEffect } from "react";
import { Check, X, Star, Crown, Lock, Zap, Gamepad2 } from "lucide-react";
import { AVATAR_PACKS } from "@/lib/avatarRegistry";
import { ARCADE_AVATARS } from "@/lib/arcadeData";
import { base44 } from "@/api/base44Client";

function ArcadeSkinVisual({ avatar, size = 40 }) {
  return (
    <div
      className="rounded-full flex items-center justify-center relative overflow-hidden"
      style={{
        width: size, height: size,
        background: avatar.gradient,
        boxShadow: `0 0 ${size * 0.35}px ${avatar.glow}`,
        border: `1.5px solid ${avatar.color}50`,
        flexShrink: 0,
      }}
    >
      <div className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle at 50% 30%, ${avatar.color}25, transparent 70%)` }} />
      <span style={{ fontSize: size * 0.42, lineHeight: 1, position: "relative", zIndex: 1 }}>{avatar.emoji}</span>
    </div>
  );
}

export default function AvatarPicker({ avatarId, onSelect, onClose, saving }) {
  const [tab, setTab] = useState("max"); // "max" | "arcade"
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    base44.auth.me().then(u => {
      if (!u) return;
      base44.entities.ArcadeProfile.filter({ user_id: u.id }).then(r => setProfile(r[0] || null));
    }).catch(() => {});
  }, []);

  function isArcadeUnlocked(avatar) {
    return avatar.unlockCondition(profile);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(5,11,30,0.85)", backdropFilter: "blur(12px)" }}>
      <div className="w-full max-w-md rounded-2xl overflow-hidden" style={{ background: "rgba(8,21,47,0.98)", border: "1px solid rgba(0,229,255,0.2)", boxShadow: "0 0 60px rgba(0,229,255,0.1)", maxHeight: "82vh", display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 shrink-0" style={{ borderBottom: "1px solid rgba(56,189,248,0.1)" }}>
          <div>
            <p className="text-[9px] tracking-[0.35em] uppercase mb-0.5" style={{ color: "#00E5FF", fontFamily: "Inter" }}>MAX OS · AVATAR</p>
            <p className="text-sm font-medium" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>Choose Your Max</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)", color: "rgba(148,185,230,0.5)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 p-3 shrink-0" style={{ borderBottom: "1px solid rgba(56,189,248,0.08)" }}>
          {[
            { id: "max", label: "Max Avatars" },
            { id: "arcade", label: "Arcade Skins", icon: Gamepad2 },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: tab === t.id ? "rgba(0,229,255,0.12)" : "transparent",
                color: tab === t.id ? "#00E5FF" : "rgba(148,185,230,0.4)",
                border: tab === t.id ? "1px solid rgba(0,229,255,0.25)" : "1px solid transparent",
              }}
            >
              {t.icon && <t.icon className="w-3 h-3" />}
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto p-4 space-y-5">

          {tab === "max" && AVATAR_PACKS.map(pack => (
            <div key={pack.id}>
              <div className="flex items-center gap-2 mb-2.5">
                <p className="text-[9px] tracking-widest uppercase font-semibold" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>{pack.label}</p>
                {pack.isPremiumPack && (
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full" style={{ background: "rgba(167,139,250,0.12)", border: "1px solid rgba(167,139,250,0.3)" }}>
                    <Star className="w-2 h-2" style={{ color: "#A78BFA" }} />
                    <span className="text-[7px] font-bold uppercase" style={{ color: "#A78BFA" }}>PREMIUM</span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {pack.avatars.map(av => {
                  const isActive = avatarId === av.id;
                  return (
                    <button key={av.id} onClick={() => onSelect(av.id)}
                      className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
                      style={{
                        background: isActive ? `${av.accent}15` : "rgba(56,189,248,0.04)",
                        border: `1px solid ${isActive ? av.accent : "rgba(56,189,248,0.1)"}`,
                        boxShadow: isActive ? `0 0 15px ${av.glow}` : "none",
                      }}>
                      <div className="w-10 h-10 rounded-full overflow-hidden relative shrink-0" style={{ border: `1.5px solid ${av.accent}50` }}>
                        {av.image
                          ? <img src={av.image} alt={av.name} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center" style={{ background: "radial-gradient(circle, #0D1F3C 0%, #050B1E 100%)" }}>
                              <span className="text-lg" style={{ color: av.accent }}>{av.emoji || "◈"}</span>
                            </div>}
                        {av.isDefault && <Crown className="absolute -top-1 -right-1 w-3 h-3" style={{ color: "#00E5FF" }} />}
                        {av.isPremium && !av.isDefault && <Star className="absolute -top-1 -right-1 w-3 h-3" style={{ color: av.accent }} />}
                      </div>
                      <span className="text-[9px] text-center leading-tight font-medium" style={{ color: isActive ? av.accent : "rgba(148,185,230,0.6)" }}>
                        {av.name.replace(" Max", "")}
                      </span>
                      {isActive && <Check className="w-3 h-3" style={{ color: av.accent }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {tab === "arcade" && (
            <div>
              <p className="text-[10px] mb-3" style={{ color: "rgba(148,185,230,0.4)" }}>
                Play daily challenges to unlock new skins. Tap any unlocked skin to equip it.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {ARCADE_AVATARS.map(av => {
                  const unlocked = isArcadeUnlocked(av);
                  const isActive = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      onClick={() => unlocked && onSelect(av.id)}
                      disabled={!unlocked}
                      className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
                      style={{
                        background: isActive ? `${av.color}18` : "rgba(56,189,248,0.04)",
                        border: `1px solid ${isActive ? av.color : "rgba(56,189,248,0.1)"}`,
                        boxShadow: isActive ? `0 0 15px ${av.glow}` : "none",
                        opacity: unlocked ? 1 : 0.55,
                      }}
                    >
                      <div className="relative">
                        <ArcadeSkinVisual avatar={av} size={40} />
                        {!unlocked && (
                          <div className="absolute inset-0 rounded-full flex items-center justify-center" style={{ background: "rgba(0,0,0,0.55)" }}>
                            <Lock className="w-3 h-3" style={{ color: "rgba(148,185,230,0.5)" }} />
                          </div>
                        )}
                        {isActive && unlocked && (
                          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center" style={{ background: "#4ADE80" }}>
                            <Check className="w-2.5 h-2.5" style={{ color: "#000" }} />
                          </div>
                        )}
                      </div>
                      <span className="text-[9px] text-center leading-tight font-medium" style={{ color: isActive ? av.color : unlocked ? "rgba(148,185,230,0.7)" : "rgba(148,185,230,0.35)" }}>
                        {av.name.split(" ")[0]}
                      </span>
                      {!unlocked && (
                        <span className="text-[7px] text-center leading-tight flex items-center gap-0.5" style={{ color: "rgba(148,185,230,0.3)" }}>
                          <Lock className="w-2 h-2" /> {av.unlockRequirement}
                        </span>
                      )}
                      {isActive && <Check className="w-3 h-3" style={{ color: av.color }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {saving && (
          <p className="text-center text-[10px] py-3 animate-pulse shrink-0" style={{ color: "#00E5FF", borderTop: "1px solid rgba(56,189,248,0.1)" }}>Saving avatar…</p>
        )}
      </div>
    </div>
  );
}