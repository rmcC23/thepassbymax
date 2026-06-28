import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Check, Mic, Play, Square } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { ALL_AVATARS } from "@/lib/avatarRegistry";
import HydroModeAvatar from "@/components/avatars/HydroModeAvatar";
import { MAX_VOICES } from "@/lib/voiceConfig";
import { speakBriefing, stopSpeaking } from "@/components/briefing/SpeechEngine";

// ── Avatar Grid ───────────────────────────────────────────────────
function AvatarGrid({ avatars, selected, onSelect }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
      {avatars.map(av => {
        const isSelected = selected === av.id;
        return (
          <button
            key={av.id}
            onClick={() => onSelect(av.id)}
            className="relative flex flex-col items-center gap-2 p-4 rounded-2xl text-center transition-all"
            style={{
              background: isSelected ? `${av.accent}18` : "rgba(56,189,248,0.04)",
              border: `1px solid ${isSelected ? av.accent : "rgba(56,189,248,0.12)"}`,
              boxShadow: isSelected ? `0 0 20px ${av.accent}30` : "none",
            }}
          >
            {isSelected && (
              <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center"
                style={{ background: av.accent }}>
                <Check className="w-3 h-3 text-black" />
              </div>
            )}
            {av._useCustomVisual
              ? <div className="w-16 h-16 flex items-center justify-center overflow-visible" style={{ border: `2px solid ${av.accent}50`, borderRadius: "50%", boxShadow: `0 0 14px ${av.glow}` }}>
                  <HydroModeAvatar size={48} animationState="idle" quality="medium" />
                </div>
              : <img src={av.image} alt={av.name}
                  className="w-16 h-16 rounded-full object-cover"
                  style={{ border: `2px solid ${av.accent}50`, boxShadow: `0 0 14px ${av.glow}` }} />
            }
            <div>
              <p className="text-sm font-semibold text-white">{av.name}</p>
              <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.5)" }}>{av.tagline}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ── Voice Grid ────────────────────────────────────────────────────
function VoiceGrid({ voices, selected, onSelect }) {
  const [previewing, setPreviewing] = useState(null);

  const handlePreview = (voiceId) => {
    if (previewing === voiceId) {
      stopSpeaking();
      setPreviewing(null);
      return;
    }
    setPreviewing(voiceId);
    speakBriefing(
      "Good morning. Welcome back to Max OS. Your command center is ready.",
      voiceId,
      { onEnd: () => setPreviewing(null), onError: () => setPreviewing(null) }
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
      {voices.map(v => {
        const isSelected = selected === v.id;
        const isPlaying  = previewing === v.id;
        return (
          <div
            key={v.id}
            onClick={() => onSelect(v.id)}
            className="flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all"
            style={{
              background: isSelected ? "rgba(0,229,255,0.08)" : "rgba(56,189,248,0.04)",
              border: `1px solid ${isSelected ? "rgba(0,229,255,0.45)" : "rgba(56,189,248,0.12)"}`,
            }}
          >
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: isSelected ? "rgba(0,229,255,0.15)" : "rgba(56,189,248,0.08)" }}>
              <Mic className="w-4 h-4" style={{ color: isSelected ? "#00E5FF" : "rgba(148,185,230,0.5)" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">{v.label}</p>
              <p className="text-[11px]" style={{ color: "rgba(148,185,230,0.5)" }}>
                {v.accent} · {v.tone}
              </p>
            </div>
            {isSelected && <Check className="w-4 h-4 shrink-0" style={{ color: "#00E5FF" }} />}
            <button
              onClick={e => { e.stopPropagation(); handlePreview(v.id); }}
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all"
              style={{ background: isPlaying ? "rgba(0,229,255,0.2)" : "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.2)" }}
            >
              {isPlaying
                ? <Square className="w-3 h-3" style={{ color: "#00E5FF" }} />
                : <Play className="w-3 h-3" style={{ color: "rgba(148,185,230,0.6)" }} />
              }
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────
export default function MaxAvatarSelect() {
  const navigate = useNavigate();
  const [selectedAvatar, setSelectedAvatar] = useState("enterprise");
  const [selectedVoice, setSelectedVoice]   = useState("max_core");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Read from localStorage immediately for instant UI
    const localAvatar = localStorage.getItem("maxAvatar");
    const localVoice  = localStorage.getItem("maxVoice");
    if (localAvatar) setSelectedAvatar(localAvatar);
    if (localVoice)  setSelectedVoice(localVoice);
    // Then sync from user record (takes precedence)
    base44.auth.me().then(u => {
      if (u?.max_avatar) setSelectedAvatar(u.max_avatar);
      if (u?.voicePreference) setSelectedVoice(u.voicePreference);
    }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    localStorage.setItem("maxAvatar", selectedAvatar);
    localStorage.setItem("maxVoice", selectedVoice);
    await base44.auth.updateMe({ max_avatar: selectedAvatar, voicePreference: selectedVoice }).catch(() => {});
    setSaving(false);
    navigate(-1);
  };

  const avatarOptions = ALL_AVATARS.filter(a => !a.isLocked);

  return (
    <div className="min-h-screen p-5 md:p-8" style={{ background: "#040D1C" }}>
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#4ADE80", boxShadow: "0 0 6px #4ADE80" }} />
            <span className="text-[9px] tracking-[0.4em] uppercase font-semibold" style={{ color: "#4ADE80", fontFamily: "Inter" }}>MAX CONFIGURATION</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Personalize Max</h1>
          <p className="text-sm mt-1" style={{ color: "rgba(148,185,230,0.5)" }}>Choose your avatar and voice profile.</p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="avatars">
          <TabsList className="w-full mb-2">
            <TabsTrigger value="avatars" className="flex-1">Avatars</TabsTrigger>
            <TabsTrigger value="voices" className="flex-1">Voices</TabsTrigger>
          </TabsList>

          <TabsContent value="avatars">
            <AvatarGrid
              avatars={avatarOptions}
              selected={selectedAvatar}
              onSelect={setSelectedAvatar}
            />
          </TabsContent>

          <TabsContent value="voices">
            <VoiceGrid
              voices={MAX_VOICES}
              selected={selectedVoice}
              onSelect={setSelectedVoice}
            />
          </TabsContent>
        </Tabs>

        {/* Save */}
        <div className="flex gap-3 mt-6">
          <Button variant="outline" className="flex-1" onClick={() => navigate(-1)}>Cancel</Button>
          <Button className="flex-1" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save & Apply"}
          </Button>
        </div>
      </div>
    </div>
  );
}