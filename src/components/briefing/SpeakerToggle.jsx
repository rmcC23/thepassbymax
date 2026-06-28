/**
 * SpeakerToggle — Mute/unmute button for briefing TTS.
 */
import { Volume2, VolumeX } from "lucide-react";

export default function SpeakerToggle({ muted, onToggle, accent = "rgba(148,185,230,0.5)" }) {
  return (
    <button
      onClick={onToggle}
      title={muted ? "Unmute audio" : "Mute audio"}
      className="w-7 h-7 rounded-full flex items-center justify-center transition-all hover:opacity-80"
      style={{
        background: muted ? "rgba(255,77,122,0.1)" : "rgba(56,189,248,0.08)",
        border: `1px solid ${muted ? "rgba(255,77,122,0.25)" : "rgba(56,189,248,0.15)"}`,
        color: muted ? "#FF4D7A" : accent,
      }}
    >
      {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
    </button>
  );
}