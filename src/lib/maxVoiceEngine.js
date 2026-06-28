/**
 * Max Voice Engine
 * Premium ElevenLabs streaming TTS with:
 *  - Sentence-level chunking for low-latency "speak as you generate"
 *  - Barge-in (interrupt) support
 *  - Emotional voice modes
 *  - Graceful fallback to Web Speech API
 */
import { base44 } from "@/api/base44Client";

// ── ElevenLabs Voice IDs ──────────────────────────────────────────
// Each maps to a distinct ElevenLabs voice character
export const ELEVENLABS_VOICES = [
  {
    id: "el_adam",
    elevenlabsId: "pNInz6obpgDQGcFmaJgB",
    label: "Max Core",
    description: "Warm, confident executive",
    tone: "Warm · Confident",
    accent: "American",
    defaultEmotion: "friendly",
  },
  {
    id: "el_josh",
    elevenlabsId: "TxGEqnHWrfWFTfGW9XjX",
    label: "Max Executive",
    description: "Authoritative, precise",
    tone: "Authoritative · Precise",
    accent: "American",
    defaultEmotion: "professional",
  },
  {
    id: "el_rachel",
    elevenlabsId: "21m00Tcm4TlvDq8ikWAM",
    label: "Max Concierge",
    description: "Calm, sophisticated",
    tone: "Calm · Sophisticated",
    accent: "American",
    defaultEmotion: "empathetic",
  },
  {
    id: "el_drew",
    elevenlabsId: "29vD33N1CtxCmqQRPOHJ",
    label: "Max Modern",
    description: "Energetic, youthful",
    tone: "Energetic · Approachable",
    accent: "American",
    defaultEmotion: "excited",
  },
  {
    id: "el_clyde",
    elevenlabsId: "2EiwWnXFnvU5JabPnv8n",
    label: "Max Commander",
    description: "Bold, direct, urgent",
    tone: "Bold · Direct",
    accent: "American",
    defaultEmotion: "urgent",
  },
];

export const EMOTION_MODES = [
  { id: "friendly",     label: "Friendly",     emoji: "😊" },
  { id: "professional", label: "Professional",  emoji: "💼" },
  { id: "excited",      label: "Excited",       emoji: "🚀" },
  { id: "urgent",       label: "Urgent",        emoji: "⚡" },
  { id: "celebratory",  label: "Celebratory",   emoji: "🎉" },
  { id: "empathetic",   label: "Empathetic",    emoji: "🤝" },
];

// Splits text into sentence-level chunks for streaming
function splitIntoSentences(text) {
  // Split on sentence boundaries, keep punctuation
  const raw = text.match(/[^.!?]+[.!?]+[\s]*/g) || [text];
  // Merge very short fragments
  const chunks = [];
  let buf = "";
  for (const s of raw) {
    buf += s;
    if (buf.trim().split(" ").length >= 6) {
      chunks.push(buf.trim());
      buf = "";
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

class MaxVoiceEngine {
  constructor() {
    this._audioCtx = null;
    this._sourceNodes = [];
    this._queue = [];
    this._playing = false;
    this._interrupted = false;
    this._onStateChange = null;
    this._currentEmotion = "friendly";
    this._currentVoiceId = "el_adam";
    this._useElevenLabs = true; // will flip to false if API key missing
  }

  get audioCtx() {
    if (!this._audioCtx || this._audioCtx.state === "closed") {
      this._audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return this._audioCtx;
  }

  setEmotion(emotion) { this._currentEmotion = emotion; }
  setVoice(voiceId)   { this._currentVoiceId = voiceId; }
  onStateChange(fn)   { this._onStateChange = fn; }

  _setState(state) { this._onStateChange?.(state); }

  // ── Primary: stream a chunk via ElevenLabs ──────────────────────
  async _streamChunk(text, voiceEntry, emotion) {
    if (this._interrupted) return;
    try {
      const res = await base44.functions.invoke("elevenLabsSpeak", {
        text,
        emotion,
        voiceId: voiceEntry?.elevenlabsId,
      });

      if (this._interrupted) return;

      // res.data is a Blob or ArrayBuffer from axios
      const arrayBuffer = res.data instanceof ArrayBuffer
        ? res.data
        : await (res.data instanceof Blob ? res.data.arrayBuffer() : null);

      if (!arrayBuffer || this._interrupted) return;

      const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer.slice(0));
      if (this._interrupted) return;

      return audioBuffer;
    } catch (err) {
      console.warn("ElevenLabs chunk failed, falling back:", err.message);
      this._useElevenLabs = false;
      return null;
    }
  }

  // ── Speak full text with sentence streaming ──────────────────────
  async speak(text, { emotion, voiceId, onStart, onSentence, onEnd, onError } = {}) {
    this.interrupt(); // barge-in: stop anything playing

    this._interrupted = false;
    this._playing = true;
    const em = emotion || this._currentEmotion;
    const vid = voiceId || this._currentVoiceId;
    const voiceEntry = ELEVENLABS_VOICES.find(v => v.id === vid) || ELEVENLABS_VOICES[0];

    const sentences = splitIntoSentences(text);
    let started = false;

    this._setState("loading");

    try {
      // Pre-fetch first sentence immediately for low latency
      for (let i = 0; i < sentences.length; i++) {
        if (this._interrupted) break;
        const sentence = sentences[i];

        let audioBuffer = null;

        if (this._useElevenLabs) {
          audioBuffer = await this._streamChunk(sentence, voiceEntry, em);
        }

        if (this._interrupted) break;

        if (audioBuffer) {
          // Play via Web Audio API
          await new Promise((resolve) => {
            if (this._interrupted) { resolve(); return; }
            const source = this.audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(this.audioCtx.destination);
            source.onended = resolve;

            if (!started) {
              started = true;
              this._setState("speaking");
              onStart?.();
            }
            onSentence?.(sentence, i);
            source.start();
            this._sourceNodes.push(source);
          });
        } else {
          // Fallback: Web Speech API for this sentence
          await this._speakFallback(sentence, voiceId, em, {
            onStart: started ? null : () => {
              started = true;
              this._setState("speaking");
              onStart?.();
            },
            onSentence: () => onSentence?.(sentence, i),
          });
        }
      }
    } catch (err) {
      onError?.(err);
    }

    if (!this._interrupted) {
      this._playing = false;
      this._setState("idle");
      onEnd?.();
    }
  }

  // ── Web Speech API fallback ──────────────────────────────────────
  _speakFallback(text, voiceId, emotion, { onStart, onSentence } = {}) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || this._interrupted) { resolve(); return; }

      // Map emotion to rate/pitch
      const emotionMap = {
        friendly:    { rate: 1.05, pitch: 1.05 },
        professional:{ rate: 0.95, pitch: 0.95 },
        excited:     { rate: 1.20, pitch: 1.15 },
        urgent:      { rate: 1.15, pitch: 1.0  },
        celebratory: { rate: 1.15, pitch: 1.20 },
        empathetic:  { rate: 0.90, pitch: 0.95 },
        default:     { rate: 1.0,  pitch: 1.0  },
      };
      const { rate, pitch } = emotionMap[emotion] || emotionMap.default;

      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 1;

      // Pick a good English voice
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v =>
        v.lang.startsWith("en") && (v.name.includes("Google") || v.name.includes("Samantha") || v.name.includes("Daniel"))
      ) || voices.find(v => v.lang.startsWith("en"));
      if (preferred) utter.voice = preferred;

      utter.onstart = () => { onStart?.(); onSentence?.(); };
      utter.onend = resolve;
      utter.onerror = resolve;

      window.speechSynthesis.speak(utter);
    });
  }

  // ── Barge-in / interrupt ─────────────────────────────────────────
  interrupt() {
    this._interrupted = true;
    this._playing = false;

    // Stop Web Audio sources
    for (const src of this._sourceNodes) {
      try { src.stop(); } catch (_) {}
    }
    this._sourceNodes = [];

    // Stop Web Speech
    window.speechSynthesis?.cancel();

    this._setState("idle");
  }

  get isPlaying() { return this._playing; }
}

// Singleton instance
let _engine = null;
export function getMaxVoiceEngine() {
  if (!_engine) _engine = new MaxVoiceEngine();
  return _engine;
}

// Convenience wrappers matching old SpeechEngine API
export function speakWithMax(text, { voiceId, emotion, onStart, onEnd, onError, onSentence } = {}) {
  return getMaxVoiceEngine().speak(text, { voiceId, emotion, onStart, onEnd, onError, onSentence });
}

export function stopMax() {
  getMaxVoiceEngine().interrupt();
}