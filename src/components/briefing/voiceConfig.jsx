/**
 * MAX VOICE PROFILES
 * Five curated voice personas for the daily briefing.
 * Each maps to a preferred Web Speech API voice by name/lang hints.
 */

export const MAX_VOICES = [
  {
    id: "max_core",
    label: "Max Core",
    accent: "American",
    tone: "Warm, confident",
    isDefault: true,
    // Web Speech API matching hints (tried in order)
    nameHints: ["Samantha", "Google US English", "Alex", "Karen"],
    lang: "en-US",
    rate: 0.95,
    pitch: 0.95,
    volume: 1.0,
  },
  {
    id: "max_executive",
    label: "Max Executive",
    accent: "American",
    tone: "Professional executive",
    isDefault: false,
    nameHints: ["Daniel", "Google US English Male", "Tom"],
    lang: "en-US",
    rate: 0.88,
    pitch: 0.80,
    volume: 1.0,
  },
  {
    id: "max_friendly",
    label: "Max Friendly",
    accent: "American",
    tone: "Energetic & conversational",
    isDefault: false,
    nameHints: ["Zoe", "Google US English", "Allison", "Ava"],
    lang: "en-US",
    rate: 1.05,
    pitch: 1.05,
    volume: 1.0,
  },
  {
    id: "max_concierge",
    label: "Max Concierge",
    accent: "British",
    tone: "Luxury hospitality",
    isDefault: false,
    nameHints: ["Daniel", "Google UK English Male", "Arthur", "Oliver"],
    lang: "en-GB",
    rate: 0.90,
    pitch: 0.85,
    volume: 1.0,
  },
  {
    id: "max_modern",
    label: "Max Modern",
    accent: "American",
    tone: "Young, tech-focused",
    isDefault: false,
    nameHints: ["Nicky", "Google US English", "Junior", "Reed"],
    lang: "en-US",
    rate: 1.08,
    pitch: 1.1,
    volume: 1.0,
  },
];

export const DEFAULT_VOICE_ID = "max_core";

export function getVoiceProfile(id) {
  return MAX_VOICES.find(v => v.id === id) || MAX_VOICES.find(v => v.isDefault);
}