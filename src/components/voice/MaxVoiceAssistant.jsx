/**
 * MaxVoiceAssistant — Full Real-Time Voice Pipeline
 * All 12 modules integrated.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, MicOff, Square, Keyboard, X, Minimize2,
  Zap, Volume2, VolumeX, RotateCcw, ChevronDown
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getAvatarById } from "@/lib/avatarRegistry";
import {
  createSpeechRecognizer, interrupt,
  detectEmotion, classifyIntent, setStateChangeCallback,
  addAmplitudeListener, clearHistory,
} from "@/lib/maxVoicePipeline";
import { speakWithMax } from "@/lib/maxVoiceEngine";
import { askMax } from "@/lib/maxReasoningEngine";
import MaxVoiceOrb from "./MaxVoiceOrb";
import MaxWaveform from "./MaxWaveform";
import MaxVoiceStatusBar from "./MaxVoiceStatusBar";
import MaxConversationLog from "./MaxConversationLog";

const SUGGESTED_COMMANDS = [
  "What's our labor cost this week?",
  "Schedule a manager meeting",
  "Show low stock alerts",
  "Review today's sales",
  "Who's working tonight?",
  "What needs my attention?",
];

const HOLOGRAPHIC_PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  angle: (i / 12) * 360,
  speed: 0.3 + Math.random() * 0.4,
  size: 1.5 + Math.random() * 2,
  radius: 140 + Math.random() * 40,
}));

export default function MaxVoiceAssistant({
  onClose,
  minimized = false,
  onMinimize,
  avatarId,
  voiceId,
  emotion: defaultEmotion = "friendly",
  firstName = "Commander",
}) {
  const [voiceState, setVoiceState] = useState("idle"); // idle|listening|thinking|speaking|loading
  const [amplitude, setAmplitude]   = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [messages, setMessages]     = useState([]);
  const [muted, setMuted]           = useState(false);
  const [mode, setMode]             = useState("voice"); // voice|text
  const [textInput, setTextInput]   = useState("");
  const [currentIntent, setCurrentIntent] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [currentResponse, setCurrentResponse] = useState("");
  const [handsFree, setHandsFree]   = useState(false);

  const recognizerRef  = useRef(null);
  const textInputRef   = useRef(null);
  const av             = getAvatarById(avatarId || localStorage.getItem("maxAvatar") || "enterprise");
  const activeVoiceId  = voiceId || localStorage.getItem("maxVoice") || "el_adam";
  const activeEmotion  = defaultEmotion || localStorage.getItem("maxEmotion") || "friendly";

  // ── Wire pipeline state callbacks ────────────────────────────────
  useEffect(() => {
    setStateChangeCallback(setVoiceState);
    const unsub = addAmplitudeListener(setAmplitude);
    return () => {
      unsub();
      setStateChangeCallback(null);
      stopListening();
    };
  }, []);

  // ── Handle user utterance ────────────────────────────────────────
  const handleUtterance = useCallback(async (text) => {
    if (!text.trim()) return;
    setTranscript(text);
    setInterimText("");

    // Barge-in: stop Max if speaking
    interrupt();

    setVoiceState("thinking");
    setCurrentIntent(classifyIntent(text));
    setMessages(prev => [...prev, { role: "user", content: text }]);
    setCurrentResponse("");

    const screenContext = window.location.pathname.replace("/", "") || "dashboard";

    const result = await askMax({
      text,
      firstName,
      screenContext,
      onChunk: (chunk) => setCurrentResponse(chunk),
    });

    setMessages(prev => [...prev, {
      role: "assistant",
      content: result.text,
      intent: result.intent,
    }]);
    setCurrentResponse("");
    setTranscript("");

    if (!muted) {
      speakWithMax(result.text, {
        voiceId: activeVoiceId,
        emotion: result.emotion || activeEmotion,
        onStart: () => setVoiceState("speaking"),
        onEnd:   () => {
          setVoiceState(handsFree ? "listening" : "idle");
          if (handsFree) startListening();
        },
        onError: () => setVoiceState("idle"),
      });
    } else {
      setVoiceState("idle");
    }
  }, [firstName, muted, activeVoiceId, activeEmotion, handsFree]);

  // ── Speech recognizer ────────────────────────────────────────────
  const startListening = useCallback(() => {
    if (recognizerRef.current) return;
    interrupt(); // stop any speech first
    const rec = createSpeechRecognizer({
      continuous: false,
      language: "en-US",
      onStart: () => { setVoiceState("listening"); setIsListening(true); },
      onResult: ({ final, interim }) => {
        setTranscript(final);
        setInterimText(interim);
        // Barge-in: if Max is speaking and user starts talking, stop Max
        if (interim && voiceState === "speaking") interrupt();
      },
      onSilence: (text) => {
        recognizerRef.current = null;
        setIsListening(false);
        handleUtterance(text);
      },
      onError: (err) => {
        console.warn("SR error:", err);
        recognizerRef.current = null;
        setIsListening(false);
        setVoiceState("idle");
      },
    });
    if (rec) { rec.start(); recognizerRef.current = rec; }
  }, [handleUtterance, voiceState]);

  const stopListening = useCallback(() => {
    if (recognizerRef.current) {
      recognizerRef.current._stop?.();
      recognizerRef.current = null;
    }
    setIsListening(false);
    if (voiceState === "listening") setVoiceState("idle");
  }, [voiceState]);

  const toggleListening = useCallback(() => {
    if (isListening) stopListening();
    else startListening();
  }, [isListening, startListening, stopListening]);

  // ── Text submit ──────────────────────────────────────────────────
  const handleTextSubmit = (e) => {
    e?.preventDefault();
    if (!textInput.trim()) return;
    const text = textInput.trim();
    setTextInput("");
    handleUtterance(text);
  };

  // ── Stop speaking ────────────────────────────────────────────────
  const handleStop = () => {
    interrupt();
    setVoiceState("idle");
  };

  // ── Clear conversation ───────────────────────────────────────────
  const handleClear = () => {
    clearHistory();
    setMessages([]);
    setTranscript("");
    setCurrentResponse("");
  };

  // ── Hands-free toggle ────────────────────────────────────────────
  const toggleHandsFree = () => {
    const next = !handsFree;
    setHandsFree(next);
    if (next) startListening();
    else stopListening();
  };

  const displayText = currentResponse || transcript || interimText;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(2,6,15,0.92)", backdropFilter: "blur(20px)" }}
    >
      <div className="relative w-full max-w-2xl flex flex-col items-center gap-6"
        style={{ fontFamily: "Inter" }}>

        {/* ── Header ── */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#4ADE80", boxShadow: "0 0 8px #4ADE80" }} />
            <span className="text-[10px] tracking-[0.4em] uppercase font-semibold" style={{ color: "#4ADE80" }}>MAX VOICE PIPELINE · ACTIVE</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleClear} title="Clear conversation"
              className="w-8 h-8 rounded-xl flex items-center justify-center hover:opacity-70 transition-opacity"
              style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.15)", color: "rgba(148,185,230,0.5)" }}>
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            {onMinimize && (
              <button onClick={onMinimize}
                className="w-8 h-8 rounded-xl flex items-center justify-center hover:opacity-70 transition-opacity"
                style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.15)", color: "rgba(148,185,230,0.5)" }}>
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center hover:opacity-70 transition-opacity"
              style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.25)", color: "#FF4D7A" }}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ── Avatar Orb ── */}
        <div className="relative flex flex-col items-center gap-4">
          {/* Holographic grid lines */}
          <div className="absolute inset-0 pointer-events-none" style={{ zIndex: -1 }}>
            {[0, 60, 120, 180, 240, 300].map(angle => (
              <div key={angle} className="absolute"
                style={{
                  width: 1, height: 200, top: "50%", left: "50%",
                  background: `linear-gradient(to bottom, transparent, rgba(0,229,255,0.08), transparent)`,
                  transform: `rotate(${angle}deg) translateX(-50%)`,
                  transformOrigin: "0 0",
                }}
              />
            ))}
          </div>

          {/* Orbiting particles (thinking state) */}
          <AnimatePresence>
            {voiceState === "thinking" && HOLOGRAPHIC_PARTICLES.map(p => (
              <motion.div key={p.id}
                className="absolute rounded-full"
                style={{
                  width: p.size * 2, height: p.size * 2,
                  background: "#A78BFA",
                  boxShadow: "0 0 6px #A78BFA",
                  top: "50%", left: "50%",
                }}
                animate={{
                  x: [
                    Math.cos((p.angle * Math.PI) / 180) * p.radius,
                    Math.cos(((p.angle + 360) * Math.PI) / 180) * p.radius,
                  ],
                  y: [
                    Math.sin((p.angle * Math.PI) / 180) * p.radius * 0.4,
                    Math.sin(((p.angle + 360) * Math.PI) / 180) * p.radius * 0.4,
                  ],
                  opacity: [0.3, 0.8, 0.3],
                }}
                transition={{ duration: 2 / p.speed, repeat: Infinity, ease: "linear" }}
              />
            ))}
          </AnimatePresence>

          <MaxVoiceOrb
            state={voiceState}
            amplitude={amplitude}
            avatarImage={av?.image}
            size={220}
          />

          {/* State label under orb */}
          <div className="text-center">
            <p className="text-2xl font-bold tracking-[0.2em]" style={{ color: "#00E5FF", textShadow: "0 0 20px rgba(0,229,255,0.5)" }}>MAX</p>
            <p className="text-[10px] tracking-[0.3em] uppercase mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>
              {voiceState === "idle" ? "Ready to assist" :
               voiceState === "listening" ? "Listening to you…" :
               voiceState === "thinking" ? "Analyzing your request…" :
               voiceState === "speaking" ? "Responding…" : "Processing…"}
            </p>
          </div>
        </div>

        {/* ── Waveform ── */}
        <div className="w-full px-4">
          <MaxWaveform
            amplitude={amplitude}
            active={voiceState === "speaking" || voiceState === "listening"}
            color={voiceState === "listening" ? "#3B82F6" : "#00E5FF"}
            bars={40}
            height={44}
          />
        </div>

        {/* ── Status bar ── */}
        <div className="w-full px-2">
          <MaxVoiceStatusBar
            state={voiceState}
            transcript={interimText || transcript}
            intent={currentIntent}
          />
        </div>

        {/* ── Live response text ── */}
        <AnimatePresence>
          {displayText && (
            <motion.div
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="w-full px-4 py-3 rounded-2xl text-center"
              style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.1)" }}>
              <p className="text-sm leading-relaxed" style={{ color: "#E2F0FF" }}>{displayText}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Conversation log ── */}
        {messages.length > 0 && (
          <div className="w-full px-2">
            <MaxConversationLog messages={messages} />
          </div>
        )}

        {/* ── Input mode: voice or text ── */}
        {mode === "text" ? (
          <form onSubmit={handleTextSubmit} className="w-full flex gap-2">
            <input
              ref={textInputRef}
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              placeholder="Type a message to Max…"
              className="flex-1 px-4 py-3 rounded-xl text-sm outline-none"
              style={{
                background: "rgba(0,229,255,0.06)",
                border: "1px solid rgba(0,229,255,0.2)",
                color: "#E2F0FF",
                fontFamily: "Inter",
              }}
              autoFocus
            />
            <button type="submit" disabled={!textInput.trim() || voiceState === "thinking"}
              className="w-11 h-11 rounded-xl flex items-center justify-center transition-all disabled:opacity-40"
              style={{ background: textInput.trim() ? "#00E5FF" : "rgba(0,229,255,0.1)", color: textInput.trim() ? "#050B1E" : "#00E5FF" }}>
              <Zap className="w-4 h-4" />
            </button>
          </form>
        ) : (
          /* ── Voice controls ── */
          <div className="flex items-center gap-4">
            {/* Hands-free toggle */}
            <button onClick={toggleHandsFree}
              className="flex flex-col items-center gap-1 group"
              title={handsFree ? "Disable hands-free" : "Enable hands-free mode"}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
                style={{
                  background: handsFree ? "rgba(74,222,128,0.15)" : "rgba(56,189,248,0.08)",
                  border: `1px solid ${handsFree ? "rgba(74,222,128,0.4)" : "rgba(56,189,248,0.2)"}`,
                }}>
                <Volume2 className="w-4 h-4" style={{ color: handsFree ? "#4ADE80" : "rgba(148,185,230,0.5)" }} />
              </div>
              <span className="text-[9px] tracking-wider" style={{ color: handsFree ? "#4ADE80" : "rgba(148,185,230,0.4)" }}>AUTO</span>
            </button>

            {/* Main mic button */}
            <button
              onClick={voiceState === "speaking" ? handleStop : toggleListening}
              className="relative flex flex-col items-center gap-1"
              title={isListening ? "Stop listening" : voiceState === "speaking" ? "Stop Max" : "Push to talk"}>
              <div className="relative">
                {(isListening || voiceState === "listening") && (
                  <div className="absolute inset-0 rounded-full animate-ping"
                    style={{ background: "rgba(59,130,246,0.2)", animationDuration: "1.2s" }} />
                )}
                <div className="w-16 h-16 rounded-full flex items-center justify-center transition-all"
                  style={{
                    background: isListening
                      ? "linear-gradient(135deg, #3B82F6, #1D4ED8)"
                      : voiceState === "speaking"
                      ? "linear-gradient(135deg, #FF4D7A, #CC0044)"
                      : "linear-gradient(135deg, #00E5FF, #0066FF)",
                    boxShadow: isListening
                      ? "0 0 30px rgba(59,130,246,0.5)"
                      : "0 0 24px rgba(0,229,255,0.4)",
                  }}>
                  {voiceState === "speaking"
                    ? <Square className="w-5 h-5 text-white" />
                    : isListening
                    ? <MicOff className="w-5 h-5 text-white" />
                    : <Mic className="w-5 h-5 text-white" />}
                </div>
              </div>
              <span className="text-[9px] tracking-wider" style={{ color: "rgba(148,185,230,0.5)" }}>
                {voiceState === "speaking" ? "STOP" : isListening ? "LISTENING" : "SPEAK"}
              </span>
            </button>

            {/* Mute toggle */}
            <button onClick={() => setMuted(m => !m)}
              className="flex flex-col items-center gap-1"
              title={muted ? "Unmute Max" : "Mute Max"}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
                style={{
                  background: muted ? "rgba(255,77,122,0.1)" : "rgba(56,189,248,0.08)",
                  border: `1px solid ${muted ? "rgba(255,77,122,0.3)" : "rgba(56,189,248,0.2)"}`,
                }}>
                {muted
                  ? <VolumeX className="w-4 h-4" style={{ color: "#FF4D7A" }} />
                  : <Volume2 className="w-4 h-4" style={{ color: "rgba(148,185,230,0.5)" }} />}
              </div>
              <span className="text-[9px] tracking-wider" style={{ color: muted ? "#FF4D7A" : "rgba(148,185,230,0.4)" }}>
                {muted ? "MUTED" : "SOUND"}
              </span>
            </button>
          </div>
        )}

        {/* ── Mode toggle ── */}
        <div className="flex items-center gap-3">
          <button onClick={() => setMode(mode === "voice" ? "text" : "voice")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] transition-all hover:opacity-80"
            style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.18)", color: "rgba(148,185,230,0.6)" }}>
            {mode === "voice" ? <><Keyboard className="w-3 h-3" /> Type instead</> : <><Mic className="w-3 h-3" /> Voice mode</>}
          </button>
        </div>

        {/* ── Suggested commands (idle only) ── */}
        <AnimatePresence>
          {voiceState === "idle" && messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="w-full flex flex-wrap gap-2 justify-center">
              {SUGGESTED_COMMANDS.map((cmd, i) => (
                <button key={i} onClick={() => handleUtterance(cmd)}
                  className="px-3 py-1.5 rounded-full text-[11px] transition-all hover:scale-105"
                  style={{
                    background: "rgba(0,229,255,0.06)",
                    border: "1px solid rgba(0,229,255,0.15)",
                    color: "rgba(148,185,230,0.65)",
                  }}>
                  {cmd}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </motion.div>
  );
}