/**
 * DailyBriefing — Orchestrator
 *
 * Full login flow:
 *   loading → greeting → revealing → speaking → done
 *
 * Stores: user.voicePreference, user.voiceEnabled
 * Generates: briefing text + 3 action cards
 */
import { useState, useEffect, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";
import { getAvatarById } from "@/lib/avatarRegistry";
import { generateBrief, getFallbackBrief, generateActionCards } from "./briefing/BriefGenerator";
import { speakBriefing, stopSpeaking } from "./briefing/SpeechEngine";
import { ELEVENLABS_VOICES } from "@/lib/maxVoiceEngine";
import DailyBriefModal from "./briefing/DailyBriefModal";
import VoiceSelector from "./briefing/VoiceSelector";

export default function DailyBriefing({ user, avatarId = "enterprise", voice = null, onDismiss }) {
  const [briefText, setBriefText]       = useState(null);
  const [displayedText, setDisplayedText] = useState("");
  const [isSpeaking, setIsSpeaking]     = useState(false);
  const [actionCards, setActionCards]   = useState([]);
  const [muted, setMuted]               = useState(false);
  const [phase, setPhase]               = useState("loading");
  // Voice ID from user preference, default to max_core
  const [voiceId, setVoiceId]           = useState(user?.voicePreference || "el_adam");
  const [emotion, setEmotion]           = useState(user?.voiceEmotion || "friendly");

  const typeTimerRef = useRef(null);
  const av         = getAvatarById(avatarId);
  const firstName  = user?.full_name?.split(" ")[0] || "Commander";
  const today      = format(new Date(), "EEEE, MMMM d");

  // ── Respect user.voiceEnabled ────────────────────────────────────
  const voiceEnabled = user?.voiceEnabled !== false; // default true

  // ── PHASE 1: greeting ────────────────────────────────────────────
  useEffect(() => {
    // Short greeting animation before generating
    const t = setTimeout(() => setPhase("loading"), 600);
    return () => clearTimeout(t);
  }, []);

  // ── PHASE 2: Generate brief ──────────────────────────────────────
  useEffect(() => {
    if (phase !== "loading") return;
    let cancelled = false;

    generateBrief({ firstName, today })
      .then(text => {
        if (cancelled) return;
        setBriefText(text);
        setPhase("revealing");
        // Generate action cards in the background
        generateActionCards({ briefText: text })
          .then(cards => { if (!cancelled) setActionCards(cards); })
          .catch(() => {});
      })
      .catch(() => {
        if (cancelled) return;
        setBriefText(getFallbackBrief(firstName));
        setPhase("revealing");
      });

    // Also use richer fallback if no data comes back as empty


    return () => { cancelled = true; };
  }, [phase]);

  // ── PHASE 3: Typewriter reveal ───────────────────────────────────
  useEffect(() => {
    if (phase !== "revealing" || !briefText) return;
    let i = 0;
    setDisplayedText("");
    const tick = () => {
      i++;
      setDisplayedText(briefText.slice(0, i));
      if (i < briefText.length) {
        typeTimerRef.current = setTimeout(tick, 22);
      } else {
        setPhase("speaking");
      }
    };
    typeTimerRef.current = setTimeout(tick, 200);
    return () => clearTimeout(typeTimerRef.current);
  }, [phase, briefText]);

  // ── PHASE 4: Speech ──────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "speaking" || !briefText || muted || !voiceEnabled) {
      if (phase === "speaking") setPhase("done");
      return;
    }

    speakBriefing(briefText, voiceId, {
      emotion,
      onStart: () => setIsSpeaking(true),
      onEnd:   () => { setIsSpeaking(false); setPhase("done"); },
      onError: () => { setIsSpeaking(false); setPhase("done"); },
    });

    return () => stopSpeaking();
  }, [phase, muted, voiceEnabled, briefText, voiceId]);

  // ── Handlers ─────────────────────────────────────────────────────
  const handleMuteToggle = () => {
    setMuted(m => {
      const next = !m;
      if (next) {
        stopSpeaking();
        setIsSpeaking(false);
        if (phase === "speaking") setPhase("done");
      }
      // Persist voiceEnabled preference
      base44.auth.updateMe({ voiceEnabled: !next }).catch(() => {});
      return next;
    });
  };

  const handleVoiceChange = (id) => {
    setVoiceId(id);
    base44.auth.updateMe({ voicePreference: id }).catch(() => {});
  };

  const handleEmotionChange = (em) => {
    setEmotion(em);
    base44.auth.updateMe({ voiceEmotion: em }).catch(() => {});
  };

  const handleDismiss = () => {
    stopSpeaking();
    clearTimeout(typeTimerRef.current);
    onDismiss?.();
  };

  return (
    <DailyBriefModal
      av={av}
      phase={phase}
      displayedText={displayedText}
      isSpeaking={isSpeaking}
      muted={muted || !voiceEnabled}
      today={today}
      actionCards={actionCards}
      onMuteToggle={handleMuteToggle}
      onDismiss={handleDismiss}
    >
      <VoiceSelector selectedVoiceId={voiceId} onChange={handleVoiceChange} />
    </DailyBriefModal>
  );
}