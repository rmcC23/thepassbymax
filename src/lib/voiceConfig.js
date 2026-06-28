/**
 * MAX VOICE CONFIGURATION
 * 5 curated voice profiles mapped to Web Speech API voice lookups.
 */

export const MAX_VOICES = [
  {
    id: "max_core",
    label: "Max Core",
    accent: "American",
    tone: "Warm, confident",
    isDefault: true,
    // Ordered preference list for voice matching
    preferences: ["Samantha", "Alex", "Google US English", "en-US"],
    rate: 0.95,
    pitch: 0.85,
  },
  {
    id: "max_executive",
    label: "Max Executive",
    accent: "American",
    tone: "Professional executive",
    isDefault: false,
    preferences: ["Alex", "Google US English Male", "en-US"],
    rate: 0.88,
    pitch: 0.75,
  },
  {
    id: "max_friendly",
    label: "Max Friendly",
    accent: "American",
    tone: "Energetic and conversational",
    isDefault: false,
    preferences: ["Samantha", "Karen", "Google US English", "en-US"],
    rate: 1.05,
    pitch: 1.05,
  },
  {
    id: "max_concierge",
    label: "Max Concierge",
    accent: "British English",
    tone: "Luxury hospitality",
    isDefault: false,
    preferences: ["Daniel", "Google UK English Male", "Oliver", "en-GB"],
    rate: 0.9,
    pitch: 0.8,
  },
  {
    id: "max_modern",
    label: "Max Modern",
    accent: "American",
    tone: "Young, tech-focused",
    isDefault: false,
    preferences: ["Siri", "Google US English", "Samantha", "en-US"],
    rate: 1.0,
    pitch: 1.1,
  },
];

export function getVoiceConfig(id) {
  return MAX_VOICES.find(v => v.id === id) || MAX_VOICES[0];
}

/**
 * Resolve a MAX voice ID to an actual SpeechSynthesisVoice object.
 * Returns null if nothing matched (browser will use default).
 */
export function resolveVoice(voiceId) {
  if (!window.speechSynthesis) return null;
  const allVoices = window.speechSynthesis.getVoices();
  const config = getVoiceConfig(voiceId);

  for (const pref of config.preferences) {
    // Name match
    const byName = allVoices.find(v => v.name.toLowerCase().includes(pref.toLowerCase()));
    if (byName) return byName;
    // Language match
    const byLang = allVoices.find(v => v.lang === pref || v.lang.startsWith(pref));
    if (byLang) return byLang;
  }

  // Fallback: any English voice
  return allVoices.find(v => v.lang.startsWith("en")) || null;
}