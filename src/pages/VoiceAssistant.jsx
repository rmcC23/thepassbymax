/**
 * Voice Assistant Page — Full-screen Max Real-Time Voice Pipeline
 */
import { useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import MaxVoiceAssistant from "@/components/voice/MaxVoiceAssistant";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function VoiceAssistant() {
  const [firstName, setFirstName] = useState("Commander");
  const [open, setOpen] = useState(true);

  useEffect(() => {
    base44.auth.me().then(u => {
      if (u?.full_name) setFirstName(u.full_name.split(" ")[0]);
    }).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#040D1C" }}>
      {/* Back nav (visible when voice modal is closed) */}
      {!open && (
        <div className="p-6 flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 text-sm hover:opacity-70 transition-opacity"
            style={{ color: "rgba(148,185,230,0.6)", fontFamily: "Inter" }}>
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <button
            onClick={() => setOpen(true)}
            className="px-6 py-3 rounded-2xl text-sm font-semibold transition-all hover:scale-105"
            style={{
              background: "linear-gradient(135deg, #00E5FF22, #0066FF22)",
              border: "1px solid rgba(0,229,255,0.3)",
              color: "#00E5FF",
              fontFamily: "Inter",
              boxShadow: "0 0 20px rgba(0,229,255,0.15)",
            }}>
            Open Voice Assistant
          </button>
        </div>
      )}

      <AnimatePresence>
        {open && (
          <MaxVoiceAssistant
            firstName={firstName}
            avatarId={localStorage.getItem("maxAvatar") || "enterprise"}
            voiceId={localStorage.getItem("maxVoice") || "el_adam"}
            emotion={localStorage.getItem("maxEmotion") || "friendly"}
            onClose={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}