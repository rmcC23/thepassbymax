/**
 * MaxSettingsModal
 * Avatar + Voice settings with ElevenLabs preview.
 */
import { useState, useEffect } from "react";
import { X, Volume2, VolumeX, Check, Loader2, Zap } from "lucide-react";
import { AVATAR_PACKS, getAvatarById } from "@/lib/avatarRegistry";
import { ELEVENLABS_VOICES, EMOTION_MODES, speakWithMax, stopMax } from "@/lib/maxVoiceEngine";
import { base44 } from "@/api/base44Client";

const SAMPLE_TEXTS = {
  el_adam:      "Hey, I'm Max — your restaurant's AI operating system. Here's what I've got for you today: labor's tracking right on target, and Friday's looking strong.",
  el_josh:      "Good morning. I'm Max Executive. Your cost report shows food at 29% — within target. I've flagged three invoices that need your attention.",
  el_rachel:    "Hi there. I'm Max Concierge. We're fully booked tonight — here's what I'd suggest to keep service running smoothly.",
  el_drew:      "What's up! I'm Max Modern, and your Friday forecast is up 11% — let's make sure we're staffed for it.",
  el_clyde:     "Heads up — labor's over target by two points. Here's what we're doing about it right now.",
};

export default function MaxSettingsModal({ avatarId, voiceId, emotion: initialEmotion, onSave, onClose }) {
  const [selectedAvatar, setSelectedAvatar] = useState(avatarId || "enterprise");
  const [selectedVoice, setSelectedVoice]   = useState(voiceId || "el_adam");
  const [selectedEmotion, setSelectedEmotion] = useState(initialEmotion || "friendly");
  const [playing, setPlaying]               = useState(null);
  const [saving, setSaving]                 = useState(false);

  // Stop speech when modal closes
  useEffect(() => () => stopMax(), []);

  const handlePreview = async (vid, e) => {
    e.stopPropagation();
    if (playing === vid) {
      stopMax();
      setPlaying(null);
      return;
    }
    stopMax();
    setPlaying(vid);
    const text = SAMPLE_TEXTS[vid] || SAMPLE_TEXTS.el_adam;
    await speakWithMax(text, {
      voiceId: vid,
      emotion: selectedEmotion,
      onEnd:   () => setPlaying(null),
      onError: () => setPlaying(null),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    await base44.auth.updateMe({
      max_avatar: selectedAvatar,
      voicePreference: selectedVoice,
      voiceEmotion: selectedEmotion,
    }).catch(() => {});
    setSaving(false);
    onSave(selectedAvatar, selectedVoice, selectedEmotion);
    onClose();
  };

  const allAvatars = AVATAR_PACKS.flatMap(p => p.avatars).filter(a => !a.isLocked);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col"
        style={{ background: "#070F1F", border: "1px solid rgba(0,229,255,0.2)", boxShadow: "0 0 60px rgba(0,229,255,0.1)", maxHeight: "90vh" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(56,189,248,0.1)" }}>
          <div>
            <h2 className="text-base font-bold" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>MAX Settings</h2>
            <p className="text-[11px]" style={{ color: "rgba(148,185,230,0.45)", fontFamily: "Inter" }}>Avatar, voice & emotion</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-70"
            style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.15)", color: "rgba(148,185,230,0.6)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">

          {/* ── VOICE SELECTION ── */}
          <section>
            <p className="text-[9px] tracking-[0.3em] uppercase font-semibold mb-3"
              style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>VOICE CHARACTER</p>
            <div className="space-y-2">
              {ELEVENLABS_VOICES.map(v => {
                const isSelected = selectedVoice === v.id;
                const isPlaying  = playing === v.id;
                return (
                  <div key={v.id} onClick={() => setSelectedVoice(v.id)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all"
                    style={{
                      background: isSelected ? "rgba(0,229,255,0.07)" : "rgba(56,189,248,0.03)",
                      border: `1px solid ${isSelected ? "rgba(0,229,255,0.35)" : "rgba(56,189,248,0.1)"}`,
                    }}>
                    <div className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center"
                      style={{ border: `2px solid ${isSelected ? "#00E5FF" : "rgba(56,189,248,0.3)"}`, background: isSelected ? "#00E5FF" : "transparent" }}>
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#050B1E" }} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold" style={{ color: isSelected ? "#E2F0FF" : "rgba(148,185,230,0.7)", fontFamily: "Inter" }}>{v.label}</p>
                      <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>{v.tone} · {v.accent}</p>
                    </div>
                    <button
                      onClick={e => handlePreview(v.id, e)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:scale-105"
                      style={{ background: isPlaying ? "rgba(0,229,255,0.2)" : "rgba(56,189,248,0.1)", border: `1px solid ${isPlaying ? "#00E5FF" : "rgba(56,189,248,0.2)"}`, color: isPlaying ? "#00E5FF" : "rgba(148,185,230,0.6)" }}>
                      {isPlaying ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] mt-2 flex items-center gap-1" style={{ color: "rgba(148,185,230,0.3)", fontFamily: "Inter" }}>
              <Zap className="w-3 h-3 inline" style={{ color: "#00E5FF" }} />
              Powered by ElevenLabs — click <Volume2 className="w-3 h-3 inline mx-0.5" /> to hear a preview.
            </p>
          </section>

          {/* ── EMOTION MODE ── */}
          <section>
            <p className="text-[9px] tracking-[0.3em] uppercase font-semibold mb-3"
              style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>VOICE EMOTION</p>
            <div className="grid grid-cols-3 gap-2">
              {EMOTION_MODES.map(em => {
                const isSelected = selectedEmotion === em.id;
                return (
                  <button key={em.id} onClick={() => setSelectedEmotion(em.id)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition-all"
                    style={{
                      background: isSelected ? "rgba(0,229,255,0.09)" : "rgba(56,189,248,0.03)",
                      border: `1px solid ${isSelected ? "rgba(0,229,255,0.4)" : "rgba(56,189,248,0.1)"}`,
                    }}>
                    <span className="text-base">{em.emoji}</span>
                    <span className="text-xs font-medium" style={{ color: isSelected ? "#E2F0FF" : "rgba(148,185,230,0.6)", fontFamily: "Inter" }}>{em.label}</span>
                    {isSelected && <Check className="w-3 h-3 ml-auto" style={{ color: "#00E5FF" }} />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* ── AVATAR SELECTION ── */}
          <section>
            <p className="text-[9px] tracking-[0.3em] uppercase font-semibold mb-3"
              style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>AVATAR</p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {allAvatars.map(av => {
                const isActive = selectedAvatar === av.id;
                return (
                  <div key={av.id} onClick={() => setSelectedAvatar(av.id)}
                    className="relative rounded-xl overflow-hidden cursor-pointer transition-all hover:scale-105"
                    style={{ border: `2px solid ${isActive ? av.accent : "rgba(56,189,248,0.1)"}`, boxShadow: isActive ? `0 0 12px ${av.glow}` : "none" }}>
                    <img src={av.image} alt={av.name} className="w-full aspect-square object-cover" style={{ filter: "brightness(0.85)" }} />
                    {isActive && (
                      <div className="absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center"
                        style={{ background: av.accent }}>
                        <Check className="w-2.5 h-2.5" style={{ color: "#050B1E" }} />
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 px-1 pb-1 pt-3"
                      style={{ background: "linear-gradient(to bottom, transparent, rgba(4,12,28,0.95))" }}>
                      <p className="text-[8px] font-semibold text-center truncate" style={{ color: isActive ? av.accent : "rgba(148,185,230,0.7)", fontFamily: "Inter" }}>{av.name}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 flex items-center justify-end gap-3 shrink-0"
          style={{ borderTop: "1px solid rgba(56,189,248,0.1)" }}>
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm transition-opacity hover:opacity-70"
            style={{ background: "rgba(56,189,248,0.06)", border: "1px solid rgba(56,189,248,0.15)", color: "rgba(148,185,230,0.6)", fontFamily: "Inter" }}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
            style={{ background: "#00E5FF", color: "#050B1E", fontFamily: "Inter" }}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}