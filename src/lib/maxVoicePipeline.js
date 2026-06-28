/**
 * Max Voice Pipeline — Core Engine v2
 * Full 12-module architecture:
 *   Speech Recognition → Intent Context → LLM → Sentence Streaming → TTS Queue
 */

// ── Sentence splitter ─────────────────────────────────────────────
export function splitIntoSentences(text) {
  const raw = text.match(/[^.!?]+[.!?]+[\s]*/g) || [text];
  const chunks = [];
  let buf = "";
  for (const s of raw) {
    buf += s;
    if (buf.trim().split(" ").length >= 5) {
      chunks.push(buf.trim());
      buf = "";
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.filter(Boolean);
}

// ── Context store ──────────────────────────────────────────────────
const conversationHistory = [];

export function addToHistory(role, content) {
  conversationHistory.push({ role, content, ts: Date.now() });
  if (conversationHistory.length > 30) conversationHistory.shift();
}

export function getHistory() {
  return conversationHistory.slice(-12);
}

export function clearHistory() {
  conversationHistory.length = 0;
}

// ── Emotional modes ────────────────────────────────────────────────
export const EMOTIONAL_MODES = {
  friendly:     { rate: 1.05, pitch: 1.1,  volume: 1,    label: "Friendly",     emoji: "😊" },
  professional: { rate: 0.95, pitch: 0.95, volume: 1,    label: "Professional", emoji: "💼" },
  excited:      { rate: 1.15, pitch: 1.2,  volume: 1,    label: "Excited",      emoji: "🚀" },
  urgent:       { rate: 1.1,  pitch: 1.05, volume: 1,    label: "Urgent",       emoji: "⚡" },
  celebratory:  { rate: 1.1,  pitch: 1.15, volume: 1,    label: "Celebratory",  emoji: "🎉" },
  empathetic:   { rate: 0.9,  pitch: 0.9,  volume: 0.95, label: "Empathetic",   emoji: "🤝" },
};

// ── Auto-detect emotion from text ─────────────────────────────────
export function detectEmotion(text) {
  if (/great news|up \d+%|exceeded|record|congrats|well done|celebrate|outstanding/i.test(text)) return "celebratory";
  if (/issue|problem|alert|critical|urgent|immediately|emergency|warning|attention/i.test(text)) return "urgent";
  if (/sorry|understand|difficult|tough|hard time|challenging|concern/i.test(text)) return "empathetic";
  if (/\!{2,}|fantastic|amazing|exciting|love it|incredible|incredible/i.test(text)) return "excited";
  if (/good morning|good afternoon|good evening|hey|hi there|welcome/i.test(text)) return "friendly";
  return "professional";
}

// ── TTS streaming queue ────────────────────────────────────────────
let ttsQueue = [];
let isTTSActive = false;
let onStateChange = null;
let interruptRequested = false;
let currentAmplitude = 0;
let amplitudeListeners = [];

export function setStateChangeCallback(cb) { onStateChange = cb; }
export function addAmplitudeListener(fn) { amplitudeListeners.push(fn); return () => { amplitudeListeners = amplitudeListeners.filter(f => f !== fn); }; }

function setState(state) { onStateChange?.(state); }
function setAmplitude(v) { currentAmplitude = v; amplitudeListeners.forEach(fn => fn(v)); }
export function getCurrentAmplitude() { return currentAmplitude; }

function processQueue() {
  if (interruptRequested || ttsQueue.length === 0 || !window.speechSynthesis) {
    if (ttsQueue.length === 0 && !interruptRequested) { setAmplitude(0); setState("idle"); }
    return;
  }

  isTTSActive = true;
  const { text, emotion } = ttsQueue.shift();
  const mode = EMOTIONAL_MODES[emotion] || EMOTIONAL_MODES.professional;
  const utter = new SpeechSynthesisUtterance(text);

  utter.rate   = mode.rate;
  utter.pitch  = mode.pitch;
  utter.volume = mode.volume;

  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find(v =>
    /samantha|karen|daniel|moira|alex|victoria|google us english/i.test(v.name)
  ) || voices.find(v => v.lang?.startsWith("en") && !v.name.includes("Google")) || voices[0];
  if (preferred) utter.voice = preferred;

  // Simulate amplitude for waveform
  let ampInterval = null;
  utter.onstart = () => {
    setState("speaking");
    ampInterval = setInterval(() => {
      if (!interruptRequested) setAmplitude(0.3 + Math.random() * 0.7);
    }, 80);
  };
  utter.onend = () => {
    clearInterval(ampInterval);
    setAmplitude(0);
    isTTSActive = false;
    if (!interruptRequested) processQueue();
    else setState("idle");
  };
  utter.onerror = () => {
    clearInterval(ampInterval);
    setAmplitude(0);
    isTTSActive = false;
    if (!interruptRequested) processQueue();
  };

  window.speechSynthesis.speak(utter);
}

export function speakSentence(text, emotion = "professional") {
  if (!window.speechSynthesis || !text?.trim()) return;
  ttsQueue.push({ text, emotion });
  if (!isTTSActive) processQueue();
}

export function speakAll(text, emotionOverride = null) {
  const emotion = emotionOverride || detectEmotion(text);
  splitIntoSentences(text).forEach(s => speakSentence(s, emotion));
}

export function interrupt() {
  interruptRequested = true;
  ttsQueue = [];
  isTTSActive = false;
  setAmplitude(0);
  window.speechSynthesis?.cancel();
  setState("idle");
  setTimeout(() => { interruptRequested = false; }, 120);
}

export function stopAll() { interrupt(); }

// ── Intent classification ──────────────────────────────────────────
const INTENT_PATTERNS = {
  scheduling:   /schedul|shift|roster|availability|time.?off|swap/i,
  meetings:     /meeting|appointment|calendar|call|conference|video/i,
  sales:        /sales|revenue|covers|transactions|daily sales|weekly/i,
  inventory:    /inventory|stock|ingredient|order|supply|low stock|waste/i,
  labor:        /labor|labour|staff|employee|hours|overtime|payroll|clock/i,
  reporting:    /report|summary|dashboard|analytics|performance|profit|loss|cost/i,
  marketing:    /market|social|promo|campaign|post|content|website/i,
  operations:   /operation|checklist|task|sop|procedure|vendor|equipment/i,
  navigation:   /open|go to|show me|navigate|take me/i,
  general:      /.*/,
};

export function classifyIntent(text) {
  for (const [intent, regex] of Object.entries(INTENT_PATTERNS)) {
    if (regex.test(text)) return intent;
  }
  return "general";
}

// ── Speech recognizer factory ──────────────────────────────────────
export function createSpeechRecognizer({
  onStart, onResult, onSilence, onError,
  continuous = true, language = "en-US",
}) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;

  const rec = new SR();
  rec.continuous = continuous;
  rec.interimResults = true;
  rec.lang = language;
  rec.maxAlternatives = 1;

  let silenceTimer = null;
  let finalTranscript = "";
  let interimTranscript = "";
  let active = false;

  rec.onstart = () => {
    active = true;
    finalTranscript = "";
    interimTranscript = "";
    onStart?.();
  };

  rec.onresult = (event) => {
    interimTranscript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const r = event.results[i];
      if (r.isFinal) finalTranscript += r[0].transcript + " ";
      else interimTranscript += r[0].transcript;
    }
    onResult?.({ final: finalTranscript.trim(), interim: interimTranscript.trim() });
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(() => {
      const text = finalTranscript.trim();
      if (text) { onSilence?.(text); finalTranscript = ""; interimTranscript = ""; }
    }, 1400);
  };

  rec.onerror = (e) => {
    if (e.error !== "no-speech" && e.error !== "aborted") onError?.(e.error);
  };

  rec.onend = () => {
    if (active && continuous) {
      try { rec.start(); } catch (_) {}
    }
  };

  rec._stop = () => { active = false; rec.stop(); };
  return rec;
}