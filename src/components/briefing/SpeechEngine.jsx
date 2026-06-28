/**
 * SpeechEngine
 * Wraps the Max Voice Pipeline for briefing use.
 * Uses sentence-chunked streaming + emotional mode detection.
 */
import { speakAll, stopAll, setStateChangeCallback, detectEmotion } from "@/lib/maxVoicePipeline";

/**
 * @param text      - full briefing text
 * @param voiceId   - kept for API compat (emotional mode auto-detected)
 * @param callbacks - { onStart, onEnd, onError }
 */
export function speakBriefing(text, voiceId = "max_core", {
  onStart = () => {},
  onEnd   = () => {},
  onError = () => {},
} = {}) {
  if (!text) { onEnd(); return; }

  let started = false;
  setStateChangeCallback((state) => {
    if (state === "speaking" && !started) {
      started = true;
      onStart();
    }
    if (state === "idle" && started) {
      setStateChangeCallback(null);
      onEnd();
    }
  });

  speakAll(text, detectEmotion(text));
}

export function stopSpeaking() {
  stopAll();
  setStateChangeCallback(null);
}