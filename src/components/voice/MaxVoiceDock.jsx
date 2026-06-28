/**
 * MaxVoiceDock — Persistent floating assistant button
 * Lives in the bottom-right corner of the app.
 * Expands to full MaxVoiceAssistant when clicked.
 */
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Square, Zap } from "lucide-react";
import { getAvatarById } from "@/lib/avatarRegistry";
import MaxVoiceAssistant from "./MaxVoiceAssistant";
import { setStateChangeCallback, addAmplitudeListener } from "@/lib/maxVoicePipeline";

export default function MaxVoiceDock({ firstName = "Commander" }) {
  const [open, setOpen]         = useState(false);
  const [voiceState, setVoiceState] = useState("idle");
  const [amplitude, setAmplitude]   = useState(0);
  const [showTip, setShowTip]   = useState(false);

  const avatarId = localStorage.getItem("maxAvatar") || "enterprise";
  const av = getAvatarById(avatarId);

  // Mirror pipeline state for dock button animation
  useEffect(() => {
    if (open) return; // full assistant handles this when open
    setStateChangeCallback(setVoiceState);
    const unsub = addAmplitudeListener(setAmplitude);
    return () => { unsub(); setStateChangeCallback(null); };
  }, [open]);

  // Show tip after 3 seconds on first load
  useEffect(() => {
    const seen = localStorage.getItem("maxDockTipSeen");
    if (!seen) {
      const t = setTimeout(() => setShowTip(true), 3000);
      return () => clearTimeout(t);
    }
  }, []);

  const dismissTip = () => {
    setShowTip(false);
    localStorage.setItem("maxDockTipSeen", "1");
  };

  const isSpeaking = voiceState === "speaking";

  return (
    <>
      {/* Full-screen assistant overlay */}
      <AnimatePresence>
        {open && (
          <MaxVoiceAssistant
            onClose={() => setOpen(false)}
            firstName={firstName}
            avatarId={avatarId}
          />
        )}
      </AnimatePresence>

      {/* Floating dock button (hidden when full assistant is open) */}
      {!open && (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3"
          style={{ fontFamily: "Inter" }}>

          {/* Tooltip */}
          <AnimatePresence>
            {showTip && (
              <motion.div
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer"
                style={{
                  background: "rgba(5,11,30,0.95)",
                  border: "1px solid rgba(0,229,255,0.2)",
                  backdropFilter: "blur(12px)",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
                }}
                onClick={() => { dismissTip(); setOpen(true); }}>
                <Zap className="w-3.5 h-3.5 shrink-0" style={{ color: "#00E5FF" }} />
                <span className="text-xs whitespace-nowrap" style={{ color: "#E2F0FF" }}>
                  Ask Max anything — tap to talk
                </span>
                <button onClick={(e) => { e.stopPropagation(); dismissTip(); }}
                  className="ml-1 text-xs" style={{ color: "rgba(148,185,230,0.4)" }}>✕</button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main dock button */}
          <button
            onClick={() => { setOpen(true); dismissTip(); }}
            className="relative group"
            title="Talk to Max">
            {/* Outer glow ring */}
            <div className="absolute inset-0 rounded-full"
              style={{
                background: `radial-gradient(circle, ${av?.glow || "rgba(0,229,255,0.3)"} 0%, transparent 70%)`,
                transform: "scale(1.4)",
                opacity: isSpeaking ? 0.8 : 0.4,
                transition: "opacity 0.3s",
              }} />

            {/* Speaking pulse rings */}
            {isSpeaking && (
              <>
                <div className="absolute inset-0 rounded-full animate-ping"
                  style={{ background: "rgba(0,229,255,0.2)", animationDuration: "1s" }} />
                <div className="absolute inset-0 rounded-full animate-ping"
                  style={{ background: "rgba(0,229,255,0.1)", animationDuration: "1.5s", animationDelay: "0.3s" }} />
              </>
            )}

            {/* Button core */}
            <div className="relative w-14 h-14 rounded-full flex items-center justify-center transition-transform group-hover:scale-105"
              style={{
                background: "linear-gradient(135deg, #071A2E 0%, #040E1E 100%)",
                border: `2px solid ${av?.accent || "#00E5FF"}60`,
                boxShadow: `0 0 24px ${av?.glow || "rgba(0,229,255,0.3)"}`,
              }}>
              {/* Avatar image */}
              {av?.image ? (
                <img src={av.image} alt="Max" className="w-10 h-10 rounded-full object-cover" style={{ opacity: 0.85 }} />
              ) : (
                <Mic className="w-5 h-5" style={{ color: av?.accent || "#00E5FF" }} />
              )}

              {/* State indicator */}
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center"
                style={{
                  background: voiceState === "idle" ? "#4ADE80"
                    : voiceState === "listening" ? "#3B82F6"
                    : voiceState === "thinking" ? "#A78BFA"
                    : voiceState === "speaking" ? "#00E5FF"
                    : "#FACC15",
                  borderColor: "#040E1E",
                  boxShadow: `0 0 6px ${voiceState === "idle" ? "#4ADE80" : voiceState === "listening" ? "#3B82F6" : "#00E5FF"}`,
                }}>
                {isSpeaking && (
                  <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                )}
              </div>
            </div>
          </button>
        </div>
      )}
    </>
  );
}