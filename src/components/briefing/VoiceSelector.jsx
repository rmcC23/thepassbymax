/**
 * VoiceSelector
 * Dropdown for the 5 MAX voice profiles.
 * Reads/saves user.voicePreference via base44.auth.updateMe.
 */
import { MAX_VOICES } from "@/lib/voiceConfig";

export default function VoiceSelector({ selectedVoiceId, onChange }) {
  return (
    <select
      value={selectedVoiceId || "max_core"}
      onChange={e => onChange(e.target.value)}
      className="text-[10px] rounded-lg px-2 py-1 outline-none cursor-pointer"
      style={{
        background: "rgba(56,189,248,0.08)",
        border: "1px solid rgba(56,189,248,0.18)",
        color: "rgba(148,185,230,0.65)",
        fontFamily: "Inter",
        maxWidth: 150,
      }}
    >
      {MAX_VOICES.map(v => (
        <option key={v.id} value={v.id}>{v.label}</option>
      ))}
    </select>
  );
}